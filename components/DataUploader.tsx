import { useCallback, useState } from "react";
import { Database, FileSpreadsheet, CheckCircle2, AlertCircle, Trash2, Upload } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { refreshStoredData } from "@/lib/data-store";
import { type StudentRecord } from "@/lib/data-types";

export function DataUploader() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [recordCount, setRecordCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<StudentRecord[]>([]);

  const handleFile = useCallback(async (file: File) => {
    setStatus("loading");
    setError("");
    try {
      const result = await api.uploadStudents(file);
      const records = await refreshStoredData();
      setRecordCount(result.imported);
      setSkippedCount(result.skipped ?? 0);
      setPreview(records.slice(-5));
      setStatus("success");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to parse file");
      setStatus("error");
    }
  }, []);

  const loadKaggle = useCallback(async () => {
    setStatus("loading");
    setError("");
    try {
      const result = await api.seedKaggle();
      const records = await refreshStoredData();
      setRecordCount(result.imported);
      setSkippedCount(0);
      setPreview(records.slice(-5));
      setStatus("success");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the Kaggle dataset.");
      setStatus("error");
    }
  }, []);

  const clearData = useCallback(async () => {
    try {
      await api.clearStudents();
      await refreshStoredData();
      setPreview([]);
      setRecordCount(0);
      setSkippedCount(0);
      setStatus("idle");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not clear stored data.");
      setStatus("error");
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  return (
    <div className="space-y-6">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">Upload Survey Dataset</CardTitle>
          <CardDescription>Upload your Google Forms CSV file to begin analysis</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 p-10 transition-colors hover:border-primary/50 hover:bg-primary/10"
          >
            {status === "loading" ? (
              <div className="flex flex-col items-center gap-3">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                <p className="text-sm text-muted-foreground">Processing your data...</p>
              </div>
            ) : status === "success" ? (
              <div className="flex flex-col items-center gap-3">
                <CheckCircle2 className="h-10 w-10 text-success" />
                <p className="text-sm font-medium text-foreground">
                  {recordCount} records saved to PostgreSQL successfully!
                </p>
                {skippedCount > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {skippedCount} incomplete response{skippedCount === 1 ? " was" : "s were"} skipped.
                  </p>
                )}
                <Button variant="outline" size="sm" onClick={() => setStatus("idle")}>
                  Upload different file
                </Button>
              </div>
            ) : (
              <>
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
                  <Upload className="h-7 w-7 text-primary" />
                </div>
                <p className="mb-1 text-sm font-medium text-foreground">
                  Drag & drop your CSV file here
                </p>
                <p className="mb-4 text-xs text-muted-foreground">or click to browse</p>
                <label>
                  <Button variant="default" size="sm" asChild>
                    <span>
                      <FileSpreadsheet className="mr-1.5 h-4 w-4" />
                      Choose CSV File
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFile(file);
                    }}
                  />
                </label>
                <Button variant="outline" size="sm" className="mt-3" onClick={loadKaggle}>
                  <Database className="mr-1.5 h-4 w-4" />
                  Load Kaggle Dataset
                </Button>
              </>
            )}
            {status === "error" && (
              <div className="mt-4 flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={clearData} disabled={status === "loading"}>
          <Trash2 className="mr-1.5 h-4 w-4" /> Clear stored data
        </Button>
      </div>

      {preview.length > 0 && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="font-heading text-lg">Data Preview</CardTitle>
            <CardDescription>
              Showing first 5 records with computed brain fog scores
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/50">
                    {[
                      "Name",
                      "Age",
                      "Gender",
                      "Sleep",
                      "Stress",
                      "Focus",
                      "Brain Fog Score",
                      "Brain Fog Level",
                      "Performance",
                    ].map((h) => (
                      <th
                        key={h}
                        className="whitespace-nowrap px-3 py-2 text-left font-medium text-muted-foreground"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((r, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="px-3 py-2 font-medium">{r.name}</td>
                      <td className="px-3 py-2">{r.age}</td>
                      <td className="px-3 py-2">{r.gender}</td>
                      <td className="px-3 py-2">{r.sleepHours}h</td>
                      <td className="px-3 py-2">{r.stressLevel}</td>
                      <td className="px-3 py-2">{r.focusLevel}</td>
                      <td className="px-3 py-2">{r.brainFogScore.toFixed(2)}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                            r.brainFogLevel === "Low"
                              ? "bg-brain-low/15 text-brain-low"
                              : r.brainFogLevel === "Medium"
                                ? "bg-brain-medium/15 text-brain-medium"
                                : "bg-brain-high/15 text-brain-high"
                          }`}
                        >
                          {r.brainFogLevel}
                        </span>
                      </td>
                      <td className="px-3 py-2">{r.academicPerformance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-card border-primary/20 bg-insight">
        <CardContent className="p-5">
          <h3 className="mb-2 font-heading text-sm font-semibold text-insight-foreground">
            Expected CSV Columns
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Your project&apos;s Google Forms export is accepted directly. It is anonymised and its
            sleep, screen-time, stress, study, activity, cognitive-symptom, and academic-response
            columns are converted to ML-ready values. Other CSV files should include Name, Sleep
            Hours, Screen Time, Stress Level, Concentration Difficulty, Memory Issues, Mental
            Fatigue, Academic Performance, and Brain Fog Level (Low/Medium/High).
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            <strong>ML note:</strong> For this form, Brain Fog Level is a transparent screening label
            derived from the six cognitive-symptom answers. Your data is stored in PostgreSQL;
            Kaggle data is analysis-only and cannot produce an ML accuracy.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
