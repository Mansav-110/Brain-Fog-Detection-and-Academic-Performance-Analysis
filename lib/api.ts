import type {
  BackendPredictionResult,
  ModelReadiness,
  PredictionResult,
  StudentRecord,
} from "./data-types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8010";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail ?? "The API request failed.");
  }
  return response.json() as Promise<T>;
}

export const api = {
  getStudents: () => request<StudentRecord[]>("/api/students"),
  seedKaggle: () => request<{ imported: number }>("/api/students/seed-kaggle", { method: "POST" }),
  clearStudents: () => request<{ message: string }>("/api/students", { method: "DELETE" }),
  uploadStudents: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{ imported: number; skipped?: number }>("/api/students/upload", { method: "POST", body: form });
  },
  getModelReadiness: () => request<ModelReadiness>("/api/ml/readiness"),
  trainModels: () =>
    request<{ readiness: ModelReadiness; results: PredictionResult[] }>("/api/ml/train", {
      method: "POST",
    }),
  predictBrainFog: (input: Record<string, number>) =>
    request<BackendPredictionResult>("/api/ml/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
};
