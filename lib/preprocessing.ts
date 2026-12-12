import Papa from "papaparse";
import { type StudentRecord } from "./data-types";

const FREQUENCY_MAP: Record<string, number> = {
  never: 0,
  rarely: 0,
  no: 0,
  sometimes: 1,
  occasionally: 1,
  moderate: 1,
  often: 2,
  frequently: 2,
  yes: 2,
  always: 3,
  "very often": 3,
  "very frequently": 3,
  low: 1,
  medium: 2,
  high: 3,
  "very high": 4,
  poor: 1,
  average: 2,
  good: 3,
  excellent: 4,
};

function toNum(val: unknown): number {
  if (val === null || val === undefined || val === "") return NaN;
  const n = Number(val);
  if (!isNaN(n)) return n;
  const s = String(val).toLowerCase().trim();
  return FREQUENCY_MAP[s] ?? NaN;
}

function findCol(headers: string[], keywords: string[]): string | undefined {
  return headers.find((h) => {
    const lower = h.toLowerCase().replace(/[^a-z0-9]/g, "");
    return keywords.some((k) => lower.includes(k.replace(/[^a-z0-9]/g, "")));
  });
}

export function parseCSV(file: File): Promise<StudentRecord[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const records = processRawData(results.data as Record<string, unknown>[]);
          resolve(records);
        } catch (e) {
          reject(e);
        }
      },
      error: reject,
    });
  });
}

function processRawData(rows: Record<string, unknown>[]): StudentRecord[] {
  if (rows.length === 0) throw new Error("Empty dataset");
  const headers = Object.keys(rows[0]);

  const colMap = {
    name: findCol(headers, ["name", "studentname", "fullname"]),
    age: findCol(headers, ["age"]),
    gender: findCol(headers, ["gender", "sex"]),
    course: findCol(headers, ["course", "department", "branch", "program"]),
    yearOfStudy: findCol(headers, ["year", "yearofstudy", "studyyear"]),
    focusLevel: findCol(headers, ["focus", "focuslevel", "attention"]),
    understandingSubjects: findCol(headers, ["understanding", "comprehension"]),
    studyHours: findCol(headers, ["studyhours", "studytime", "hoursofstud"]),
    physicalActivity: findCol(headers, ["physicalactivity", "exercise", "activityhours"]),
    workingHours: findCol(headers, ["working", "workhours"]),
    sleepHours: findCol(headers, ["sleep", "sleephours", "sleeptime", "hoursofsleep"]),
    screenTime: findCol(headers, ["screen", "screentime"]),
    socialMediaUsage: findCol(headers, ["socialmedia", "social"]),
    stressLevel: findCol(headers, ["stress", "stresslevel"]),
    concentrationDifficulty: findCol(headers, ["concentration", "concentrationdifficulty"]),
    memoryIssues: findCol(headers, ["memory", "memoryissues", "memoryproblems"]),
    mentalFatigue: findCol(headers, ["fatigue", "mentalfatigue", "tired"]),
    headache: findCol(headers, ["headache", "headaches"]),
    attendance: findCol(headers, ["attendance"]),
    assignmentMarks: findCol(headers, ["assignment", "assignmentscore"]),
    internalExamMarks: findCol(headers, ["internal", "midterm"]),
    academicPerformance: findCol(headers, [
      "academic",
      "performance",
      "marks",
      "gpa",
      "cgpa",
      "grade",
    ]),
  };

  const records: StudentRecord[] = [];

  for (const row of rows) {
    const get = (col: string | undefined) => (col ? row[col] : undefined);
    const getNum = (col: string | undefined) => {
      const v = toNum(get(col));
      return isNaN(v) ? 0 : v;
    };

    const concentration = getNum(colMap.concentrationDifficulty);
    const memory = getNum(colMap.memoryIssues);
    const fatigue = getNum(colMap.mentalFatigue);
    const brainFogScore = (concentration + memory + fatigue) / 3;

    let brainFogLevel: "Low" | "Medium" | "High" = "Low";
    if (brainFogScore >= 2) brainFogLevel = "High";
    else if (brainFogScore >= 1) brainFogLevel = "Medium";

    const record: StudentRecord = {
      source: "local-preview",
      name: String(get(colMap.name) ?? "Unknown"),
      age: getNum(colMap.age),
      gender: String(get(colMap.gender) ?? "Unknown"),
      course: String(get(colMap.course) ?? "Unknown"),
      yearOfStudy: getNum(colMap.yearOfStudy),
      focusLevel: getNum(colMap.focusLevel),
      understandingSubjects: getNum(colMap.understandingSubjects),
      studyHours: getNum(colMap.studyHours),
      physicalActivity: getNum(colMap.physicalActivity),
      workingHours: getNum(colMap.workingHours),
      sleepHours: getNum(colMap.sleepHours),
      screenTime: getNum(colMap.screenTime),
      socialMediaUsage: getNum(colMap.socialMediaUsage),
      stressLevel: getNum(colMap.stressLevel),
      concentrationDifficulty: concentration,
      memoryIssues: memory,
      mentalFatigue: fatigue,
      headache: getNum(colMap.headache),
      attendance: getNum(colMap.attendance),
      assignmentMarks: getNum(colMap.assignmentMarks),
      internalExamMarks: getNum(colMap.internalExamMarks),
      academicPerformance: getNum(colMap.academicPerformance),
      brainFogScore,
      brainFogLevel,
    };

    // Add all original columns too
    for (const h of headers) {
      if (!(h in record)) {
        record[h] = toNum(row[h]) || String(row[h] ?? "");
      }
    }

    records.push(record);
  }

  return records;
}
