'use client';
import { useState } from 'react';
import { Flame, Target, CalendarDays, Check, Plus } from 'lucide-react';
import { dayKey, shiftDay, summarizeActivity } from '../lib/progress.mjs';
import type { Entry, Problem } from '../lib/models';

export function useProgress(problems: Entry<Problem>[], goal: number) {
  const today = dayKey(), activity = summarizeActivity(problems.map(p => p.data.completed), today);
  const weekday = new Date(today + 'T12:00:00Z').getUTCDay();
  const monday = shiftDay(today, -((weekday + 6) % 7));
  const weekDone = problems.filter(p => p.data.completed && p.data.completed >= monday && p.data.completed <= today).length;
  return { today, activity, weekDone, percent: Math.min(100, Math.round(weekDone / goal * 100)) };
}

export function Activity({ problems, full = false }: { problems: Entry<Problem>[]; full?: boolean }) {
  const [weeks, setWeeks] = useState(full ? 52 : 52);
  const [tooltip, setTooltip] = useState<{ day: string; count: number; x: number; y: number } | null>(null);
  const [hoveredDay, setHoveredDay] = useState<{ day: string; count: number } | null>(null);

  const today = dayKey();
  const activity = summarizeActivity(problems.map(p => p.data.completed), today);

  // Dynamic cell sizing based on timeframe
  const cellSize = weeks === 52 ? 14 : 17;
  const cellGap = weeks === 52 ? 4 : 5.5;
  const weekdayPad = weeks === 52 ? 24 : 26;

  // Calculate calendar grid aligned to Monday
  const weekday = new Date(today + 'T12:00:00Z').getUTCDay(); // 0 = Sun, 1 = Mon ...
  const daysFromMon = (weekday + 6) % 7; // 0 for Mon, 6 for Sun
  const currentMonday = shiftDay(today, -daysFromMon);
  const startMonday = shiftDay(currentMonday, -(weeks - 1) * 7);

  // Generate all 7*weeks days in column-major order:
  // For each column (w), d=0..6 corresponds to Mon..Sun
  const days: string[] = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      days.push(shiftDay(startMonday, w * 7 + d));
    }
  }

  // Month markers positioned above week columns
  const monthMarkers: { col: number; label: string }[] = [];
  let prevMonth = '';
  for (let w = 0; w < weeks; w++) {
    const mDay = shiftDay(startMonday, w * 7);
    const m = new Date(mDay + 'T12:00:00Z').toLocaleDateString('en', { month: 'short' });
    if (m !== prevMonth) {
      monthMarkers.push({ col: w, label: m });
      prevMonth = m;
    }
  }

  const totalInWindow = days.reduce((sum, d) => sum + (d <= today ? (activity.counts[d] || 0) : 0), 0);

  function handleCellEnter(d: string, count: number, e: React.MouseEvent<HTMLDivElement>) {
    const cellRect = e.currentTarget.getBoundingClientRect();
    const panel = e.currentTarget.closest('.activity-panel');
    if (!panel) return;
    const panelRect = panel.getBoundingClientRect();

    setTooltip({
      day: d,
      count,
      x: cellRect.left - panelRect.left + cellRect.width / 2,
      y: cellRect.top - panelRect.top,
    });
    setHoveredDay({ day: d, count });
  }

  function handleCellLeave() {
    setTooltip(null);
    setHoveredDay(null);
  }

  return (
    <section className="panel activity-panel">
      <div className="section-head">
        <div>
          <h2>Practice activity</h2>
          <p>Your completed problem log · Asia/Kolkata</p>
        </div>
        <div className="activity-header-meta">
          <div className="timeframe-capsule" role="group" aria-label="Heatmap timeframe">
            <button
              type="button"
              className={weeks === 26 ? 'selected' : ''}
              onClick={() => setWeeks(26)}
              aria-pressed={weeks === 26}
            >
              6 Months
            </button>
            <button
              type="button"
              className={weeks === 52 ? 'selected' : ''}
              onClick={() => setWeeks(52)}
              aria-pressed={weeks === 52}
            >
              1 Year
            </button>
          </div>
        </div>
      </div>

      <div className="activity-stat-row">
        <span className="activity-stat-pill">
          <span className="stat-indicator" />
          <strong>{activity.activeDays}</strong> active practice days
        </span>
        <span className="activity-stat-pill">
          <strong>{totalInWindow}</strong> completed in period
        </span>
        <span className="activity-stat-pill">
          <Flame size={13} className="accent-flame" />
          <strong>{activity.current}</strong> day streak
        </span>
      </div>

      <div className="heat-scroll">
        <div className="heat-tray">
          <div className="heatmap-wrapper">
            <div
              className="weekdays"
              aria-hidden="true"
              style={{
                gridTemplateRows: `repeat(7, ${cellSize}px)`,
                gap: `${cellGap}px`,
                paddingTop: `${weekdayPad}px`,
              }}
            >
              <span style={{ height: `${cellSize}px`, lineHeight: `${cellSize}px` }}>Mon</span>
              <span className="spacer" style={{ height: `${cellSize}px` }} />
              <span style={{ height: `${cellSize}px`, lineHeight: `${cellSize}px` }}>Wed</span>
              <span className="spacer" style={{ height: `${cellSize}px` }} />
              <span style={{ height: `${cellSize}px`, lineHeight: `${cellSize}px` }}>Fri</span>
              <span className="spacer" style={{ height: `${cellSize}px` }} />
              <span className="spacer" style={{ height: `${cellSize}px` }} />
            </div>

            <div className="heat-content">
              <div
                className="months"
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${weeks}, ${cellSize}px)`,
                  gap: `${cellGap}px`,
                }}
              >
                {monthMarkers.map((m, i) => (
                  <span key={i} style={{ gridColumnStart: m.col + 1 }}>
                    {m.label}
                  </span>
                ))}
              </div>

              <div
                className="heatmap"
                style={{
                  gridTemplateRows: `repeat(7, ${cellSize}px)`,
                  gridTemplateColumns: `repeat(${weeks}, ${cellSize}px)`,
                  gap: `${cellGap}px`,
                }}
              >
                {days.map(d => {
                  const isFuture = d > today;
                  const isToday = d === today;
                  const count = isFuture ? 0 : (activity.counts[d] || 0);
                  const level = isFuture ? 'future' : Math.min(count, 4);

                  return (
                    <div
                      key={d}
                      tabIndex={isFuture ? -1 : 0}
                      className={`heat level-${level} ${isToday ? 'today' : ''}`}
                      style={{
                        width: `${cellSize}px`,
                        height: `${cellSize}px`,
                        borderRadius: `${weeks === 52 ? 3.5 : 4.5}px`,
                      }}
                      onMouseEnter={e => !isFuture && handleCellEnter(d, count, e)}
                      onMouseLeave={handleCellLeave}
                      onFocus={e => !isFuture && handleCellEnter(d, count, e as any)}
                      onBlur={handleCellLeave}
                      aria-label={`${d}: ${count} problems completed`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {tooltip && (
        <div
          className="heat-popover"
          style={{
            position: 'absolute',
            left: `${tooltip.x}px`,
            top: `${tooltip.y - 10}px`,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'none',
            zIndex: 100,
          }}
        >
          <div className="popover-title">
            <span className={`popover-dot level-${Math.min(tooltip.count, 4)}`} />
            <strong>
              {tooltip.count > 0 ? `${tooltip.count} problem${tooltip.count === 1 ? '' : 's'} completed` : 'No problems logged'}
            </strong>
          </div>
          <span className="popover-date">
            {new Date(tooltip.day + 'T12:00:00Z').toLocaleDateString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        </div>
      )}

      <div className="heat-foot">
        <div className="heat-live-status">
          {hoveredDay ? (
            <span>
              <strong>{hoveredDay.count}</strong> completed on{' '}
              {new Date(hoveredDay.day + 'T12:00:00Z').toLocaleDateString('en-IN', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </span>
          ) : (
            <span>
              <strong>{activity.activeDays}</strong> active practice days in log
            </span>
          )}
        </div>
        <div className="legend">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map(n => (
            <i className={`heat level-${n}`} key={n} aria-hidden="true" />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}

export function TodayPanel({ problems, goal, onLog, onGoal }: { problems: Entry<Problem>[]; goal: number; onLog: () => void; onGoal: () => void }) {
  const { today, activity, weekDone, percent } = useProgress(problems, goal);
  return (
    <section className="panel today-panel">
      <div className="section-head">
        <div>
          <h2>Daily streak</h2>
          <p>{activity.today ? 'Completed today' : 'Pending today'}</p>
        </div>
        <span className="today-flame-badge" aria-hidden="true">
          <Flame size={16} />
        </span>
      </div>
      <div className="streak-number tabular">
        {activity.current}
        <span>day{activity.current === 1 ? '' : 's'}</span>
      </div>
      <div className={`daily-status ${activity.today ? 'is-done' : ''}`}>
        {activity.today ? <Check size={15} /> : <CalendarDays size={15} />}
        {activity.today ? `Logged on ${activity.today}` : 'Log 1 solved problem to extend'}
      </div>
      <button className="secondary wide" onClick={onLog}>
        <Plus size={15} /> {activity.today ? 'Log another problem' : 'Log daily problem'}
      </button>
      <div className="weekly">
        <div>
          <span>
            <Target size={15} /> Weekly goal
          </span>
          <button className="text-button" onClick={onGoal}>
            Edit
          </button>
        </div>
        <div className="goal-numbers">
          <strong>
            {weekDone}
            <span> / {goal} solved</span>
          </strong>
          <span>{percent}%</span>
        </div>
        <div className="progress-track">
          <div style={{ width: `${percent}%` }} />
        </div>
        <small>Resets Monday · {today.slice(0, 4)}</small>
      </div>
    </section>
  );
}
