import csv
import io
import os
from pathlib import Path

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import delete, func, inspect, select, text
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .google_forms import is_project_google_form, transform_project_google_form_row
from .ml_service import predict, readiness, train_models
from .models import StudentRecord

Base.metadata.create_all(bind=engine)


def upgrade_schema():
    """Add new survey columns for existing local PostgreSQL databases."""
    additions = {
        "physical_activity": "FLOAT NOT NULL DEFAULT 0",
        "headache": "FLOAT NOT NULL DEFAULT 0",
        "attendance": "FLOAT NOT NULL DEFAULT 0",
        "assignment_marks": "FLOAT NOT NULL DEFAULT 0",
        "internal_exam_marks": "FLOAT NOT NULL DEFAULT 0",
    }
    existing = {column["name"] for column in inspect(engine).get_columns("student_records")}
    with engine.begin() as connection:
        for column, definition in additions.items():
            if column not in existing:
                connection.execute(text(f"ALTER TABLE student_records ADD COLUMN {column} {definition}"))


upgrade_schema()

app = FastAPI(title="Brain Fog Analyzer API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
    # Vite can use a fallback port when 5173 is already occupied. Permit only
    # local development origins so the dashboard remains reachable in that case.
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def as_number(value, default=0.0):
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def pick(row, *names, default=""):
    normalized = {str(key).lower().replace(" ", "").replace("_", "").replace("%", ""): value for key, value in row.items()}
    for name in names:
        candidate = name.lower().replace(" ", "").replace("_", "").replace("%", "")
        value = normalized.get(candidate)
        if value not in (None, ""):
            return value
        # Matches headers such as Stress_Level_(1-10) after normalization.
        for key, possible_value in normalized.items():
            if key.startswith(candidate) and possible_value not in (None, ""):
                return possible_value
    return default


def normalize_scale(value, maximum=4):
    """Map a 1-10 response scale to the application's 0-4 scale."""
    return round(min(max(as_number(value) / 10 * maximum, 0), maximum), 2)


def normalize_level(value):
    normalized = str(value).strip().lower()
    if normalized in {"low", "low brain fog", "1"}:
        return "Low"
    if normalized in {"medium", "moderate", "medium brain fog", "2"}:
        return "Medium"
    if normalized in {"high", "high brain fog", "3"}:
        return "High"
    return None


def level_from_score(score):
    return "High" if score >= 2.67 else "Medium" if score >= 1.34 else "Low"


def record_from_row(row, source, row_number=1):
    """Convert a supported CSV row into the application's stored schema.

    The project's Google Forms export is recognised by its question-style
    column names and anonymised before storage. Other CSV layouts use the
    generic column matching below.
    """
    if is_project_google_form(row):
        row = transform_project_google_form_row(row, row_number)
        if row is None:
            return None
    sleep = as_number(pick(row, "sleep_hours", "sleep duration", "sleep hours"))
    stress_raw = pick(row, "stress_level", "stress level")
    stress = normalize_scale(stress_raw) if as_number(stress_raw) > 4 else as_number(stress_raw)
    social = as_number(pick(row, "social_media_hours", "social media usage", "social media"))
    concentration = as_number(pick(row, "concentration difficulty", "concentrationdifficulty"), -1)
    memory = as_number(pick(row, "memory issues", "memoryissues"), -1)
    fatigue = as_number(pick(row, "mental fatigue", "mentalfatigue"), -1)
    supplied_level = normalize_level(pick(row, "brain fog level", "brainfoglevel", "brain fog classification"))
    supplied_score = pick(row, "brain fog score", "brainfogscore", default="")

    # Kaggle's selected dataset has no symptom columns. These are transparent screening
    # proxies, not clinical measurements, and remain separate from self-reported data.
    if min(concentration, memory, fatigue) < 0:
        concentration = min(4, max(0, stress + max(0, 7 - sleep) / 2))
        memory = min(4, max(0, stress * 0.7 + social / 5))
        fatigue = min(4, max(0, stress + max(0, 6.5 - sleep) / 2))

    calculated_score = round((concentration + memory + fatigue) / 3, 2)
    if supplied_level:
        # Explicit survey labels are the only ones eligible for model evaluation.
        level = supplied_level
        score = as_number(supplied_score, {"Low": 0.67, "Medium": 2.0, "High": 3.33}[level])
        source = "survey-labeled" if source == "survey" else source
    elif supplied_score != "":
        score = as_number(supplied_score, calculated_score)
        level = level_from_score(score)
        source = "survey-scored" if source == "survey" else source
    else:
        score = calculated_score
        level = level_from_score(score)
        source = f"{source}-screening"
    return StudentRecord(
        source=source,
        name=str(pick(row, "name", "student id", "student_id", default="Anonymous")),
        age=as_number(pick(row, "age")),
        gender=str(pick(row, "gender", default="Unknown")),
        course=str(pick(row, "course", "department", default="Unknown")),
        year_of_study=as_number(pick(row, "year of study", "yearofstudy")),
        focus_level=as_number(pick(row, "focus level", "focuslevel")),
        study_hours=as_number(pick(row, "study hours per day", "study hours", "studyhours")),
        physical_activity=as_number(pick(row, "physical activity", "physical activity hours", "exercise hours")),
        sleep_hours=sleep,
        screen_time=as_number(pick(row, "screen time", "screentime")),
        social_media_usage=social,
        stress_level=stress,
        concentration_difficulty=concentration,
        memory_issues=memory,
        mental_fatigue=fatigue,
        headache=as_number(pick(row, "headache", "headaches")),
        attendance=as_number(pick(row, "attendance", "attendance percentage", "attendance%")),
        assignment_marks=as_number(pick(row, "assignment marks", "assignments completed", "assignment score")),
        internal_exam_marks=as_number(pick(row, "internal exam marks", "internal marks", "midterm score")),
        academic_performance=as_number(pick(row, "gpa", "academic performance", "performance score", "final score")),
        brain_fog_score=score,
        brain_fog_level=level,
    )


def serialize(record):
    return {
        "id": record.id, "source": record.source, "name": record.name, "age": record.age,
        "gender": record.gender, "course": record.course, "yearOfStudy": record.year_of_study,
        "focusLevel": record.focus_level, "studyHours": record.study_hours, "sleepHours": record.sleep_hours,
        "physicalActivity": record.physical_activity,
        "screenTime": record.screen_time, "socialMediaUsage": record.social_media_usage,
        "stressLevel": record.stress_level, "concentrationDifficulty": record.concentration_difficulty,
        "memoryIssues": record.memory_issues, "mentalFatigue": record.mental_fatigue,
        "headache": record.headache, "attendance": record.attendance,
        "assignmentMarks": record.assignment_marks, "internalExamMarks": record.internal_exam_marks,
        "academicPerformance": record.academic_performance, "brainFogScore": record.brain_fog_score,
        "brainFogLevel": record.brain_fog_level,
    }


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/students")
def list_students(db: Session = Depends(get_db)):
    return [serialize(record) for record in db.scalars(select(StudentRecord).order_by(StudentRecord.id)).all()]


@app.get("/api/students/summary")
def summary(db: Session = Depends(get_db)):
    count = db.scalar(select(func.count(StudentRecord.id))) or 0
    return {"count": count, "sources": db.execute(select(StudentRecord.source, func.count(StudentRecord.id)).group_by(StudentRecord.source)).all()}


@app.get("/api/ml/readiness")
def ml_readiness(db: Session = Depends(get_db)):
    return readiness(db.scalars(select(StudentRecord)).all())


@app.post("/api/ml/train")
def ml_train(db: Session = Depends(get_db)):
    return train_models(db.scalars(select(StudentRecord)).all())


@app.post("/api/ml/predict")
def ml_predict(payload: dict, db: Session = Depends(get_db)):
    return predict(db.scalars(select(StudentRecord)).all(), payload)


@app.post("/api/students/upload")
async def upload_students(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Please upload a CSV file.")
    content = await file.read()
    try:
        rows = list(csv.DictReader(io.StringIO(content.decode("utf-8-sig"))))
    except UnicodeDecodeError as error:
        raise HTTPException(400, "CSV must be UTF-8 encoded.") from error
    if not rows:
        raise HTTPException(400, "The CSV file has no data rows.")
    records = []
    skipped = 0
    for row_number, row in enumerate(rows, start=1):
        record = record_from_row(row, "survey", row_number)
        if record is None:
            skipped += 1
        else:
            records.append(record)
    if not records:
        raise HTTPException(400, "No complete responses were found. Sleep, screen time, stress, symptoms, study hours, and academic performance are required.")
    db.add_all(records)
    db.commit()
    return {
        "imported": len(records),
        "skipped": skipped,
        "message": "Survey records stored successfully.",
    }


@app.post("/api/students/manual")
def add_student(payload: dict, db: Session = Depends(get_db)):
    record = record_from_row(payload, "survey")
    if record is None:
        raise HTTPException(400, "The student record is missing required fields.")
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize(record)


@app.post("/api/students/seed-kaggle")
def seed_kaggle(db: Session = Depends(get_db)):
    dataset = Path(__file__).resolve().parents[1] / "data" / "kaggle" / "student_academic_performance.csv"
    if not dataset.exists():
        raise HTTPException(404, "Bundled Kaggle dataset is not available.")
    with dataset.open(encoding="utf-8-sig", newline="") as file:
        # Re-importing replaces only old Kaggle records; personal survey data is retained.
        db.execute(delete(StudentRecord).where(StudentRecord.source.like("kaggle%")))
        records = [record_from_row(row, "kaggle-academic-performance", index) for index, row in enumerate(csv.DictReader(file), start=1)]
    db.add_all(records)
    db.commit()
    return {"imported": len(records), "source": "Kaggle Student Academic Performance Dataset"}


@app.delete("/api/students")
def clear_students(db: Session = Depends(get_db)):
    db.execute(delete(StudentRecord))
    db.commit()
    return {"message": "All stored student records were removed."}
