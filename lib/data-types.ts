export interface StudentRecord {
  source: string;
  name: string;
  age: number;
  gender: string;
  course: string;
  yearOfStudy: number;
  focusLevel: number;
  understandingSubjects: number;
  studyHours: number;
  physicalActivity: number;
  workingHours: number;
  sleepHours: number;
  screenTime: number;
  socialMediaUsage: number;
  stressLevel: number;
  concentrationDifficulty: number;
  memoryIssues: number;
  mentalFatigue: number;
  headache: number;
  attendance: number;
  assignmentMarks: number;
  internalExamMarks: number;
  academicPerformance: number;
  brainFogScore: number;
  brainFogLevel: "Low" | "Medium" | "High";
  [key: string]: string | number;
}

export interface AnalysisResult {
  groupBy: string;
  groups: { label: string; avgBrainFog: number; avgPerformance: number; count: number }[];
}

export interface PredictionResult {
  model: string;
  rocAuc: number;
  balancedAccuracy: number;
  precision: number;
  recall: number;
  f1: number;
  classes?: string[];
  confusionMatrix: number[][];
  validationMethod?: string;
  resampling?: string;
  foldBalancedAccuracy?: number[];
  cvMeanBalancedAccuracy?: number;
  cvStdBalancedAccuracy?: number;
  bestParameters?: Record<string, string | number | boolean | null>;
}

export interface ModelReadiness {
  trainableRecords: number;
  classCount: number;
  classCounts: Record<"Low" | "Medium" | "High", number>;
  message: string | null;
}

export interface BackendPredictionResult {
  readiness: ModelReadiness;
  brainFogLevel?: "Low" | "Medium" | "High";
  confidence?: number;
  predictedAcademicPerformance?: number | null;
  academicRisk?: "Low" | "Medium" | "High" | "Unavailable";
  reasons?: string[];
  aiInsights?: {
    summary: string;
    keyFactors: string[];
    suggestions: string[];
    disclaimer: string;
  };
  error?: string;
}

export interface CareerSuggestion {
  career: string;
  category: string;
  match: number;
  reason: string;
}

export interface Insight {
  icon: string;
  text: string;
  type: "positive" | "negative" | "neutral";
}
