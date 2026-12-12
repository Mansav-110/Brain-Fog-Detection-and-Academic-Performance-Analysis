import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useDataStore } from "@/lib/data-store";
import { generateInsights } from "@/lib/analysis";

export function InsightsPanel() {
  const data = useDataStore();
  const insights = useMemo(() => generateInsights(data), [data]);

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium text-muted-foreground">No data loaded</p>
        <p className="text-sm text-muted-foreground">Upload a dataset first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-xl font-bold">AI-Generated Insights</h2>
      <p className="text-sm text-muted-foreground">
        Automatically discovered patterns from your dataset
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {insights.map((insight, i) => (
          <Card
            key={i}
            className={`shadow-card border-l-4 ${
              insight.type === "positive"
                ? "border-l-brain-low"
                : insight.type === "negative"
                  ? "border-l-brain-high"
                  : "border-l-primary"
            }`}
          >
            <CardContent className="flex items-start gap-3 p-4">
              <span className="text-2xl">{insight.icon}</span>
              <p className="text-sm leading-relaxed text-foreground">{insight.text}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
