import { createFileRoute } from "@tanstack/react-router";
import { InsightsPanel } from "@/components/InsightsPanel";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "AI Insights — Brain Fog Analyzer" },
      {
        name: "description",
        content: "AI-generated insights on how brain fog impacts academic performance.",
      },
    ],
  }),
  component: InsightsPage,
});

function InsightsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 font-heading text-2xl font-bold">AI Insights</h1>
      <InsightsPanel />
    </div>
  );
}
