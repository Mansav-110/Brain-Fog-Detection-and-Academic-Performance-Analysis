import { createFileRoute } from "@tanstack/react-router";
import { PredictionPanel } from "@/components/PredictionPanel";

export const Route = createFileRoute("/predictions")({
  head: () => ({
    meta: [
      { title: "ML Predictions — Brain Fog Analyzer" },
      {
        name: "description",
        content:
          "Run KNN, Logistic Regression, and Decision Tree models to classify brain fog levels.",
      },
    ],
  }),
  component: PredictionsPage,
});

function PredictionsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 font-heading text-2xl font-bold">ML Predictions</h1>
      <PredictionPanel />
    </div>
  );
}
