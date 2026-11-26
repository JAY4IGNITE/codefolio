'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Code2,
  Download,
  Flame,
  LayoutDashboard,
  Library,
  ListChecks,
  PanelsTopLeft,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { CodingTemplate, Entry, Note, Problem } from '../lib/models';

export interface CommandItem {
  id: string;
  group: 'Actions' | 'Views' | 'Problems' | 'Notes' | 'Templates';
  title: string;
  subtitle?: string;
  shortcut?: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  problems: Entry<Problem>[];
  notes: Entry<Note>[];
  templates: Entry<CodingTemplate>[];
  onNavigate: (view: string) => void;
  onLogProblem: () => void;
  onPlanProblem: () => void;
  onNewNote: () => void;
  onNewTemplate: () => void;
  onSyncAll: () => void;
  onOpenTools: () => void;
  onEditProblem: (entry: Entry<Problem>) => void;
  onEditNote: (entry: Entry<Note>) => void;
  onOpenShowcase?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

export default function CommandPalette(props: CommandPaletteProps) {
  if (!props.open) return null;
  return <CommandPaletteModal {...props} />;
}

function CommandPaletteModal({
  onClose,
  problems,
  notes,
  templates,
  onNavigate,
  onLogProblem,
  onPlanProblem,
  onNewNote,
  onNewTemplate,
  onSyncAll,
  onOpenTools,
  onEditProblem,
  onEditNote,
  onOpenShowcase,
  theme = 'dark',
  onToggleTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, []);

  const items = useMemo<CommandItem[]>(() => {
    const actions: CommandItem[] = [
      {
        id: 'act-log',
        group: 'Actions',
        title: 'Log a completed problem',
        subtitle: 'Record a solve and update your daily streak',
        shortcut: 'N',
        icon: <Plus size={16} />,
        run: () => {
          onClose();
          onLogProblem();
        },
      },
      {
        id: 'act-plan',
        group: 'Actions',
        title: 'Plan an upcoming problem',
        subtitle: 'Add a problem to your practice queue',
        icon: <ListChecks size={16} />,
        run: () => {
          onClose();
          onPlanProblem();
        },
      },
      {
        id: 'act-template',
        group: 'Actions',
        title: 'New DSA template',
        subtitle: 'Save a reusable algorithm pattern',
        icon: <Code2 size={16} />,
        run: () => {
          onClose();
          onNewTemplate();
        },
      },
      {
        id: 'act-note',
        group: 'Actions',
        title: 'New learning note',
        subtitle: 'Capture complexity proofs or edge cases',
        icon: <BookOpen size={16} />,
        run: () => {
          onClose();
          onNewNote();
        },
      },
      {
        id: 'act-sync',
        group: 'Actions',
        title: 'Sync all coding platforms',
        subtitle: 'Refresh LeetCode, Codeforces, CodeChef & HackerRank',
        icon: <RefreshCw size={16} />,
        run: () => {
          onClose();
          onSyncAll();
        },
      },
      {
        id: 'act-backup',
        group: 'Actions',
        title: 'Backup, restore & system health',
        subtitle: 'Export JSON dossier or inspect database telemetry',
        icon: <ShieldCheck size={16} />,
        run: () => {
          onClose();
          onOpenTools();
        },
      },
    ];

    if (onToggleTheme) {
      actions.push({
        id: 'act-theme',
        group: 'Actions',
        title: theme === 'dark' ? 'Switch to Daylight light theme' : 'Switch to Obsidian dark theme',
        subtitle: 'Match the landing page Arctic Daylight or Obsidian Sapphire palette',
        icon: <Sparkles size={16} />,
        run: () => {
          onClose();
          onToggleTheme();
        },
      });
    }

    if (onOpenShowcase) {
      actions.push({
        id: 'act-showcase',
        group: 'Actions',
        title: 'Open public landing showcase',
        subtitle: 'Preview the interactive Codefolio dossier site',
        icon: <Sparkles size={16} />,
        run: () => {
          onClose();
          onOpenShowcase();
        },
      });
    }

    const viewList: Array<[string, React.ReactNode, string]> = [
      ['Overview', <LayoutDashboard size={16} key="ov" />, 'Metrics, platform cards, and today focus'],
      ['Problems', <ListChecks size={16} key="pr" />, 'Manage active queue and solved log'],
      ['Analytics', <BarChart3 size={16} key="an" />, 'Difficulty mix, velocity, and topic tags'],
      ['DSA templates', <Code2 size={16} key="tp" />, 'Code playbook and complexity notes'],
      ['Streaks', <Flame size={16} key="st" />, '52-week consistency heatmap'],
      ['Library', <Library size={16} key="lb" />, 'Notes and private documents'],
      ['Platforms', <PanelsTopLeft size={16} key="pl" />, 'Handles and live sync controls'],
    ];

    const views: CommandItem[] = viewList.map(([name, icon, subtitle]) => ({
      id: `view-${name}`,
      group: 'Views',
      title: `Go to ${name}`,
      subtitle,
      icon,
      run: () => {
        onNavigate(name);
        onClose();
      },
    }));

    const problemItems: CommandItem[] = problems.slice(0, 20).map((p) => ({
      id: `prob-${p.id}`,
      group: 'Problems',
      title: p.data.title,
      subtitle: `${p.data.platform} · ${p.data.difficulty}${p.data.topic ? ` · ${p.data.topic}` : ''}`,
      icon: <ListChecks size={16} />,
      run: () => {
        onClose();
        onEditProblem(p);
      },
    }));

    const noteItems: CommandItem[] = notes.slice(0, 12).map((n) => ({
      id: `note-${n.id}`,
      group: 'Notes',
      title: n.data.title,
      subtitle: n.data.topic || 'Learning note',
      icon: <BookOpen size={16} />,
      run: () => {
        onClose();
        onEditNote(n);
      },
    }));

    const templateItems: CommandItem[] = templates.slice(0, 12).map((t) => ({
      id: `tpl-${t.id}`,
      group: 'Templates',
      title: t.data.title,
      subtitle: `${t.data.topic} · ${t.data.language} · ${t.data.status}`,
      icon: <Download size={16} />,
      run: () => {
        onNavigate('DSA templates');
        onClose();
      },
    }));

    return [...actions, ...views, ...problemItems, ...noteItems, ...templateItems];
  }, [
    problems,
    notes,
    templates,
    onNavigate,
    onLogProblem,
    onPlanProblem,
    onNewNote,
    onNewTemplate,
    onSyncAll,
    onOpenTools,
    onEditProblem,
    onEditNote,
    onOpenShowcase,
    theme,
    onToggleTheme,
    onClose,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [items, query]);

  const safeIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[safeIndex]) {
      e.preventDefault();
      filtered[safeIndex].run();
    }
  }

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Workspace command palette"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div className="cmdk-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cmdk-input-row">
          <Search size={17} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search problems, notes, templates, or run an action…"
            aria-label="Search workspace commands"
          />
          <button type="button" className="icon-button" aria-label="Close command palette" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        <div className="cmdk-results" role="listbox">
          {filtered.length === 0 ? (
            <div className="cmdk-empty">
              <Search size={22} />
              <strong>No matching commands or records</strong>
              <span>Try searching for &ldquo;sync&rdquo;, &ldquo;analytics&rdquo;, or a problem title.</span>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const showGroup = idx === 0 || filtered[idx - 1].group !== item.group;
              return (
                <div key={item.id}>
                  {showGroup && <div className="cmdk-group-label">{item.group}</div>}
                  <button
                    type="button"
                    role="option"
                    aria-selected={idx === safeIndex}
                    className={`cmdk-item ${idx === safeIndex ? 'is-selected' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.run}
                  >
                    <span className="cmdk-item-icon">{item.icon}</span>
                    <span className="cmdk-item-copy">
                      <strong>{item.title}</strong>
                      {item.subtitle && <small>{item.subtitle}</small>}
                    </span>
                    <ArrowRight size={14} className="cmdk-item-arrow" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="cmdk-footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> select
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
