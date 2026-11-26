'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  CircleCheck,
  Code2,
  Download,
  ExternalLink,
  FileText,
  Flame,
  FolderOpen,
  LayoutDashboard,
  Library,
  ListChecks,
  LockKeyhole,
  Menu,
  PanelsTopLeft,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  defaults,
  platforms,
  profileLink,
  type CodingTemplate,
  type DocumentData,
  type Entry,
  type Note,
  type Problem,
  type Profile,
} from '../lib/models';
import type { AnalyticsSummary } from '../lib/services/analytics';
import { dayKey } from '../lib/progress.mjs';
import { Activity, TodayPanel, useProgress } from './activity';
import AnalyticsView, { AnalyticsSnapshot } from './analytics-panel';
import CommandPalette from './command-palette';
import Editor, { type Editing } from './editor';
import { FocusTimerCard, FocusTimerPill, useFocusTimer, type TimerPreset } from './focus-timer';
import Templates from './templates';
import WorkspaceToolsDialog from './workspace-tools';

type SettingsData = { weeklyGoal: number };
type WorkspaceRecord = Entry<Record<string, unknown>>;

const navGroups = [
  {
    label: 'Workspace',
    items: [
      ['Overview', LayoutDashboard],
      ['Problems', ListChecks],
      ['Analytics', BarChart3],
      ['Streaks', Flame],
    ] as const,
  },
  {
    label: 'Knowledge & Sync',
    items: [
      ['DSA templates', Code2],
      ['Library', Library],
      ['Platforms', PanelsTopLeft],
    ] as const,
  },
] as const;

const platformClass = (p: string) => p.toLowerCase();

function Brand({ platform }: { platform: string }) {
  return (
    <span className={`platform-mark ${platformClass(platform)}`} aria-hidden="true">
      <img src={`/icons/${platformClass(platform)}.svg`} alt="" width={24} height={24} />
    </span>
  );
}

const emptyProblem = {
  title: '',
  platform: 'LeetCode',
  difficulty: 'Medium',
  topic: '',
  url: '',
  due: '',
  completed: '',
};

const DIFFICULTY_RANK: Record<string, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
  Unrated: 4,
};

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const r = await fetch(url, options);
  const data = (await r.json()) as T & { error?: string };
  if (!r.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

export default function Dashboard({ onOpenShowcase }: { onOpenShowcase?: () => void }) {
  const [view, setView] = useState('Overview');
  const [rows, setRows] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState('');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All problems');
  const [platform, setPlatform] = useState('All platforms');
  const [difficultyFilter, setDifficultyFilter] = useState('All difficulties');
  const [sortBy, setSortBy] = useState<'due' | 'updated' | 'difficulty'>('due');
  const [libraryTab, setLibraryTab] = useState('Notes');
  const [mobile, setMobile] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [, setTick] = useState(0);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('codefolio-theme');
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function applyTheme(next: 'dark' | 'light') {
    setTheme(next);
    try {
      window.localStorage.setItem('codefolio-theme', next);
    } catch {
      // Ignore storage errors
    }
  }

  // Quick-add bar state in Problems view
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPlatform, setQuickPlatform] = useState<Problem['platform']>('LeetCode');
  const [quickDifficulty, setQuickDifficulty] = useState<Problem['difficulty']>('Medium');
  const [quickDone, setQuickDone] = useState(true);

  // Analytics API telemetry
  const [analyticsSummary, setAnalyticsSummary] = useState<AnalyticsSummary | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const uploader = useRef<HTMLInputElement>(null);
  const problems = rows.filter((r) => r.kind === 'problem') as unknown as Entry<Problem>[];
  const notes = rows.filter((r) => r.kind === 'note') as unknown as Entry<Note>[];
  const documents = rows.filter((r) => r.kind === 'document') as unknown as Entry<DocumentData>[];
  const settings = rows.find((r) => r.kind === 'settings') as unknown as
    | Entry<SettingsData>
    | undefined;
  const goal = settings?.data.weeklyGoal || 7;
  const templates = rows.filter((row) => row.kind === 'template') as unknown as Entry<CodingTemplate>[];
  const { today, activity, weekDone, percent } = useProgress(problems, goal);

  const profiles = defaults.map(
    (d) =>
      (rows.find(
        (r) => r.kind === 'profile' && (r.data as Profile).platform === d.platform
      ) as unknown as Entry<Profile> | undefined) || {
        id: '',
        kind: 'profile',
        updatedAt: '',
        data: { ...d, solved: null, rating: null } as Profile,
      }
  );

  const total = profiles.reduce((n, p) => n + (p.data.solved || 0), 0);
  const known = profiles.filter((p) => p.data.solved !== null).length;
  const pending = problems
    .filter((p) => !p.data.completed)
    .sort((a, b) => (a.data.due || '9999').localeCompare(b.data.due || '9999'));
  const matching = (value: string) => value.toLowerCase().includes(search.toLowerCase());

  const filtered = problems
    .filter(
      (p) =>
        matching(p.data.title + ' ' + p.data.topic) &&
        (platform === 'All platforms' || p.data.platform === platform) &&
        (difficultyFilter === 'All difficulties' || p.data.difficulty === difficultyFilter) &&
        (status === 'All problems' ||
          (status === 'Completed' ? !!p.data.completed : !p.data.completed))
    )
    .sort((a, b) => {
      if (sortBy === 'updated') {
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      }
      if (sortBy === 'difficulty') {
        return (
          (DIFFICULTY_RANK[a.data.difficulty] || 9) - (DIFFICULTY_RANK[b.data.difficulty] || 9)
        );
      }
      return (a.data.due || '9999').localeCompare(b.data.due || '9999');
    });

  const focusTimer = useFocusTimer(
    useCallback((preset: TimerPreset) => {
      setMessage(`${preset.label} session finished. Ready to log a problem?`);
    }, [])
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setRows(await requestJson<WorkspaceRecord[]>('/api/records'));
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const summary = await requestJson<AnalyticsSummary>('/api/analytics');
      setAnalyticsSummary(summary);
    } catch {
      // Analytics panel falls back to live client computation
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    requestJson<WorkspaceRecord[]>('/api/records')
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((e) => {
        if (active) setLoadError((e as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Global Cmd/Ctrl + K shortcut for Command Palette
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function upsert(row: WorkspaceRecord) {
    setRows((all) => [row, ...all.filter((r) => r.id !== row.id)]);
  }

  async function save(kind: string, data: unknown, id?: string) {
    setBusy(true);
    try {
      const row = await requestJson<WorkspaceRecord>('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, data, id }),
      });
      upsert(row);
      const completed = (data as { completed?: string } | null)?.completed;
      setMessage(
        kind === 'problem' && completed
          ? 'Problem completed. Your progress is updated.'
          : 'Changes saved to your workspace.'
      );
      return true;
    } catch (e) {
      setMessage((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed || busy) return;
    const ok = await save('problem', {
      title: trimmed,
      platform: quickPlatform,
      difficulty: quickDifficulty,
      topic: '',
      url: '',
      due: quickDone ? '' : today,
      completed: quickDone ? today : '',
    });
    if (ok) {
      setQuickTitle('');
    }
  }

  async function remove<T extends Record<string, unknown>>(row: Entry<T>) {
    const label = String(row.data.title || row.data.name || 'item');
    if (!window.confirm(`Delete “${label}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await requestJson<{ ok?: boolean }>(
        row.kind === 'document' ? '/api/documents' : '/api/records',
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: row.id }),
        }
      );
      setRows((all) => all.filter((r) => r.id !== row.id));
      setMessage('Item deleted.');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function syncProfile(profile: Entry<Profile>) {
    setSyncing(profile.data.platform);
    try {
      upsert(
        await requestJson<WorkspaceRecord>('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile.data),
        })
      );
      setMessage(`${profile.data.platform} stats synced precisely.`);
    } catch (e) {
      setMessage(`${profile.data.platform}: ${(e as Error).message}`);
    } finally {
      setSyncing('');
    }
  }

  async function syncAllProfiles() {
    if (busy || syncing) return;
    setBusy(true);
    setSyncing('all');
    try {
      const res = await requestJson<
        WorkspaceRecord & { batch?: boolean; synced?: WorkspaceRecord[]; durationMs?: number }
      >('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch: true }),
      });
      if (res && res.batch && Array.isArray(res.synced)) {
        for (const row of res.synced) upsert(row);
        setMessage(`Batch synced ${res.synced.length} profiles in ${res.durationMs}ms.`);
      } else {
        let count = 0;
        for (const p of profiles) {
          try {
            upsert(
              await requestJson<WorkspaceRecord>('/api/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(p.data),
              })
            );
            count++;
          } catch (e) {
            console.warn('Sync failed:', e);
          }
        }
        setMessage(`Updated ${count} profiles.`);
      }
    } catch (e) {
      setMessage(`Sync error: ${(e as Error).message}`);
    } finally {
      setSyncing('');
      setBusy(false);
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    if (!file.size || file.size > 10 * 1024 * 1024) {
      setMessage('Choose a non-empty file up to 10 MB.');
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      upsert(
        await requestJson<WorkspaceRecord>('/api/documents', { method: 'POST', body: form })
      );
      setMessage('Document uploaded to your private library.');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
      if (uploader.current) uploader.current.value = '';
    }
  }

  function navigate(next: string) {
    setView(next);
    setSearch('');
    setMobile(false);
    if (next === 'Analytics' && !analyticsSummary) {
      void refreshAnalytics();
    }
  }

  function openProblemsWithFilter(filter?: { difficulty?: string }) {
    if (filter?.difficulty) {
      setDifficultyFilter(filter.difficulty);
      setStatus('All problems');
    }
    setView('Problems');
  }

  function openProblem(completed = false) {
    setEditing({
      kind: 'problem',
      data: { ...emptyProblem, due: today, completed: completed ? today : '' },
    });
  }

  function openGoal() {
    setEditing({ kind: 'settings', entry: settings, data: { weeklyGoal: goal } });
  }

  function taskRow(p: Entry<Problem>) {
    return (
      <div className="problem-row" key={p.id}>
        <button
          disabled={busy}
          className={`check-button ${p.data.completed ? 'checked' : ''}`}
          aria-label={`${p.data.completed ? 'Reopen' : 'Complete'} ${p.data.title}`}
          onClick={() =>
            save('problem', { ...p.data, completed: p.data.completed ? '' : dayKey() }, p.id)
          }
        >
          {p.data.completed && <Check size={16} />}
        </button>
        <div className="problem-name">
          <button className="title-button" onClick={() => setEditing({ kind: 'problem', entry: p })}>
            {p.data.title}
          </button>
          <span>
            {p.data.platform}
            <i>·</i>
            {p.data.topic || 'No topic'}
          </span>
        </div>
        <span className={`difficulty ${p.data.difficulty.toLowerCase()}`}>
          <i className="difficulty-dot" aria-hidden="true" />
          {p.data.difficulty}
        </span>
        <span className={`due ${!p.data.completed && p.data.due && p.data.due < today ? 'overdue' : ''}`}>
          {p.data.completed ? 'Completed' : p.data.due === today ? 'Today' : p.data.due || 'Unscheduled'}
        </span>
        <div className="row-actions">
          <button
            className="icon-button"
            onClick={() => setEditing({ kind: 'problem', entry: p })}
            aria-label={`Edit ${p.data.title}`}
            title="Edit problem"
          >
            <Pencil size={15} />
          </button>
          {p.data.url && (
            <a
              className="icon-button"
              href={p.data.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${p.data.title}`}
              title="Open problem link"
            >
              <ExternalLink size={15} />
            </a>
          )}
          <button
            className="icon-button"
            disabled={busy}
            onClick={() => remove(p)}
            aria-label={`Delete ${p.data.title}`}
            title="Delete problem"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    );
  }

  function platformCards() {
    return (
      <div className="platform-grid">
        {profiles.map((p) => {
          const share = total > 0 && p.data.solved ? Math.round((p.data.solved / total) * 100) : 0;
          return (
            <article key={p.data.platform} className="platform-card">
              <div className="platform-top">
                <Brand platform={p.data.platform} />
                <a
                  href={profileLink(p.data.platform, p.data.username)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Visit ${p.data.platform} profile`}
                >
                  <ExternalLink size={16} />
                </a>
              </div>
              <h3>{p.data.platform}</h3>
              <p className="handle">@{p.data.username}</p>
              <div className="platform-numbers">
                <div>
                  <strong>{p.data.solved === null ? '—' : p.data.solved.toLocaleString()}</strong>
                  <span>solved</span>
                </div>
                <div>
                  <strong>{p.data.rating === null ? '—' : p.data.rating.toLocaleString()}</strong>
                  <span>rating</span>
                </div>
              </div>
              {total > 0 && (
                <div className="platform-share-micro" title={`${share}% of total solved`}>
                  <span style={{ width: `${Math.max(share, p.data.solved ? 4 : 0)}%` }} />
                </div>
              )}
              <div className="platform-footer">
                <span title={p.data.detail}>
                  {p.data.syncedAt
                    ? `${p.data.source === 'Manual' ? 'Manual' : 'Synced'} · ${new Date(
                        p.data.syncedAt
                      ).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        timeZone: 'Asia/Kolkata',
                      })}`
                    : 'Ready to sync'}
                </span>
                <div>
                  <button
                    disabled={!!syncing || busy}
                    className="icon-button"
                    onClick={() => syncProfile(p)}
                    aria-label={`Sync ${p.data.platform}`}
                    title={`Sync ${p.data.platform} stats`}
                  >
                    <RefreshCw
                      size={15}
                      className={syncing === p.data.platform || syncing === 'all' ? 'spinning' : ''}
                    />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Edit ${p.data.platform}`}
                    onClick={() =>
                      setEditing({ kind: 'profile', entry: p.id ? p : undefined, data: p.data })
                    }
                  >
                    <Pencil size={15} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  const title =
    view === 'Overview'
      ? 'Overview'
      : view === 'Problems'
      ? 'Problems'
      : view === 'Analytics'
      ? 'Analytics'
      : view === 'DSA templates'
      ? 'DSA Playbook'
      : view === 'Streaks'
      ? 'Streaks'
      : view === 'Library'
      ? 'Library'
      : 'Platforms';

  const subtitle =
    view === 'Overview'
      ? 'Practice summary, judge standings, and daily cadence.'
      : view === 'Problems'
      ? 'Track solved work, filter by difficulty, and schedule upcoming practice.'
      : view === 'Analytics'
      ? 'Difficulty balance, solve velocity, platform share, and topic coverage.'
      : view === 'Streaks'
      ? 'Daily consistency and practice history in Asia/Kolkata.'
      : view === 'DSA templates'
      ? 'Reusable implementations, invariants, and complexity notes.'
      : view === 'Library'
      ? 'Personal study notes and uploaded reference documents.'
      : 'Connected competitive judges and local dossier portability.';

  return (
    <div className="app-shell" data-theme={theme}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <a
          className="wordmark"
          href="#main"
          onClick={(e) => {
            e.preventDefault();
            navigate('Overview');
          }}
          aria-label="Codefolio home"
        >
          <span className="logo">
            <Code2 size={22} />
          </span>
          codefolio<span className="logo-dot">.</span>
        </a>

        <nav aria-label="Main navigation">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="workspace-label">{group.label}</div>
              {group.items.map(([name, Icon]) => (
                <button
                  key={name}
                  className={view === name ? 'active' : ''}
                  aria-current={view === name ? 'page' : undefined}
                  onClick={() => navigate(name)}
                >
                  <Icon size={16} />
                  <span>{name}</span>
                  {name === 'Problems' && pending.length > 0 && (
                    <span className="nav-count">{pending.length}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="theme-switch" role="group" aria-label="Workspace theme">
            <button
              type="button"
              className={theme === 'dark' ? 'selected' : ''}
              onClick={() => applyTheme('dark')}
              aria-pressed={theme === 'dark'}
            >
              Obsidian
            </button>
            <button
              type="button"
              className={theme === 'light' ? 'selected' : ''}
              onClick={() => applyTheme('light')}
              aria-pressed={theme === 'light'}
            >
              Daylight
            </button>
          </div>
          <button className="settings-button" onClick={() => setCmdOpen(true)}>
            <Search size={16} /> Command palette
            <kbd className="sidebar-kbd">Ctrl K</kbd>
          </button>
          <button className="settings-button" onClick={openGoal}>
            <Settings2 size={16} /> Practice settings
          </button>
          <button className="settings-button" onClick={() => setToolsOpen(true)}>
            <ShieldCheck size={16} /> Health &amp; backup
          </button>
          <div className="user">
            <div className="avatar">J</div>
            <div>
              <strong>jay4ignite</strong>
              <span>
                <LockKeyhole size={11} /> Local workspace
              </span>
            </div>
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}

      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              aria-label="Toggle navigation"
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={20} />
            </button>
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{view}</strong>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="cmdk-trigger"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
            >
              <Search size={14} />
              <span>Quick jump…</span>
              <kbd>Ctrl K</kbd>
            </button>

            <FocusTimerPill timer={focusTimer} onClick={() => navigate('Overview')} />

            <button
              type="button"
              className="icon-button topbar-icon-pill"
              onClick={() => setToolsOpen(true)}
              aria-label="System health and backup"
              title="System health & dossier backup"
            >
              <ShieldCheck size={16} />
            </button>

            {onOpenShowcase && (
              <button
                type="button"
                className="secondary btn--sm topbar-showcase-btn"
                onClick={onOpenShowcase}
              >
                <Sparkles size={13} />
                Showcase
              </button>
            )}
          </div>
        </header>

        <main id="main">
          <div className="page-heading">
            <div>
              <div className="heading-title-row">
                <h1>{title}</h1>
                {view === 'Overview' && (
                  <span className="heading-date-chip">
                    <CalendarDays size={12} />
                    {new Date().toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      timeZone: 'Asia/Kolkata',
                    })}
                  </span>
                )}
              </div>
              <p>{subtitle}</p>
            </div>
            <div className="heading-action">
              {view === 'DSA templates' ? (
                <button
                  className="primary"
                  disabled={loading || !!loadError || busy}
                  onClick={() => setEditing({ kind: 'template' })}
                >
                  <Plus size={18} /> New template
                </button>
              ) : view === 'Library' ? (
                <button
                  className="primary"
                  disabled={loading || !!loadError}
                  onClick={() =>
                    libraryTab === 'Notes'
                      ? setEditing({ kind: 'note' })
                      : uploader.current?.click()
                  }
                >
                  {libraryTab === 'Notes' ? <Plus size={18} /> : <Upload size={18} />}{' '}
                  {libraryTab === 'Notes' ? 'New note' : 'Upload document'}
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={loading || !!loadError}
                  onClick={() => openProblem(true)}
                >
                  <Plus size={18} /> Log a problem
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="loading-state" role="status">
              <div className="skeleton" />
              <div className="skeleton" />
              <p>Loading your workspace…</p>
            </div>
          ) : loadError ? (
            <div className="panel empty">
              <FolderOpen />
              <h2>Your workspace couldn’t load</h2>
              <p>{loadError}</p>
              <button className="secondary" onClick={load}>
                Try again
              </button>
            </div>
          ) : (
            <>
              {view === 'Overview' && (
                <>
                  <div className="metrics">
                    <Metric
                      icon={<Code2 />}
                      value={known ? total.toLocaleString() : '—'}
                      label="Platform problems solved"
                      detail={
                        known ? `${known} of 4 platform snapshots` : 'Sync or enter your platform stats'
                      }
                    />
                    <Metric
                      icon={<Flame />}
                      value={String(activity.current)}
                      label="Current streak"
                      detail={
                        activity.today ? 'Daily practice complete' : 'Log a completed problem today'
                      }
                    />
                    <Metric
                      icon={<CircleCheck />}
                      value={String(problems.filter((p) => p.data.completed).length)}
                      label="Completed in your log"
                      detail={`${weekDone} completed this week`}
                    />
                    <Metric
                      icon={<ListChecks />}
                      value={String(pending.length)}
                      label="Problems remaining"
                      detail={`${pending.filter((p) => p.data.due && p.data.due <= today).length} due today or earlier`}
                    />
                  </div>

                  <div className="section-head outside">
                    <h2>Connected judges</h2>
                    <div className="section-action-cluster">
                      <button
                        className="secondary btn--sm"
                        disabled={!!syncing || busy}
                        onClick={syncAllProfiles}
                      >
                        <RefreshCw size={13} className={busy || syncing ? 'spinning' : ''} /> Sync all
                      </button>
                      <button className="text-button" onClick={() => navigate('Platforms')}>
                        Manage profiles
                      </button>
                    </div>
                  </div>
                  {platformCards()}

                  <div className="dashboard-bottom">
                    <div className="main-column">
                      <section className="panel panel--flush">
                        <div className="panel-flush-head">
                          <div>
                            <h2>Up next</h2>
                            <p>Scheduled and active problems in your queue.</p>
                          </div>
                          <button className="text-button" onClick={() => navigate('Problems')}>
                            View all →
                          </button>
                        </div>
                        {pending.length ? (
                          <div className="flush-rows">{pending.slice(0, 5).map(taskRow)}</div>
                        ) : (
                          <div className="compact-empty">
                            <ListChecks size={27} />
                            <div>
                              <strong>Your next challenge starts here.</strong>
                              <p>Add a problem you want to work on.</p>
                            </div>
                            <button className="secondary" onClick={() => openProblem()}>
                              Add problem
                            </button>
                          </div>
                        )}
                      </section>

                      <AnalyticsSnapshot
                        problems={problems}
                        profiles={profiles}
                        weeklyGoal={goal}
                        onOpenView={navigate}
                        onOpenProblems={openProblemsWithFilter}
                      />
                    </div>

                    <div className="side-column">
                      <TodayPanel
                        problems={problems}
                        goal={goal}
                        onLog={() => openProblem(true)}
                        onGoal={openGoal}
                      />
                      <FocusTimerCard timer={focusTimer} />
                    </div>
                  </div>

                  <div className="footer-line">
                    <span>
                      <LockKeyhole size={13} /> Your progress stays in your private workspace.
                    </span>
                    <span>Show up. Solve. Repeat.</span>
                  </div>
                </>
              )}

              {view === 'Problems' && (
                <>
                  <form className="quick-add-bar" onSubmit={handleQuickAdd}>
                    <input
                      aria-label="Quick add problem title"
                      placeholder="Quick log a problem (e.g. 146. LRU Cache)…"
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      maxLength={200}
                    />
                    <select
                      aria-label="Quick add platform"
                      value={quickPlatform}
                      onChange={(e) => setQuickPlatform(e.target.value as Problem['platform'])}
                    >
                      {platforms.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Quick add difficulty"
                      value={quickDifficulty}
                      onChange={(e) =>
                        setQuickDifficulty(e.target.value as Problem['difficulty'])
                      }
                    >
                      {['Easy', 'Medium', 'Hard', 'Unrated'].map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={`quick-status-toggle ${quickDone ? 'is-done' : ''}`}
                      onClick={() => setQuickDone((v) => !v)}
                      title="Toggle between Completed today or Queue for later"
                    >
                      {quickDone ? <Check size={14} /> : <ListChecks size={14} />}
                      {quickDone ? 'Solved' : 'Queue'}
                    </button>
                    <button
                      type="submit"
                      className="primary btn--sm"
                      disabled={busy || !quickTitle.trim()}
                    >
                      <Plus size={15} /> Add
                    </button>
                  </form>

                  <div className="toolbar">
                    <div className="tabs">
                      {['All problems', 'Remaining', 'Completed'].map((s) => (
                        <button
                          className={status === s ? 'selected' : ''}
                          key={s}
                          onClick={() => setStatus(s)}
                        >
                          {s}
                          <span>
                            {s === 'All problems'
                              ? problems.length
                              : s === 'Remaining'
                              ? pending.length
                              : problems.length - pending.length}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button className="secondary" onClick={() => openProblem()}>
                      <Plus size={16} /> Plan a problem
                    </button>
                  </div>

                  <div className="filters">
                    <label className="search-box">
                      <Search size={18} />
                      <input
                        aria-label="Search problems"
                        placeholder="Search problems or topics…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </label>
                    <select
                      aria-label="Filter platform"
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value)}
                    >
                      <option>All platforms</option>
                      {platforms.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter difficulty"
                      value={difficultyFilter}
                      onChange={(e) => setDifficultyFilter(e.target.value)}
                    >
                      <option>All difficulties</option>
                      {['Easy', 'Medium', 'Hard', 'Unrated'].map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Sort problems"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as 'due' | 'updated' | 'difficulty')
                      }
                    >
                      <option value="due">Sort: Due date</option>
                      <option value="updated">Sort: Recently updated</option>
                      <option value="difficulty">Sort: Difficulty</option>
                    </select>
                  </div>

                  <section className="panel panel--flush problem-list">
                    <div className="table-label">
                      <span>Problem ({filtered.length})</span>
                      <span>Difficulty &amp; schedule</span>
                    </div>
                    {filtered.length ? (
                      <div className="flush-rows">{filtered.map(taskRow)}</div>
                    ) : (
                      <Empty
                        icon={<ListChecks />}
                        title={problems.length ? 'No matching problems' : 'Your problem list is ready'}
                        text={
                          problems.length
                            ? 'Try another search, platform, or difficulty filter.'
                            : 'Add a problem to plan your next session, or log one you have already solved.'
                        }
                      />
                    )}
                  </section>
                </>
              )}

              {view === 'Analytics' && (
                <AnalyticsView
                  problems={problems}
                  profiles={profiles}
                  weeklyGoal={goal}
                  serverSummary={analyticsSummary}
                  loadingSummary={loadingAnalytics}
                  onRefreshSummary={() => void refreshAnalytics()}
                  onOpenProblems={openProblemsWithFilter}
                  onOpenView={navigate}
                />
              )}

              {view === 'Streaks' && (
                <>
                  <div className="metrics three">
                    <Metric
                      icon={<Flame />}
                      value={String(activity.current)}
                      label="Current streak"
                      detail="Consecutive days of practice"
                    />
                    <Metric
                      icon={<Trophy />}
                      value={String(activity.best)}
                      label="Longest streak"
                      detail="Your best run in the problem log"
                    />
                    <Metric
                      icon={<Target />}
                      value={`${weekDone} / ${goal}`}
                      label="This week’s goal"
                      detail={`${percent}% complete · resets Monday`}
                    />
                  </div>
                  <div className="streak-layout">
                    <Activity problems={problems} full />
                  </div>
                  <section className="panel explanation">
                    <h2>How your streak works</h2>
                    <p>
                      Complete at least one problem each day to keep your streak going. Your day ends
                      at midnight in Asia/Kolkata. A streak ending yesterday stays active while you
                      still have today to practice.
                    </p>
                    <p>
                      Streaks and the activity calendar use completed dates in your problem log.
                      Imported platform totals don’t include daily history. You can add earlier work
                      with its original completion date.
                    </p>
                  </section>
                </>
              )}

              {view === 'Platforms' && (
                <>
                  <section className="panel platform-details">
                    <div className="platforms-header-bar">
                      <div>
                        <h2>Stay connected to your progress</h2>
                        <p className="platforms-subtitle">
                          Live platform synchronization for verified solve counts and contest ratings.
                        </p>
                      </div>
                      <button
                        className="primary"
                        disabled={!!syncing || busy}
                        onClick={syncAllProfiles}
                      >
                        <RefreshCw size={15} className={busy || syncing ? 'spinning' : ''} />{' '}
                        {busy || syncing ? 'Syncing all profiles…' : 'Sync all platforms'}
                      </button>
                    </div>
                    {profiles.map((p) => (
                      <div className="connection-row" key={p.data.platform}>
                        <Brand platform={p.data.platform} />
                        <div>
                          <h3>{p.data.platform}</h3>
                          <p>
                            {p.data.detail ||
                              (p.data.platform === 'Codeforces'
                                ? 'Public API · unique accepted problems.'
                                : p.data.platform === 'LeetCode'
                                ? 'Public GraphQL · solved problems and contest rating.'
                                : p.data.platform === 'CodeChef'
                                ? 'Live profile · solve count and current rating.'
                                : 'Live profile · challenges solved and badges.')}
                          </p>
                          {p.data.syncedAt && (
                            <small>
                              Last synced{' '}
                              {new Date(p.data.syncedAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                                timeZone: 'Asia/Kolkata',
                              })}{' '}
                              · {p.data.source}
                            </small>
                          )}
                        </div>
                        <div className="connection-actions">
                          <button
                            className="secondary"
                            disabled={!!syncing || busy}
                            onClick={() => syncProfile(p)}
                          >
                            <RefreshCw
                              size={15}
                              className={
                                syncing === p.data.platform || syncing === 'all' ? 'spinning' : ''
                              }
                            />
                            {syncing === p.data.platform ? 'Syncing…' : 'Sync stats'}
                          </button>
                          <button
                            className="icon-button"
                            aria-label={`Edit ${p.data.platform}`}
                            onClick={() =>
                              setEditing({
                                kind: 'profile',
                                entry: p.id ? p : undefined,
                                data: p.data,
                              })
                            }
                          >
                            <Pencil size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                    <p className="form-help">
                      Sync fetches verified live data directly from official platform APIs and public
                      records. No passwords or tokens are stored.
                    </p>
                  </section>

                  <section className="panel backup-banner">
                    <div>
                      <h3>Portable dossier backup &amp; health</h3>
                      <p>
                        Export your workspace data with SHA-256 verification or restore from an
                        earlier snapshot.
                      </p>
                    </div>
                    <button className="secondary" onClick={() => setToolsOpen(true)}>
                      <Download size={15} /> Open backup &amp; health
                    </button>
                  </section>
                </>
              )}

              {view === 'Library' && (
                <>
                  <div className="toolbar">
                    <div className="tabs">
                      {['Notes', 'Documents'].map((t) => (
                        <button
                          className={libraryTab === t ? 'selected' : ''}
                          onClick={() => {
                            setLibraryTab(t);
                            setSearch('');
                          }}
                          key={t}
                        >
                          {t === 'Notes' ? <BookOpen size={17} /> : <FolderOpen size={17} />} {t}
                          <span>{t === 'Notes' ? notes.length : documents.length}</span>
                        </button>
                      ))}
                    </div>
                    <label className="search-box">
                      <Search size={18} />
                      <input
                        aria-label="Search library"
                        placeholder={`Search ${libraryTab.toLowerCase()}…`}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </label>
                  </div>
                  {libraryTab === 'Notes' ? (
                    <div className="notes-grid">
                      {notes
                        .filter((n) =>
                          matching(n.data.title + ' ' + n.data.topic + ' ' + n.data.body)
                        )
                        .map((n) => (
                          <article className="panel note-card" key={n.id}>
                            <div className="note-top">
                              <FileText size={21} />
                              <span className="tag">{n.data.topic || 'Note'}</span>
                            </div>
                            <button
                              className="note-open"
                              onClick={() => setEditing({ kind: 'note', entry: n })}
                            >
                              <h2>{n.data.title}</h2>
                              <p>{n.data.body || 'An idea waiting to be written.'}</p>
                            </button>
                            <div className="note-footer">
                              <span>
                                {new Date(n.updatedAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  timeZone: 'Asia/Kolkata',
                                })}
                              </span>
                              <button
                                className="icon-button"
                                disabled={busy}
                                aria-label={`Delete ${n.data.title}`}
                                onClick={() => remove(n)}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </article>
                        ))}
                      {!notes.filter((n) =>
                        matching(n.data.title + ' ' + n.data.topic + ' ' + n.data.body)
                      ).length && (
                        <Empty
                          icon={<BookOpen />}
                          title={search ? 'No matching notes' : 'Give your learning a home'}
                          text={
                            search
                              ? 'Try a different search.'
                              : 'Save approaches, code snippets, and the ideas you want to come back to.'
                          }
                        />
                      )}
                    </div>
                  ) : (
                    <>
                      <button
                        className="upload-zone"
                        disabled={busy}
                        onClick={() => uploader.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (!busy) void upload(e.dataTransfer.files[0]);
                        }}
                      >
                        <span>
                          <Upload size={25} />
                        </span>
                        <strong>
                          {busy ? 'Uploading your document…' : 'Drop a document here, or browse files'}
                        </strong>
                        <p>PDFs, study material, certificates and more · up to 10 MB each</p>
                        <span className="upload-privacy">
                          <LockKeyhole size={13} /> Private to your account
                        </span>
                      </button>
                      <section className="panel documents-list">
                        {documents
                          .filter((d) => matching(d.data.name))
                          .map((d) => (
                            <div className="document-row" key={d.id}>
                              <span className="file-icon">
                                <FileText size={23} />
                              </span>
                              <div>
                                <strong>{d.data.name}</strong>
                                <span>
                                  {(d.data.size / 1024).toFixed(1)} KB ·{' '}
                                  {new Date(d.updatedAt).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    timeZone: 'Asia/Kolkata',
                                  })}
                                </span>
                              </div>
                              <a
                                className="icon-button"
                                href={`/api/documents?id=${encodeURIComponent(d.id)}`}
                                download
                                aria-label={`Download ${d.data.name}`}
                              >
                                <Download size={18} />
                              </a>
                              <button
                                className="icon-button"
                                disabled={busy}
                                onClick={() => remove(d)}
                                aria-label={`Delete ${d.data.name}`}
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          ))}
                        {!documents.filter((d) => matching(d.data.name)).length && (
                          <Empty
                            icon={<FolderOpen />}
                            title={
                              search ? 'No matching documents' : 'Your important files, within reach'
                            }
                            text={
                              search
                                ? 'Try a different search.'
                                : 'Upload a document to keep it alongside your coding notes.'
                            }
                          />
                        )}
                      </section>
                    </>
                  )}
                </>
              )}

              {view === 'DSA templates' && (
                <Templates
                  entries={templates}
                  busy={busy}
                  onAdd={() => setEditing({ kind: 'template' })}
                  onEdit={(entry) => setEditing({ kind: 'template', entry })}
                  onDelete={remove}
                  onSave={save}
                />
              )}
            </>
          )}

          <input
            ref={uploader}
            type="file"
            hidden
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </main>
      </div>

      {message && (
        <div className="toast" role="status">
          <span>{message}</span>
          <button
            className="icon-button"
            aria-label="Dismiss message"
            onClick={() => setMessage('')}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {editing && (
        <Editor
          key={editing.entry?.id || editing.kind}
          editing={editing}
          close={() => setEditing(null)}
          save={save}
          busy={busy}
        />
      )}

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        problems={problems}
        notes={notes}
        templates={templates}
        onNavigate={navigate}
        onLogProblem={() => openProblem(true)}
        onPlanProblem={() => openProblem(false)}
        onNewNote={() => setEditing({ kind: 'note' })}
        onNewTemplate={() => setEditing({ kind: 'template' })}
        onSyncAll={() => void syncAllProfiles()}
        onOpenTools={() => setToolsOpen(true)}
        onEditProblem={(entry) => setEditing({ kind: 'problem', entry })}
        onEditNote={(entry) => setEditing({ kind: 'note', entry })}
        onOpenShowcase={onOpenShowcase}
        theme={theme}
        onToggleTheme={() => applyTheme(theme === 'dark' ? 'light' : 'dark')}
      />

      <WorkspaceToolsDialog
        open={toolsOpen}
        onClose={() => setToolsOpen(false)}
        onRestored={load}
        onNotify={(msg) => setMessage(msg)}
      />
    </div>
  );
}

function Metric({
  icon,
  value,
  label,
  detail,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  detail: string;
}) {
  return (
    <article className="metric">
      <div className="metric-label">
        {label}
        {icon}
      </div>
      <strong className="metric-value tabular">{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function Empty({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="empty">
      {icon}
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}
