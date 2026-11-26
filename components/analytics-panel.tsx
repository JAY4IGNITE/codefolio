'use client';

import { useMemo } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Compass,
  Gauge,
  Layers,
  RefreshCw,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { Entry, Problem, Profile } from '../lib/models';
import type { AnalyticsSummary } from '../lib/services/analytics';
import { dayKey, shiftDay } from '../lib/progress.mjs';

interface AnalyticsProps {
  problems: Entry<Problem>[];
  profiles: Entry<Profile>[];
  weeklyGoal: number;
  serverSummary: AnalyticsSummary | null;
  loadingSummary: boolean;
  onRefreshSummary: () => void;
  onOpenProblems?: (filter?: { difficulty?: string }) => void;
  onOpenView?: (view: string) => void;
}

const DIFFICULTY_META = [
  { key: 'easy', label: 'Easy', color: 'var(--ws-success)' },
  { key: 'medium', label: 'Medium', color: 'var(--ws-warning)' },
  { key: 'hard', label: 'Hard', color: 'var(--ws-danger)' },
  { key: 'unrated', label: 'Unrated', color: 'var(--ws-ink-muted)' },
] as const;

const PLATFORM_COLORS: Record<string, string> = {
  LeetCode: 'var(--ws-accent)',
  Codeforces: 'var(--ws-platform-cf)',
  CodeChef: 'var(--ws-platform-cc)',
  HackerRank: 'var(--ws-success)',
};

function computeLocalAnalytics(
  problems: Entry<Problem>[],
  profiles: Entry<Profile>[],
  weeklyGoal: number
) {
  const today = dayKey();
  const day7Ago = shiftDay(today, -6);
  const day30Ago = shiftDay(today, -29);

  const diffCounts = { easy: 0, medium: 0, hard: 0, unrated: 0, total: problems.length };
  const topicCounts: Record<string, number> = {};
  const completedDates: string[] = [];
  const dailyMap: Record<string, number> = {};

  for (const entry of problems) {
    const p = entry.data;
    if (p.difficulty === 'Easy') diffCounts.easy++;
    else if (p.difficulty === 'Medium') diffCounts.medium++;
    else if (p.difficulty === 'Hard') diffCounts.hard++;
    else diffCounts.unrated++;

    if (p.topic) {
      for (const part of p.topic.split(/[·,/|]/).map((s) => s.trim()).filter(Boolean)) {
        topicCounts[part] = (topicCounts[part] || 0) + 1;
      }
    }

    if (p.completed && p.completed <= today) {
      completedDates.push(p.completed);
      dailyMap[p.completed] = (dailyMap[p.completed] || 0) + 1;
    }
  }

  const totalCompleted = completedDates.length;
  const completionRate =
    problems.length > 0 ? Math.round((totalCompleted / problems.length) * 1000) / 10 : 0;

  const last7Days = completedDates.filter((d) => d >= day7Ago && d <= today).length;
  const last30Days = completedDates.filter((d) => d >= day30Ago && d <= today).length;
  const weeklyAverage = Math.round((last30Days / 4.28) * 10) / 10;

  const totalSolvedAcrossPlatforms = profiles.reduce(
    (sum, prof) => sum + (typeof prof.data.solved === 'number' ? prof.data.solved : 0),
    0
  );

  const platformDistribution = profiles.map((prof) => {
    const solved = typeof prof.data.solved === 'number' ? prof.data.solved : 0;
    const percentage =
      totalSolvedAcrossPlatforms > 0
        ? Math.round((solved / totalSolvedAcrossPlatforms) * 1000) / 10
        : 0;
    return {
      platform: prof.data.platform,
      username: prof.data.username,
      solved,
      rating: prof.data.rating ?? null,
      percentage,
    };
  });

  const topTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([topic, count]) => ({ topic, count }));

  const last14Days = Array.from({ length: 14 }, (_, idx) => {
    const date = shiftDay(today, idx - 13);
    return {
      date,
      label: new Date(date + 'T12:00:00Z').toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      }),
      count: dailyMap[date] || 0,
    };
  });

  const goalPct =
    weeklyGoal > 0 ? Math.min(100, Math.round((last7Days / weeklyGoal) * 1000) / 10) : 100;

  return {
    totalSolvedAcrossPlatforms,
    totalLogged: problems.length,
    totalCompleted,
    completionRate,
    diffCounts,
    platformDistribution,
    last7Days,
    last30Days,
    weeklyAverage,
    topTopics,
    last14Days,
    goalPct,
  };
}

export function AnalyticsSnapshot({
  problems,
  profiles,
  weeklyGoal,
  onOpenView,
  onOpenProblems,
}: Pick<AnalyticsProps, 'problems' | 'profiles' | 'weeklyGoal' | 'onOpenView' | 'onOpenProblems'>) {
  const stats = useMemo(
    () => computeLocalAnalytics(problems, profiles, weeklyGoal),
    [problems, profiles, weeklyGoal]
  );

  const maxTopic = stats.topTopics[0]?.count || 1;
  const maxDay = Math.max(1, ...stats.last14Days.map((d) => d.count));

  return (
    <section className="analytics-snapshot-grid" aria-label="Workspace insights">
      {/* Difficulty & Velocity Panel */}
      <article className="panel insight-card">
        <div className="section-head">
          <div>
            <h2>Difficulty &amp; velocity</h2>
            <p>Distribution across {stats.totalLogged} logged problems</p>
          </div>
          {onOpenView && (
            <button type="button" className="text-button" onClick={() => onOpenView('Analytics')}>
              Full analytics
            </button>
          )}
        </div>

        <div className="segmented-bar" role="img" aria-label="Difficulty distribution bar">
          {DIFFICULTY_META.map((d) => {
            const count = stats.diffCounts[d.key];
            const pct = stats.totalLogged > 0 ? (count / stats.totalLogged) * 100 : 0;
            if (pct <= 0) return null;
            return (
              <span
                key={d.key}
                style={{ width: `${pct}%`, background: d.color }}
                title={`${d.label}: ${count}`}
              />
            );
          })}
          {stats.totalLogged === 0 && <span className="segmented-empty" />}
        </div>

        <div className="difficulty-pills-grid">
          {DIFFICULTY_META.map((d) => {
            const count = stats.diffCounts[d.key];
            const pct =
              stats.totalLogged > 0 ? Math.round((count / stats.totalLogged) * 100) : 0;
            return (
              <button
                key={d.key}
                type="button"
                className="diff-stat-chip"
                onClick={() => onOpenProblems?.({ difficulty: d.label })}
                title={`Filter ${d.label} problems`}
              >
                <span className="diff-dot" style={{ background: d.color }} />
                <span className="diff-name">{d.label}</span>
                <strong className="tabular">{count}</strong>
                <span className="diff-pct tabular">{pct}%</span>
              </button>
            );
          })}
        </div>

        <div className="velocity-strip">
          <div>
            <span>7-day pace</span>
            <strong className="tabular">{stats.last7Days} solved</strong>
          </div>
          <div>
            <span>30-day pace</span>
            <strong className="tabular">{stats.last30Days} solved</strong>
          </div>
          <div>
            <span>Completion</span>
            <strong className="tabular">{stats.completionRate}%</strong>
          </div>
        </div>
      </article>

      {/* 14-Day Momentum & Top Topics */}
      <article className="panel insight-card">
        <div className="section-head">
          <div>
            <h2>14-day momentum</h2>
            <p>Daily completed cadence &amp; top topics</p>
          </div>
          <span className="tag tabular">{stats.weeklyAverage}/wk avg</span>
        </div>

        <div className="mini-sparkbars" role="img" aria-label="14-day completed problems chart">
          {stats.last14Days.map((d) => {
            const heightPct = d.count > 0 ? Math.max(16, Math.round((d.count / maxDay) * 100)) : 8;
            return (
              <div className="sparkbar-col" key={d.date} title={`${d.label}: ${d.count} solved`}>
                <div className="sparkbar-track">
                  <div
                    className={`sparkbar-fill ${d.count > 0 ? 'has-value' : ''}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="sparkbar-day">{d.date.slice(8)}</span>
              </div>
            );
          })}
        </div>

        {stats.topTopics.length > 0 ? (
          <div className="topic-chip-bars">
            {stats.topTopics.slice(0, 4).map((item) => (
              <div className="topic-bar-row" key={item.topic}>
                <span className="topic-bar-name">{item.topic}</span>
                <div className="topic-bar-track">
                  <div
                    className="topic-bar-fill"
                    style={{ width: `${Math.max(12, Math.round((item.count / maxTopic) * 100))}%` }}
                  />
                </div>
                <strong className="tabular">{item.count}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="insight-empty-hint">
            Add topic tags when logging problems to surface your strongest and weakest areas.
          </p>
        )}
      </article>
    </section>
  );
}

export default function AnalyticsView({
  problems,
  profiles,
  weeklyGoal,
  serverSummary,
  loadingSummary,
  onRefreshSummary,
  onOpenProblems,
}: AnalyticsProps) {
  const local = useMemo(
    () => computeLocalAnalytics(problems, profiles, weeklyGoal),
    [problems, profiles, weeklyGoal]
  );

  const totalSolvedAcrossPlatforms =
    serverSummary?.totalSolvedAcrossPlatforms ?? local.totalSolvedAcrossPlatforms;
  const completionRate = serverSummary?.completionRate ?? local.completionRate;
  const last7Days = serverSummary?.velocity.last7Days ?? local.last7Days;
  const last30Days = serverSummary?.velocity.last30Days ?? local.last30Days;
  const weeklyAverage = serverSummary?.velocity.weeklyAverage ?? local.weeklyAverage;
  const platformDistribution = serverSummary?.platformDistribution ?? local.platformDistribution;
  const topTopics = serverSummary?.topTopics ?? local.topTopics;
  const maxTopic = topTopics[0]?.count || 1;
  const maxDay = Math.max(1, ...local.last14Days.map((d) => d.count));

  return (
    <div className="analytics-view">
      <div className="analytics-toolbar">
        <div className="analytics-sync-note">
          <Gauge size={15} />
          <span>
            {serverSummary
              ? `Server snapshot generated ${new Date(serverSummary.generatedAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'Asia/Kolkata',
                })}`
              : 'Live client computation from workspace records'}
          </span>
        </div>
        <button
          type="button"
          className="secondary btn--sm"
          disabled={loadingSummary}
          onClick={onRefreshSummary}
        >
          <RefreshCw size={14} className={loadingSummary ? 'spinning' : ''} />
          {loadingSummary ? 'Refreshing…' : 'Refresh telemetry'}
        </button>
      </div>

      <div className="metrics">
        <article className="metric">
          <div className="metric-label">
            Total solved
            <Layers />
          </div>
          <strong className="metric-value tabular">{totalSolvedAcrossPlatforms.toLocaleString()}</strong>
          <p>Combined across synced coding profiles</p>
        </article>
        <article className="metric">
          <div className="metric-label">
            Completion rate
            <CheckCircle2 />
          </div>
          <strong className="metric-value tabular">{completionRate}%</strong>
          <p>
            {local.totalCompleted} of {local.totalLogged} logged problems finished
          </p>
        </article>
        <article className="metric">
          <div className="metric-label">
            7-day velocity
            <Zap />
          </div>
          <strong className="metric-value tabular">{last7Days}</strong>
          <p>{local.goalPct}% of your {weeklyGoal}/week target</p>
        </article>
        <article className="metric">
          <div className="metric-label">
            30-day average
            <TrendingUp />
          </div>
          <strong className="metric-value tabular">{weeklyAverage}</strong>
          <p>{last30Days} completed in the last 30 days</p>
        </article>
      </div>

      <div className="analytics-bento-grid">
        {/* Platform Share */}
        <article className="panel analytics-card">
          <div className="section-head">
            <div>
              <h2>Platform distribution</h2>
              <p>Solve share across connected competitive judges</p>
            </div>
            <Compass size={18} className="accent-icon" />
          </div>

          <div className="platform-share-list">
            {platformDistribution.map((item) => {
              const color = PLATFORM_COLORS[item.platform] || '#38bdf8';
              return (
                <div className="platform-share-row" key={item.platform}>
                  <div className="share-row-head">
                    <span className="share-platform-name">
                      <i className="share-pip" style={{ background: color }} />
                      {item.platform}
                      <small>@{item.username}</small>
                    </span>
                    <span className="share-nums tabular">
                      <strong>{item.solved.toLocaleString()}</strong>
                      <small>{item.percentage}%</small>
                    </span>
                  </div>
                  <div className="share-bar-track">
                    <div
                      className="share-bar-fill"
                      style={{
                        width: `${Math.max(item.solved > 0 ? 4 : 0, item.percentage)}%`,
                        background: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Difficulty Breakdown */}
        <article className="panel analytics-card">
          <div className="section-head">
            <div>
              <h2>Difficulty mix</h2>
              <p>Click any tier to inspect matching problems</p>
            </div>
            <BarChart3 size={18} className="accent-icon" />
          </div>

          <div className="segmented-bar lg" role="img" aria-label="Difficulty breakdown">
            {DIFFICULTY_META.map((d) => {
              const count = local.diffCounts[d.key];
              const pct = local.totalLogged > 0 ? (count / local.totalLogged) * 100 : 0;
              if (pct <= 0) return null;
              return <span key={d.key} style={{ width: `${pct}%`, background: d.color }} />;
            })}
            {local.totalLogged === 0 && <span className="segmented-empty" />}
          </div>

          <div className="difficulty-detail-list">
            {DIFFICULTY_META.map((d) => {
              const count = local.diffCounts[d.key];
              const pct =
                local.totalLogged > 0 ? Math.round((count / local.totalLogged) * 1000) / 10 : 0;
              return (
                <button
                  key={d.key}
                  type="button"
                  className="difficulty-detail-row"
                  onClick={() => onOpenProblems?.({ difficulty: d.label })}
                >
                  <span className="diff-label-group">
                    <span className="diff-dot" style={{ background: d.color }} />
                    <span>{d.label}</span>
                  </span>
                  <span className="diff-bar-wrap">
                    <span
                      className="diff-bar-inner"
                      style={{ width: `${pct}%`, background: d.color }}
                    />
                  </span>
                  <span className="diff-metrics tabular">
                    <strong>{count}</strong>
                    <small>{pct}%</small>
                  </span>
                </button>
              );
            })}
          </div>
        </article>

        {/* 14-day Daily Cadence */}
        <article className="panel analytics-card">
          <div className="section-head">
            <div>
              <h2>Daily solve cadence</h2>
              <p>Last 14 calendar days (Asia/Kolkata)</p>
            </div>
            <span className="tag tabular">{last7Days} this week</span>
          </div>
          <div className="cadence-chart" role="img" aria-label="14-day solve cadence">
            {local.last14Days.map((d) => {
              const heightPct = d.count > 0 ? Math.max(14, Math.round((d.count / maxDay) * 100)) : 6;
              return (
                <div className="cadence-col" key={d.date} title={`${d.label}: ${d.count} problems`}>
                  <span className="cadence-count tabular">{d.count > 0 ? d.count : ''}</span>
                  <div className="cadence-track">
                    <div
                      className={`cadence-bar ${d.count > 0 ? 'active' : ''}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="cadence-date tabular">{d.date.slice(8)}</span>
                </div>
              );
            })}
          </div>
        </article>

        {/* Top Practiced Topics */}
        <article className="panel analytics-card">
          <div className="section-head">
            <div>
              <h2>Top practiced topics</h2>
              <p>Most frequent algorithmic tags in your problem log</p>
            </div>
            <span className="tag tabular">{topTopics.length} tags</span>
          </div>
          {topTopics.length > 0 ? (
            <div className="topic-chip-bars">
              {topTopics.map((item) => (
                <div className="topic-bar-row" key={item.topic}>
                  <span className="topic-bar-name">{item.topic}</span>
                  <div className="topic-bar-track">
                    <div
                      className="topic-bar-fill"
                      style={{
                        width: `${Math.max(10, Math.round((item.count / maxTopic) * 100))}%`,
                      }}
                    />
                  </div>
                  <strong className="tabular">{item.count}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="compact-empty">
              <Layers size={24} />
              <div>
                <strong>No topic tags logged yet.</strong>
                <p>Tag problems with patterns like DP, Two Pointers, or Graphs to track mastery.</p>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
