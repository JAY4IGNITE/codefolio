'use client';

import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';

export type TimerPreset = {
  id: 'focus' | 'sprint' | 'break';
  label: string;
  minutes: number;
};

export const TIMER_PRESETS: TimerPreset[] = [
  { id: 'focus', label: '25m Deep', minutes: 25 },
  { id: 'sprint', label: '15m Sprint', minutes: 15 },
  { id: 'break', label: '5m Break', minutes: 5 },
];

export function useFocusTimer(onComplete?: (preset: TimerPreset) => void) {
  const [presetId, setPresetId] = useState<TimerPreset['id']>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

  const preset = TIMER_PRESETS.find((p) => p.id === presetId) || TIMER_PRESETS[0];
  const totalSeconds = preset.minutes * 60;
  const progress = Math.max(0, Math.min(100, ((totalSeconds - secondsLeft) / totalSeconds) * 100));

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setSessionsCompleted((s) => s + 1);
          onComplete?.(preset);
          return preset.minutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, preset, onComplete]);

  function selectPreset(nextId: TimerPreset['id']) {
    const next = TIMER_PRESETS.find((p) => p.id === nextId) || TIMER_PRESETS[0];
    setPresetId(next.id);
    setRunning(false);
    setSecondsLeft(next.minutes * 60);
  }

  function toggle() {
    setRunning((r) => !r);
  }

  function reset() {
    setRunning(false);
    setSecondsLeft(preset.minutes * 60);
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return {
    preset,
    presetId,
    secondsLeft,
    formatted: `${mins}:${secs}`,
    running,
    progress,
    sessionsCompleted,
    selectPreset,
    toggle,
    reset,
  };
}

export function FocusTimerCard({
  timer,
}: {
  timer: ReturnType<typeof useFocusTimer>;
}) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timer.progress / 100) * circumference;

  return (
    <section className="panel focus-card" aria-label="Coding focus timer">
      <div className="focus-card-head">
        <div>
          <span className="focus-title">
            <Timer size={15} /> Practice timer
          </span>
          <small className="tabular">
            {timer.sessionsCompleted} session{timer.sessionsCompleted === 1 ? '' : 's'} today
          </small>
        </div>
        <div className="focus-presets" role="group" aria-label="Timer duration presets">
          {TIMER_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={timer.presetId === p.id ? 'selected' : ''}
              onClick={() => timer.selectPreset(p.id)}
            >
              {p.minutes}m
            </button>
          ))}
        </div>
      </div>

      <div className="focus-body">
        <div className="focus-ring-wrap" aria-hidden="true">
          <svg width="68" height="68" viewBox="0 0 68 68">
            <circle
              cx="34"
              cy="34"
              r={radius}
              fill="none"
              stroke="var(--ws-border-strong)"
              strokeWidth="4.5"
            />
            <circle
              cx="34"
              cy="34"
              r={radius}
              fill="none"
              stroke="var(--ws-accent)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 34 34)"
              style={{ transition: 'stroke-dashoffset 0.35s ease' }}
            />
          </svg>
          <span className="focus-ring-dot">{timer.preset.minutes}m</span>
        </div>

        <div className="focus-clock-col">
          <strong className="focus-clock tabular" aria-live="off">
            {timer.formatted}
          </strong>
          <span className="focus-mode-label">{timer.preset.label}</span>
        </div>

        <div className="focus-controls">
          <button
            type="button"
            className="primary btn--sm"
            onClick={timer.toggle}
            aria-label={timer.running ? 'Pause timer' : 'Start timer'}
          >
            {timer.running ? <Pause size={14} /> : <Play size={14} />}
            {timer.running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={timer.reset}
            aria-label="Reset timer"
            title="Reset timer"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function FocusTimerPill({
  timer,
  onClick,
}: {
  timer: ReturnType<typeof useFocusTimer>;
  onClick?: () => void;
}) {
  return (
    <div className={`topbar-timer-pill ${timer.running ? 'is-running' : ''}`}>
      <button
        type="button"
        className="timer-pill-toggle"
        onClick={timer.toggle}
        aria-label={timer.running ? 'Pause focus timer' : 'Start focus timer'}
        title={timer.running ? 'Pause focus session' : 'Start 25m focus session'}
      >
        {timer.running ? <Pause size={13} /> : <Play size={13} />}
      </button>
      <button
        type="button"
        className="timer-pill-readout tabular"
        onClick={onClick || timer.toggle}
        title="Click to toggle or open Overview timer"
      >
        <span className="timer-dot" />
        {timer.formatted}
      </button>
    </div>
  );
}
