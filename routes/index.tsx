import { createFileRoute } from "@tanstack/react-router";
import { DataUploader } from "@/components/DataUploader";
import { Brain, BarChart3, Cpu, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Brain Fog Detection & Academic Performance Analyzer" },
      {
        name: "description",
        content:
          "Analyze student survey data to detect brain fog patterns and their impact on academic performance using ML models.",
      },
      { property: "og:title", content: "Brain Fog Detection & Academic Performance Analyzer" },
      {
        property: "og:description",
        content: "ML-powered analysis of brain fog and academic performance.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">
          Brain Fog Detection & Academic Performance Analyzer
        </h1>
        <p className="mt-2 text-muted-foreground">
          Upload your Google Forms survey data to get ML-powered insights on brain fog and academic
          impact
        </p>
        <Button className="mt-5" size="lg" asChild>
          <a href="#start-analysis">Start Analysis</a>
        </Button>
      </div>

      <div className="mb-8 grid gap-3 sm:grid-cols-4">
        <FeatureCard
          icon={<Brain className="h-5 w-5" />}
          title="Brain Fog Score"
          desc="Auto-computed from concentration, memory & fatigue"
        />
        <FeatureCard
          icon={<BarChart3 className="h-5 w-5" />}
          title="Visual Analytics"
          desc="Charts, heatmaps & correlation analysis"
        />
        <FeatureCard
          icon={<Cpu className="h-5 w-5" />}
          title="ML Predictions"
          desc="KNN, Logistic Regression & Decision Trees"
        />
        <FeatureCard
          icon={<Briefcase className="h-5 w-5" />}
          title="Career Guidance"
          desc="Recommendations based on cognitive profile"
        />
      </div>

      <section id="start-analysis" className="scroll-mt-6">
        <DataUploader />
      </section>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-card">
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="font-heading text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
    </div>
  );
}
