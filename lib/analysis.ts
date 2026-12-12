import {
  type StudentRecord,
  type AnalysisResult,
  type Insight,
  type CareerSuggestion,
} from "./data-types";

function groupAnalysis(
  data: StudentRecord[],
  key: string,
  labelFn?: (v: unknown) => string,
): AnalysisResult {
  const groups: Record<string, { fog: number[]; perf: number[] }> = {};
  for (const r of data) {
    const val = labelFn ? labelFn(r[key]) : String(r[key]);
    if (!groups[val]) groups[val] = { fog: [], perf: [] };
    groups[val].fog.push(r.brainFogScore);
    groups[val].perf.push(r.academicPerformance);
  }
  return {
    groupBy: key,
    groups: Object.entries(groups)
      .map(([label, { fog, perf }]) => ({
        label,
        avgBrainFog: +(fog.reduce((a, b) => a + b, 0) / fog.length).toFixed(2),
        avgPerformance: +(perf.reduce((a, b) => a + b, 0) / perf.length).toFixed(2),
        count: fog.length,
      }))
      .sort((a, b) => b.count - a.count),
  };
}

export function runAnalyses(data: StudentRecord[]): AnalysisResult[] {
  if (data.length === 0) return [];
  const ageBuckets = (v: unknown) => {
    const n = Number(v);
    if (n <= 18) return "≤18";
    if (n <= 20) return "19-20";
    if (n <= 22) return "21-22";
    return "23+";
  };
  return [
    groupAnalysis(data, "age", ageBuckets),
    groupAnalysis(data, "gender"),
    groupAnalysis(data, "course"),
    groupAnalysis(data, "yearOfStudy", (v) => `Year ${v}`),
    groupAnalysis(data, "brainFogLevel"),
    groupAnalysis(data, "stressLevel", (v) => `Stress ${v}`),
  ];
}

export function generateInsights(data: StudentRecord[]): Insight[] {
  if (data.length < 5) return [];
  const insights: Insight[] = [];
  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;

  // Sleep vs Brain Fog
  const lowSleep = data.filter((r) => r.sleepHours < 6);
  const goodSleep = data.filter((r) => r.sleepHours >= 7);
  if (lowSleep.length > 0 && goodSleep.length > 0) {
    const lowFog = avg(lowSleep.map((r) => r.brainFogScore));
    const goodFog = avg(goodSleep.map((r) => r.brainFogScore));
    if (lowFog > goodFog) {
      insights.push({
        icon: "😴",
        text: `Students with less than 6 hours of sleep have ${(((lowFog - goodFog) / goodFog) * 100).toFixed(0)}% higher brain fog than those sleeping 7+ hours.`,
        type: "negative",
      });
    }
  }

  // Screen time vs Brain Fog
  const highScreen = data.filter((r) => r.screenTime >= 3);
  const lowScreen = data.filter((r) => r.screenTime < 2);
  if (highScreen.length > 0 && lowScreen.length > 0) {
    const hFog = avg(highScreen.map((r) => r.brainFogScore));
    const lFog = avg(lowScreen.map((r) => r.brainFogScore));
    if (hFog > lFog) {
      insights.push({
        icon: "📱",
        text: `Students with high screen time show ${(((hFog - lFog) / lFog) * 100).toFixed(0)}% higher brain fog levels.`,
        type: "negative",
      });
    }
  }

  // Stress vs Performance
  const highStress = data.filter((r) => r.stressLevel >= 3);
  const lowStress = data.filter((r) => r.stressLevel <= 1);
  if (highStress.length > 0 && lowStress.length > 0) {
    const hPerf = avg(highStress.map((r) => r.academicPerformance));
    const lPerf = avg(lowStress.map((r) => r.academicPerformance));
    if (hPerf < lPerf) {
      insights.push({
        icon: "😰",
        text: `High stress students score ${(((lPerf - hPerf) / lPerf) * 100).toFixed(0)}% lower in academic performance compared to low stress students.`,
        type: "negative",
      });
    }
  }

  // Brain Fog vs Performance
  const highFog = data.filter((r) => r.brainFogLevel === "High");
  const lowFog = data.filter((r) => r.brainFogLevel === "Low");
  if (highFog.length > 0 && lowFog.length > 0) {
    const hPerf = avg(highFog.map((r) => r.academicPerformance));
    const lPerf = avg(lowFog.map((r) => r.academicPerformance));
    insights.push({
      icon: "🧠",
      text: `Brain fog negatively impacts academic performance by ${(((lPerf - hPerf) / lPerf) * 100).toFixed(0)}%. Students with high brain fog score significantly lower.`,
      type: "negative",
    });
  }

  // Social media insight
  const highSocial = data.filter((r) => r.socialMediaUsage >= 3);
  if (highSocial.length > 0) {
    const socialFog = avg(highSocial.map((r) => r.brainFogScore));
    const totalFog = avg(data.map((r) => r.brainFogScore));
    if (socialFog > totalFog) {
      insights.push({
        icon: "📲",
        text: `Frequent social media users experience ${(((socialFog - totalFog) / totalFog) * 100).toFixed(0)}% more brain fog than average.`,
        type: "negative",
      });
    }
  }

  // Focus level positive
  const highFocus = data.filter((r) => r.focusLevel >= 3);
  if (highFocus.length > 0) {
    const focusPerf = avg(highFocus.map((r) => r.academicPerformance));
    const totalPerf = avg(data.map((r) => r.academicPerformance));
    if (focusPerf > totalPerf) {
      insights.push({
        icon: "🎯",
        text: `Students with high focus levels perform ${(((focusPerf - totalPerf) / totalPerf) * 100).toFixed(0)}% better academically.`,
        type: "positive",
      });
    }
  }

  // Study hours
  const highStudy = data.filter((r) => r.studyHours >= 4);
  if (highStudy.length > 3) {
    const studyPerf = avg(highStudy.map((r) => r.academicPerformance));
    const totalPerf = avg(data.map((r) => r.academicPerformance));
    if (studyPerf > totalPerf) {
      insights.push({
        icon: "📚",
        text: `Students who study 4+ hours daily perform ${(((studyPerf - totalPerf) / totalPerf) * 100).toFixed(0)}% better than average.`,
        type: "positive",
      });
    }
  }

  // Conclusion
  const correlation = computeCorrelation(
    data.map((r) => r.brainFogScore),
    data.map((r) => r.academicPerformance),
  );
  insights.push({
    icon: "📊",
    text: `Overall correlation between brain fog and academic performance: ${correlation.toFixed(2)}. ${correlation < -0.3 ? "Strong negative relationship confirmed." : correlation < 0 ? "Moderate negative relationship observed." : "Weak or no negative relationship."}`,
    type: "neutral",
  });

  return insights;
}

function computeCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n < 3) return 0;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0,
    dx = 0,
    dy = 0;
  for (let i = 0; i < n; i++) {
    num += (x[i] - mx) * (y[i] - my);
    dx += (x[i] - mx) ** 2;
    dy += (y[i] - my) ** 2;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

export function getCorrelationMatrix(data: StudentRecord[]): {
  labels: string[];
  matrix: number[][];
} {
  const fields = [
    "sleepHours",
    "screenTime",
    "stressLevel",
    "studyHours",
    "focusLevel",
    "concentrationDifficulty",
    "memoryIssues",
    "mentalFatigue",
    "academicPerformance",
    "brainFogScore",
  ];
  const labels = [
    "Sleep",
    "Screen",
    "Stress",
    "Study",
    "Focus",
    "Concentration",
    "Memory",
    "Fatigue",
    "Performance",
    "Brain Fog",
  ];
  const matrix = fields.map((f1) =>
    fields.map(
      (f2) =>
        +computeCorrelation(
          data.map((r) => Number(r[f1]) || 0),
          data.map((r) => Number(r[f2]) || 0),
        ).toFixed(2),
    ),
  );
  return { labels, matrix };
}

export function getCareerSuggestions(record: Partial<StudentRecord>): CareerSuggestion[] {
  const focus = record.focusLevel ?? 2;
  const stress = record.stressLevel ?? 2;
  const fog = record.brainFogScore ?? 1;
  const creativity = 4 - fog;
  const analytical = focus;

  const careers: CareerSuggestion[] = [];

  if (focus >= 3 && stress <= 2) {
    careers.push({
      career: "Software Engineer",
      category: "Technical",
      match: 90,
      reason: "High focus and low stress suit technical problem-solving roles.",
    });
    careers.push({
      career: "Data Scientist",
      category: "Analytical",
      match: 88,
      reason: "Strong analytical thinking with good concentration.",
    });
  }
  if (focus >= 2 && creativity >= 2) {
    careers.push({
      career: "UX Designer",
      category: "Creative",
      match: 82,
      reason: "Good balance of creativity and attention to detail.",
    });
  }
  if (stress <= 1 && focus >= 2) {
    careers.push({
      career: "Research Scientist",
      category: "Analytical",
      match: 85,
      reason: "Low stress tolerance ideal for deep research work.",
    });
  }
  if (analytical >= 2) {
    careers.push({
      career: "Business Analyst",
      category: "Analytical",
      match: 78,
      reason: "Analytical mindset suitable for business strategy.",
    });
  }
  if (creativity >= 3) {
    careers.push({
      career: "Content Creator",
      category: "Creative",
      match: 75,
      reason: "High creative potential with good cognitive flexibility.",
    });
    careers.push({
      career: "Graphic Designer",
      category: "Creative",
      match: 72,
      reason: "Creative thinking suits visual design roles.",
    });
  }
  if (stress >= 3) {
    careers.push({
      career: "Project Manager",
      category: "Management",
      match: 70,
      reason: "Experience with high-stress environments useful for coordination roles.",
    });
  }
  if (focus >= 2) {
    careers.push({
      career: "Teacher / Professor",
      category: "Education",
      match: 76,
      reason: "Good focus and understanding suit education roles.",
    });
  }
  careers.push({
    career: "Freelance Consultant",
    category: "Flexible",
    match: 65,
    reason: "Flexible work environment helps manage cognitive load.",
  });

  return careers.sort((a, b) => b.match - a.match).slice(0, 6);
}
