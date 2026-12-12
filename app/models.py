from datetime import datetime

from sqlalchemy import DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


class StudentRecord(Base):
    __tablename__ = "student_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    source: Mapped[str] = mapped_column(String(80), default="survey")
    name: Mapped[str] = mapped_column(String(160), default="Anonymous")
    age: Mapped[float] = mapped_column(Float, default=0)
    gender: Mapped[str] = mapped_column(String(50), default="Unknown")
    course: Mapped[str] = mapped_column(String(120), default="Unknown")
    year_of_study: Mapped[float] = mapped_column(Float, default=0)
    focus_level: Mapped[float] = mapped_column(Float, default=0)
    study_hours: Mapped[float] = mapped_column(Float, default=0)
    physical_activity: Mapped[float] = mapped_column(Float, default=0)
    sleep_hours: Mapped[float] = mapped_column(Float, default=0)
    screen_time: Mapped[float] = mapped_column(Float, default=0)
    social_media_usage: Mapped[float] = mapped_column(Float, default=0)
    stress_level: Mapped[float] = mapped_column(Float, default=0)
    concentration_difficulty: Mapped[float] = mapped_column(Float, default=0)
    memory_issues: Mapped[float] = mapped_column(Float, default=0)
    mental_fatigue: Mapped[float] = mapped_column(Float, default=0)
    headache: Mapped[float] = mapped_column(Float, default=0)
    attendance: Mapped[float] = mapped_column(Float, default=0)
    assignment_marks: Mapped[float] = mapped_column(Float, default=0)
    internal_exam_marks: Mapped[float] = mapped_column(Float, default=0)
    academic_performance: Mapped[float] = mapped_column(Float, default=0)
    brain_fog_score: Mapped[float] = mapped_column(Float, default=0)
    brain_fog_level: Mapped[str] = mapped_column(String(12), default="Low")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
