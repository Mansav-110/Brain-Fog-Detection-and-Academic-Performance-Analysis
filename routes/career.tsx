import { createFileRoute } from "@tanstack/react-router";
import { CareerPanel } from "@/components/CareerPanel";

export const Route = createFileRoute("/career")({
  head: () => ({
    meta: [
      { title: "Career Recommendations — Brain Fog Analyzer" },
      {
        name: "description",
        content: "Get career suggestions based on cognitive profile, focus, and stress levels.",
      },
    ],
  }),
  component: CareerPage,
});

function CareerPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 font-heading text-2xl font-bold">Career Recommendations</h1>
      <CareerPanel />
    </div>
  );
}
