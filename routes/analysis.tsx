import { createFileRoute } from "@tanstack/react-router";
import { AnalysisDashboard } from "@/components/AnalysisDashboard";

export const Route = createFileRoute("/analysis")({
  head: () => ({
    meta: [
      { title: "Data Analysis — Brain Fog Analyzer" },
      {
        name: "description",
        content:
          "Comprehensive analysis of brain fog by age, gender, course, year, sleep, and stress.",
      },
    ],
  }),
  component: AnalysisPage,
});

function AnalysisPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 font-heading text-2xl font-bold">Data Analysis Dashboard</h1>
      <AnalysisDashboard />
    </div>
  );
}
