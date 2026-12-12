import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useDataStore } from "@/lib/data-store";
import type { BackendPredictionResult, ModelReadiness, PredictionResult } from "@/lib/data-types";
import { Cpu, RefreshCw, Sparkles } from "lucide-react";

const INPUT_LABELS = {
  sleep_hours: "Sleep hours",
  screen_time: "Screen time",
  study_hours: "Study hours",
  physical_activity: "Physical activity hours",
  stress_level: "Stress level (0-4)",
  focus_level: "Focus level (0-4)",
  social_media_usage: "Social media hours",
  attendance: "Attendance (%)",
} as const;
type InputKey = keyof typeof INPUT_LABELS;
const INPUT_KEYS = Object.keys(INPUT_LABELS) as InputKey[];
const EMPTY_INPUTS: Record<InputKey, string> = {
  sleep_hours: "",
  screen_time: "",
  study_hours: "",
  physical_activity: "",
  stress_level: "",
  focus_level: "",
  social_media_usage: "",
  attendance: "",
};

export function PredictionPanel() {
  const data = useDataStore();
  const [results, setResults] = useState<PredictionResult[]>([]);
  const [readiness, setReadiness] = useState<ModelReadiness | null>(null);
  const [prediction, setPrediction] = useState<BackendPredictionResult | null>(null);
  const [form, setForm] = useState<Record<InputKey, string>>(EMPTY_INPUTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getModelReadiness()
      .then(setReadiness)
      .catch((requestError) =>
        setError(
          requestError instanceof Error ? requestError.message : "Could not reach the ML API.",
        ),
      );
  }, [data]);

  const handleRun = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.trainModels();
      setReadiness(response.readiness);
      setResults(response.results);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Model training failed.");
    } finally {
      setLoading(false);
    }
  };

  const handlePredict = async () => {
    const missingFields = INPUT_KEYS.filter((key) => form[key].trim() === "");
    if (missingFields.length > 0) {
      setError(`Please enter: ${missingFields.map((key) => INPUT_LABELS[key]).join(", ")}.`);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const input = Object.fromEntries(INPUT_KEYS.map((key) => [key, Number(form[key])])) as Record<
        string,
        number
      >;
      const response = await api.predictBrainFog(input);
      setReadiness(response.readiness);
      setPrediction(response);
      if (response.error) setError(response.error);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium text-muted-foreground">No data loaded</p>
        <p className="text-sm text-muted-foreground">Upload your labelled survey dataset first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-heading text-xl">
            <Cpu className="h-5 w-5 text-primary" /> Python ML Classification Models
          </CardTitle>
          <CardDescription>
            Logistic Regression, SVM, and Random Forest use nested stratified 5-fold
            cross-validation, training-fold-only class balancing, and 3-fold tuning.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            Kaggle and smartwatch data support analysis only. Evaluation requires your own labelled
            survey data.
          </p>
          {readiness?.message && (
            <div className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
              {readiness.message} Eligible records: {readiness.trainableRecords}. Low:{" "}
              {readiness.classCounts.Low}, Medium: {readiness.classCounts.Medium}, High:{" "}
              {readiness.classCounts.High}.
            </div>
          )}
          {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
          <Button
            onClick={handleRun}
            className="mb-4"
            disabled={loading || Boolean(readiness?.message)}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />{" "}
            {loading ? "Running cross-validation..." : "Run Cross-Validated Models"}
          </Button>
          {results.length > 0 && (
            <div className="grid gap-4 md:grid-cols-3">
              {results.map((result) => (
                <ModelCard key={result.model} result={result} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-lg">
            Individual Brain Fog and Academic-Risk Prediction
          </CardTitle>
          <CardDescription>
            Enter behavioural and academic inputs to receive a screening prediction.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(form).map(([key, value]) => (
              <label key={key} className="text-xs font-medium text-muted-foreground">
                {INPUT_LABELS[key as InputKey]}
                <input
                  type="number"
                  value={value}
                  required
                  placeholder="Enter value"
                  min={0}
                  max={key === "attendance" ? 100 : 24}
                  step={key.includes("hours") || key === "screen_time" ? 0.5 : 1}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, [key]: event.target.value }))
                  }
                  className="mt-1 block w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
            ))}
          </div>
          <Button
            className="mt-4"
            onClick={handlePredict}
            disabled={loading || Boolean(readiness?.message)}
          >
            Predict Student Risk
          </Button>
          {prediction?.brainFogLevel && <PredictionSummary prediction={prediction} />}
        </CardContent>
      </Card>
    </div>
  );
}

function ModelCard({ result }: { result: PredictionResult }) {
  const labels = result.classes ?? ["Low", "Medium", "High"];
  return (
    <Card className="border shadow-card">
      <CardContent className="p-4">
        <h4 className="mb-2 font-heading text-sm font-semibold">{result.model}</h4>
        <p className="mb-3 text-2xl font-bold text-primary">
          {(result.rocAuc * 100).toFixed(1)}%
        </p>
        <p className="-mt-3 mb-3 text-[10px] text-muted-foreground">Cross-validated macro ROC-AUC</p>
        <div className="mb-3 grid grid-cols-2 gap-1 text-center text-[10px] text-muted-foreground">
          <span>
            Balanced accuracy
            <br />
            <strong>{(result.balancedAccuracy * 100).toFixed(1)}%</strong>
          </span>
          <span>
            Precision (macro)
            <br />
            <strong>{(result.precision * 100).toFixed(1)}%</strong>
          </span>
          <span>
            Recall (macro)
            <br />
            <strong>{(result.recall * 100).toFixed(1)}%</strong>
          </span>
          <span>
            F1-score (macro)
            <br />
            <strong>{(result.f1 * 100).toFixed(1)}%</strong>
          </span>
        </div>
        <p className="mb-2 text-[10px] leading-relaxed text-muted-foreground">
          {result.validationMethod ?? "Stratified cross-validation"}<br />
          Mean CV balanced accuracy: {((result.cvMeanBalancedAccuracy ?? result.balancedAccuracy) * 100).toFixed(1)}%<br />
          CV balanced-accuracy SD: {(result.cvStdBalancedAccuracy ?? 0).toFixed(3)}<br />
          {result.resampling ?? "Balanced training folds"}
        </p>
        {result.bestParameters && (
          <p className="mb-3 break-words text-[10px] leading-relaxed text-muted-foreground">
            Tuned: {Object.entries(result.bestParameters)
              .map(([key, value]) => `${key}=${String(value)}`)
              .join(", ")}
          </p>
        )}
        <p className="mb-1 text-xs text-muted-foreground">Confusion matrix</p>
        <div className="overflow-x-auto">
          <table className="text-xs">
            <thead>
              <tr>
                <th className="px-1">Actual / Pred</th>
                {labels.map((label) => (
                  <th key={label} className="px-1">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.confusionMatrix.map((row, index) => (
                <tr key={labels[index]}>
                  <td className="px-1 font-medium">{labels[index]}</td>
                  {row.map((value, column) => (
                    <td key={column} className="px-1 text-center">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function PredictionSummary({ prediction }: { prediction: BackendPredictionResult }) {
  const risk = prediction.academicRisk ?? "Unavailable";
  return (
    <div className="mt-5 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
      <p>
        <strong>Brain Fog Level:</strong> {prediction.brainFogLevel} (
        {((prediction.confidence ?? 0) * 100).toFixed(0)}% model confidence)
      </p>
      <p className="mt-1">
        <strong>Predicted Academic Risk:</strong> {risk}
      </p>
      {prediction.predictedAcademicPerformance !== null &&
        prediction.predictedAcademicPerformance !== undefined && (
          <p className="mt-1">
            <strong>Predicted Academic Performance:</strong>{" "}
            {prediction.predictedAcademicPerformance}
          </p>
        )}
      <p className="mt-1">
        <strong>Contributing factors:</strong> {prediction.reasons?.join(", ")}
      </p>
      {prediction.aiInsights && (
        <div className="mt-4 rounded-lg border border-primary/20 bg-background/70 p-4">
          <h4 className="flex items-center gap-2 font-heading text-sm font-semibold text-primary">
            <Sparkles className="h-4 w-4" /> AI Personal Insights
          </h4>
          <p className="mt-2 text-sm">{prediction.aiInsights.summary}</p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Main factors detected
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {prediction.aiInsights.keyFactors.map((factor) => (
              <li key={factor}>{factor}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Suggestions for you
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {prediction.aiInsights.suggestions.map((suggestion) => (
              <li key={suggestion}>{suggestion}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">{prediction.aiInsights.disclaimer}</p>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Screening support only, not a medical diagnosis.
      </p>
    </div>
  );
}
