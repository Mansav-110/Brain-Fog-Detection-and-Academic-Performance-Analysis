import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDataStore } from "@/lib/data-store";
import { getCareerSuggestions } from "@/lib/analysis";
import { type CareerSuggestion } from "@/lib/data-types";
import { Briefcase, Target } from "lucide-react";

const CATEGORY_COLORS: Record<string, string> = {
  Technical: "bg-chart-1/15 text-chart-1",
  Analytical: "bg-chart-2/15 text-chart-2",
  Creative: "bg-chart-3/15 text-chart-3",
  Management: "bg-chart-4/15 text-chart-4",
  Education: "bg-chart-5/15 text-chart-5",
  Flexible: "bg-primary/15 text-primary",
};

export function CareerPanel() {
  const data = useDataStore();
  const [form, setForm] = useState({ focusLevel: 3, stressLevel: 2, brainFogScore: 1 });
  const [suggestions, setSuggestions] = useState<CareerSuggestion[]>([]);

  // Average-based suggestions from dataset
  const avgSuggestions = useMemo(() => {
    if (data.length === 0) return [];
    const avg = {
      focusLevel: +(data.reduce((s, r) => s + r.focusLevel, 0) / data.length).toFixed(1),
      stressLevel: +(data.reduce((s, r) => s + r.stressLevel, 0) / data.length).toFixed(1),
      brainFogScore: +(data.reduce((s, r) => s + r.brainFogScore, 0) / data.length).toFixed(2),
    };
    return getCareerSuggestions(avg);
  }, [data]);

  const handleGenerate = () => {
    setSuggestions(getCareerSuggestions(form));
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" />
            Career Recommendation Engine
          </CardTitle>
          <CardDescription>
            Get personalized career suggestions based on cognitive profile
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Focus Level (0-4)
              </label>
              <input
                type="number"
                min={0}
                max={4}
                value={form.focusLevel}
                onChange={(e) => setForm((f) => ({ ...f, focusLevel: Number(e.target.value) }))}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Stress Level (0-4)
              </label>
              <input
                type="number"
                min={0}
                max={4}
                value={form.stressLevel}
                onChange={(e) => setForm((f) => ({ ...f, stressLevel: Number(e.target.value) }))}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Brain Fog Score (0-3)
              </label>
              <input
                type="number"
                min={0}
                max={3}
                step={0.1}
                value={form.brainFogScore}
                onChange={(e) => setForm((f) => ({ ...f, brainFogScore: Number(e.target.value) }))}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          <Button className="mt-4" onClick={handleGenerate}>
            <Target className="mr-1.5 h-4 w-4" />
            Get Career Suggestions
          </Button>
        </CardContent>
      </Card>

      {suggestions.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {suggestions.map((s, i) => (
            <CareerCard key={i} suggestion={s} rank={i + 1} />
          ))}
        </div>
      )}

      {data.length > 0 && suggestions.length === 0 && avgSuggestions.length > 0 && (
        <>
          <h3 className="font-heading text-lg font-semibold">
            Suggestions Based on Dataset Average
          </h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {avgSuggestions.map((s, i) => (
              <CareerCard key={i} suggestion={s} rank={i + 1} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function CareerCard({ suggestion, rank }: { suggestion: CareerSuggestion; rank: number }) {
  return (
    <Card className="shadow-card hover:shadow-card-hover transition-shadow">
      <CardContent className="p-4">
        <div className="mb-2 flex items-center justify-between">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${CATEGORY_COLORS[suggestion.category] ?? "bg-muted text-muted-foreground"}`}
          >
            {suggestion.category}
          </span>
          <span className="text-xs text-muted-foreground">#{rank}</span>
        </div>
        <h4 className="mb-1 font-heading text-base font-semibold text-foreground">
          {suggestion.career}
        </h4>
        <div className="mb-2 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full gradient-primary"
            style={{ width: `${suggestion.match}%` }}
          />
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{suggestion.reason}</p>
          <span className="ml-2 shrink-0 text-sm font-bold text-primary">{suggestion.match}%</span>
        </div>
      </CardContent>
    </Card>
  );
}
