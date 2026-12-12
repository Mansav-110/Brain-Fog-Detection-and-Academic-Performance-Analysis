import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataStore } from "@/lib/data-store";
import { runAnalyses, getCorrelationMatrix } from "@/lib/analysis";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  ScatterChart,
  Scatter,
} from "recharts";

const COLORS = [
  "oklch(0.55 0.18 250)",
  "oklch(0.65 0.17 170)",
  "oklch(0.70 0.18 310)",
  "oklch(0.78 0.15 80)",
  "oklch(0.60 0.22 30)",
  "oklch(0.55 0.15 200)",
];
const FOG_COLORS: Record<string, string> = {
  Low: "oklch(0.72 0.17 155)",
  Medium: "oklch(0.78 0.16 80)",
  High: "oklch(0.63 0.24 25)",
};
const chartTooltipStyle = {
  backgroundColor: "var(--chart-tooltip)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  color: "var(--chart-tooltip-foreground)",
};
const chartTick = { fontSize: 11, fill: "var(--chart-tick)" };

export function AnalysisDashboard() {
  const data = useDataStore();
  const analyses = useMemo(() => runAnalyses(data), [data]);
  const corrData = useMemo(() => getCorrelationMatrix(data), [data]);

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium text-muted-foreground">No data loaded yet</p>
        <p className="text-sm text-muted-foreground">Please upload a dataset first.</p>
      </div>
    );
  }

  const fogDistribution = [
    { name: "Low", value: data.filter((r) => r.brainFogLevel === "Low").length },
    { name: "Medium", value: data.filter((r) => r.brainFogLevel === "Medium").length },
    { name: "High", value: data.filter((r) => r.brainFogLevel === "High").length },
  ];

  const sleepVsFog = data.map((r) => ({
    sleep: r.sleepHours,
    fog: r.brainFogScore,
    perf: r.academicPerformance,
  }));
  const stressVsPerf = data.map((r) => ({
    stress: r.stressLevel,
    performance: r.academicPerformance,
    fog: r.brainFogScore,
  }));

  const titleMap: Record<string, string> = {
    age: "Age-wise Analysis",
    gender: "Gender-wise Analysis",
    course: "Course-wise Analysis",
    yearOfStudy: "Year-wise Analysis",
    brainFogLevel: "Brain Fog Level Distribution",
    stressLevel: "Stress Level Analysis",
  };
  const axisMap: Record<string, { x: string; y: string }> = {
    age: { x: "Age Group", y: "Average Score" },
    gender: { x: "Gender", y: "Average Score" },
    course: { x: "Course", y: "Average Score" },
    yearOfStudy: { x: "Year of Study", y: "Average Score" },
    brainFogLevel: { x: "Brain Fog Level", y: "Average Score" },
    stressLevel: { x: "Stress Level", y: "Average Score" },
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Total Students" value={data.length} />
        <StatCard
          label="Avg Brain Fog"
          value={+(data.reduce((s, r) => s + r.brainFogScore, 0) / data.length).toFixed(2)}
        />
        <StatCard
          label="Avg Performance"
          value={+(data.reduce((s, r) => s + r.academicPerformance, 0) / data.length).toFixed(1)}
        />
        <StatCard
          label="High Fog Students"
          value={`${((data.filter((r) => r.brainFogLevel === "High").length / data.length) * 100).toFixed(0)}%`}
        />
      </div>

      {/* Brain Fog Distribution Pie */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-base">Brain Fog Level Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={fogDistribution}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                labelLine={{ stroke: "var(--chart-tick)" }}
              >
                {fogDistribution.map((entry) => (
                  <Cell key={entry.name} fill={FOG_COLORS[entry.name]} />
                ))}
              </Pie>
              <Legend wrapperStyle={{ color: "var(--chart-tick)" }} />
              <Tooltip contentStyle={chartTooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Group analyses as bar charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {analyses
          .filter((a) => a.groups.length > 1)
          .map((analysis) => (
            <Card key={analysis.groupBy} className="shadow-card">
              <CardHeader>
                <CardTitle className="font-heading text-base">
                  {titleMap[analysis.groupBy] ?? analysis.groupBy}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={analysis.groups.slice(0, 10)}
                    margin={{ top: 30, right: 12, left: 18, bottom: analysis.groupBy === "course" ? 48 : 34 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis
                      dataKey="label"
                      tick={chartTick}
                      angle={analysis.groupBy === "course" ? -25 : 0}
                      textAnchor={analysis.groupBy === "course" ? "end" : "middle"}
                      height={analysis.groupBy === "course" ? 58 : 34}
                      label={{
                        value: axisMap[analysis.groupBy]?.x ?? "Group",
                        position: "insideBottom",
                        offset: -4,
                        fill: "var(--chart-tick)",
                      }}
                    />
                    <YAxis
                      width={78}
                      tick={chartTick}
                      label={{
                        value: axisMap[analysis.groupBy]?.y ?? "Average Score",
                        angle: -90,
                        position: "insideLeft",
                        offset: 10,
                        fill: "var(--chart-tick)",
                      }}
                    />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Bar
                      dataKey="avgBrainFog"
                      name="Avg Brain Fog"
                      fill="oklch(0.60 0.22 30)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="avgPerformance"
                      name="Avg Academic Performance"
                      fill="oklch(0.55 0.18 250)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Legend
                      verticalAlign="top"
                      height={26}
                      wrapperStyle={{ color: "var(--chart-tick)" }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          ))}
      </div>

      {/* Sleep vs Brain Fog Scatter */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-base">Sleep Hours vs Brain Fog</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart margin={{ top: 30, right: 12, left: 24, bottom: 34 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis
                dataKey="sleep"
                name="Sleep Hours"
                tick={chartTick}
                label={{
                  value: "Sleep Hours",
                  position: "insideBottom",
                  offset: -4,
                  fill: "var(--chart-tick)",
                }}
              />
              <YAxis
                dataKey="fog"
                name="Brain Fog Score"
                width={86}
                tick={chartTick}
                label={{
                  value: "Brain Fog Score",
                  angle: -90,
                  position: "insideLeft",
                  offset: 10,
                  fill: "var(--chart-tick)",
                }}
              />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Scatter data={sleepVsFog} fill="oklch(0.55 0.18 250)" />
            </ScatterChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Stress vs Performance Scatter */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-base">Stress vs Academic Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart margin={{ top: 30, right: 12, left: 24, bottom: 34 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis
                dataKey="stress"
                name="Stress Level"
                tick={chartTick}
                label={{
                  value: "Stress Level",
                  position: "insideBottom",
                  offset: -4,
                  fill: "var(--chart-tick)",
                }}
              />
              <YAxis
                dataKey="performance"
                name="Academic Performance"
                width={96}
                tick={chartTick}
                label={{
                  value: "Academic Performance",
                  angle: -90,
                  position: "insideLeft",
                  offset: 10,
                  fill: "var(--chart-tick)",
                }}
              />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Scatter data={stressVsPerf} fill="oklch(0.70 0.18 310)" />
            </ScatterChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Correlation Heatmap */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-base">Correlation Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="text-[10px]">
              <thead>
                <tr>
                  <th className="px-1 py-1" />
                  {corrData.labels.map((l) => (
                    <th
                      key={l}
                      className="px-1 py-1 text-center font-medium text-muted-foreground"
                      style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}
                    >
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {corrData.matrix.map((row, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap px-2 py-1 text-right font-medium text-muted-foreground">
                      {corrData.labels[i]}
                    </td>
                    {row.map((val, j) => (
                      <td
                        key={j}
                        className="px-1 py-1 text-center"
                        style={{
                          backgroundColor:
                            val > 0
                              ? `oklch(0.55 ${Math.abs(val) * 0.18} 250 / ${Math.abs(val) * 60}%)`
                              : `oklch(0.60 ${Math.abs(val) * 0.22} 25 / ${Math.abs(val) * 60}%)`,
                          minWidth: 32,
                        }}
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="shadow-card">
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 font-heading text-2xl font-bold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}
