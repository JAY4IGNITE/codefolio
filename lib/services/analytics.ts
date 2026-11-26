import { type Problem, type Profile } from '../models.ts';
import { summarizeActivity, dayKey, shiftDay } from '../progress.mjs';

export interface PlatformMetric {
  platform: string;
  username: string;
  solved: number;
  rating: number | null;
  percentage: number;
  syncedAt?: string;
  isDegraded?: boolean;
}

export interface DifficultyDistribution {
  easy: number;
  medium: number;
  hard: number;
  unrated: number;
  total: number;
}

export interface AnalyticsSummary {
  totalSolvedAcrossPlatforms: number;
  totalLoggedProblems: number;
  totalCompletedProblems: number;
  completionRate: number;
  platformDistribution: PlatformMetric[];
  difficultyDistribution: DifficultyDistribution;
  velocity: {
    last7Days: number;
    last30Days: number;
    weeklyAverage: number;
  };
  streaks: {
    current: number;
    best: number;
    activeDays: number;
    solvedToday: number;
  };
  topTopics: Array<{ topic: string; count: number }>;
  weeklyGoalConsistency: {
    weeklyGoal: number;
    currentWeekCompleted: number;
    goalMetPercentage: number;
  };
  generatedAt: string;
}

export function computeAnalytics(
  rawRecords: Array<{ id: string; kind: string; data: any }>
): AnalyticsSummary {
  const now = new Date().toISOString();
  const today = dayKey();

  // Separate records by kind
  const profiles: Profile[] = [];
  const problems: Problem[] = [];
  let weeklyGoal = 10;

  for (const r of rawRecords) {
    if (r.kind === 'profile') {
      profiles.push(typeof r.data === 'string' ? JSON.parse(r.data) : r.data);
    } else if (r.kind === 'problem') {
      problems.push(typeof r.data === 'string' ? JSON.parse(r.data) : r.data);
    } else if (r.kind === 'settings') {
      const parsed = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
      if (parsed?.weeklyGoal) weeklyGoal = parsed.weeklyGoal;
    }
  }

  // 1. Platform distribution
  const totalSolvedAcrossPlatforms = profiles.reduce(
    (acc, p) => acc + (typeof p.solved === 'number' ? p.solved : 0),
    0
  );

  const platformDistribution: PlatformMetric[] = profiles.map((p) => {
    const solved = typeof p.solved === 'number' ? p.solved : 0;
    const percentage = totalSolvedAcrossPlatforms > 0
      ? Math.round((solved / totalSolvedAcrossPlatforms) * 1000) / 10
      : 0;

    return {
      platform: p.platform,
      username: p.username,
      solved,
      rating: p.rating ?? null,
      percentage,
      syncedAt: p.syncedAt,
    };
  });

  // 2. Difficulty distribution & Logged Problems
  const diffCounts: DifficultyDistribution = {
    easy: 0,
    medium: 0,
    hard: 0,
    unrated: 0,
    total: problems.length,
  };

  const completedDates: string[] = [];
  const topicCounts: Record<string, number> = {};

  for (const prob of problems) {
    const d = prob.difficulty;
    if (d === 'Easy') diffCounts.easy++;
    else if (d === 'Medium') diffCounts.medium++;
    else if (d === 'Hard') diffCounts.hard++;
    else diffCounts.unrated++;

    if (prob.topic) {
      // Split compound topics like "Two Pointers · Arrays"
      const parts = prob.topic.split(/[·,/|]/).map((t) => t.trim()).filter(Boolean);
      for (const t of parts) {
        topicCounts[t] = (topicCounts[t] || 0) + 1;
      }
    }

    if (prob.completed && prob.completed <= today) {
      completedDates.push(prob.completed);
    }
  }

  const totalLoggedProblems = problems.length;
  const totalCompletedProblems = completedDates.length;
  const completionRate = totalLoggedProblems > 0
    ? Math.round((totalCompletedProblems / totalLoggedProblems) * 1000) / 10
    : 0;

  // 3. Velocity metrics
  const day7Ago = shiftDay(today, -7);
  const day30Ago = shiftDay(today, -30);

  const last7Days = completedDates.filter((d) => d >= day7Ago && d <= today).length;
  const last30Days = completedDates.filter((d) => d >= day30Ago && d <= today).length;
  const weeklyAverage = Math.round((last30Days / 4.28) * 10) / 10;

  // 4. Streaks
  const activitySummary = summarizeActivity(completedDates, today);

  // 5. Top Topics
  const topTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([topic, count]) => ({ topic, count }));

  // 6. Weekly Goal Consistency
  const goalMetPercentage = weeklyGoal > 0
    ? Math.min(100, Math.round((last7Days / weeklyGoal) * 1000) / 10)
    : 100;

  return {
    totalSolvedAcrossPlatforms,
    totalLoggedProblems,
    totalCompletedProblems,
    completionRate,
    platformDistribution,
    difficultyDistribution: diffCounts,
    velocity: {
      last7Days,
      last30Days,
      weeklyAverage,
    },
    streaks: {
      current: activitySummary.current,
      best: activitySummary.best,
      activeDays: activitySummary.activeDays,
      solvedToday: activitySummary.today,
    },
    topTopics,
    weeklyGoalConsistency: {
      weeklyGoal,
      currentWeekCompleted: last7Days,
      goalMetPercentage,
    },
    generatedAt: now,
  };
}
