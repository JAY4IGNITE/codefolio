'use client';
import { useEffect, useRef, useState } from 'react';
import { X, Check } from 'lucide-react';
import { platforms, templateSchema, type Entry } from '../lib/models';
import TemplateFields from './template-fields';
import { dayKey } from '../lib/progress.mjs';

export type Editing = { kind: string; entry?: Entry<any>; data?: any };

export default function Editor({
  editing,
  close,
  save,
  busy,
}: {
  editing: Editing;
  close: () => void;
  save: (kind: string, data: any, id?: string) => Promise<boolean>;
  busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const initial = editing.entry?.data || editing.data || {};
  const kind = editing.kind;

  // Single intuitive completion toggle for problem logging
  const [isCompleted, setIsCompleted] = useState<boolean>(Boolean(initial.completed));

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const title =
    kind === 'problem'
      ? (initial.title ? 'Edit Problem' : 'Log a Problem')
      : kind === 'note'
      ? 'Note'
      : kind === 'profile'
      ? `${initial.platform || 'Platform'} Profile`
      : kind === 'template'
      ? (editing.entry ? 'Edit DSA template' : 'New DSA template')
      : 'Weekly Practice Goal';

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const f = new FormData(e.currentTarget);
    const str = (k: string) => String(f.get(k) || '').trim();

    let data: any;

    if (kind === 'problem') {
      const completedDate = isCompleted ? (str('completedDate') || dayKey()) : '';
      if (completedDate && completedDate > dayKey()) {
        setError('Completion date cannot be in the future.');
        return;
      }
      data = {
        title: str('title'),
        platform: str('platform'),
        difficulty: str('difficulty'),
        topic: str('topic'),
        url: str('url'),
        due: isCompleted ? (initial.due || '') : str('dueDate'),
        completed: completedDate,
      };
    } else if (kind === 'note') {
      data = {
        title: str('title'),
        topic: str('topic'),
        body: str('body'),
      };
    } else if (kind === 'template') {
      const parsed = templateSchema.safeParse({
        title: str('title'), topic: str('topic'), language: str('language'), status: str('status'),
        code: String(f.get('code') || ''), explanation: String(f.get('explanation') || ''),
        timeComplexity: str('timeComplexity'), spaceComplexity: str('spaceComplexity'), referenceUrl: str('referenceUrl'),
      });
      if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
      data = parsed.data;
    } else if (kind === 'profile') {
      data = {
        platform: initial.platform,
        username: str('username'),
        solved: initial.solved ?? null,
        rating: initial.rating ?? null,
      };
    } else {
      data = {
        weeklyGoal: Number(str('weeklyGoal')),
      };
    }

    if (await save(kind, data, editing.entry?.id)) {
      close();
    } else {
      setError('Your changes were not saved. Check the form and try again.');
    }
  }

  return (
    <dialog
      ref={ref}
      className={`editor ${kind === 'template' ? 'template-editor' : ''}`}
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
      aria-labelledby="editor-title"
    >
      <div className="dialog-head">
        <div>
          <span className="eyebrow">Workspace item</span>
          <h2 id="editor-title">{title}</h2>
        </div>
        <button className="icon-button" aria-label="Close editor" onClick={close} disabled={busy}>
          <X size={20} />
        </button>
      </div>

      <form onSubmit={submit}>
        {kind === 'template' && <TemplateFields initial={initial} />}
        {kind === 'problem' && (
          <>
            <label>
              Problem title
              <input
                name="title"
                autoFocus
                required
                maxLength={200}
                defaultValue={initial.title}
                placeholder="e.g. 42. Trapping Rain Water"
              />
            </label>

            <div className="form-row">
              <label>
                Platform
                <select name="platform" defaultValue={initial.platform || 'LeetCode'}>
                  {platforms.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label>
                Difficulty
                <select name="difficulty" defaultValue={initial.difficulty || 'Medium'}>
                  {['Easy', 'Medium', 'Hard', 'Unrated'].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row">
              <label>
                Topic / Tag
                <input
                  name="topic"
                  maxLength={80}
                  defaultValue={initial.topic}
                  placeholder="e.g. Dynamic Programming, Two Pointers"
                />
              </label>
              <label>
                Problem URL
                <input
                  name="url"
                  type="url"
                  pattern="https://.*"
                  defaultValue={initial.url}
                  placeholder="https://leetcode.com/problems/..."
                />
              </label>
            </div>

            {/* Streamlined Single Status & Date selector */}
            <div className="checkbox-field">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={isCompleted}
                  onChange={(e) => setIsCompleted(e.target.checked)}
                />
                <span>Problem completed</span>
              </label>
            </div>

            {isCompleted ? (
              <label>
                Date completed
                <input
                  type="date"
                  name="completedDate"
                  max={dayKey()}
                  defaultValue={initial.completed || dayKey()}
                />
              </label>
            ) : (
              <label>
                Target due date (optional)
                <input type="date" name="dueDate" defaultValue={initial.due} />
              </label>
            )}
          </>
        )}

        {kind === 'note' && (
          <>
            <label>
              Title
              <input
                name="title"
                autoFocus
                required
                maxLength={200}
                defaultValue={initial.title}
                placeholder="Give your note a title"
              />
            </label>
            <label>
              Topic
              <input
                name="topic"
                maxLength={80}
                defaultValue={initial.topic}
                placeholder="e.g. System Design, Sliding Window"
              />
            </label>
            <label>
              Note body
              <textarea
                name="body"
                rows={10}
                maxLength={100000}
                defaultValue={initial.body}
                placeholder="Key takeaways, time complexity analysis, or code snippets…"
              />
            </label>
          </>
        )}

        {kind === 'profile' && (
          <>
            <div style={{ marginBottom: '14px' }}>
              <p className="form-help" style={{ margin: 0 }}>
                Enter your {initial.platform} public handle. Solved counts, contest ratings, and badges sync automatically.
              </p>
            </div>
            <label>
              {initial.platform} Username / Handle
              <input
                name="username"
                autoFocus
                required
                pattern="[a-zA-Z0-9_.-]+"
                maxLength={40}
                defaultValue={initial.username}
                placeholder="e.g. username"
              />
            </label>
          </>
        )}

        {kind === 'settings' && (
          <>
            <label>
              Weekly practice target (problems/week)
              <input
                name="weeklyGoal"
                autoFocus
                required
                type="number"
                min={1}
                max={500}
                defaultValue={initial.weeklyGoal || 7}
              />
            </label>
            <p className="form-help">Resets every Monday. Completed problems in your log count toward this goal.</p>
          </>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <button type="button" className="secondary" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
