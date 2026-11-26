'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type { HealthCheckReport } from '../lib/services/health';

interface WorkspaceToolsDialogProps {
  open: boolean;
  onClose: () => void;
  onRestored: () => Promise<void> | void;
  onNotify: (msg: string) => void;
}

export default function WorkspaceToolsDialog({
  open,
  onClose,
  onRestored,
  onNotify,
}: WorkspaceToolsDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [health, setHealth] = useState<HealthCheckReport | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(false);
  const [healthError, setHealthError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreFeedback, setRestoreFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      void fetchHealth();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function fetchHealth() {
    setLoadingHealth(true);
    setHealthError('');
    try {
      const res = await fetch('/api/health');
      const data = (await res.json()) as HealthCheckReport & { error?: string };
      if (!res.ok && !data.status) {
        throw new Error(data.error || 'Health check failed.');
      }
      setHealth(data);
    } catch (err) {
      setHealthError((err as Error).message);
    } finally {
      setLoadingHealth(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch('/api/backup');
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || 'Could not export workspace dossier.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `codefolio-dossier-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('Exported verified workspace dossier JSON.');
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  async function handleRestoreFile(file?: File) {
    if (!file) return;
    setRestoring(true);
    setRestoreFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Dossier verification failed.');
      }
      setRestoreFeedback({
        ok: true,
        text: data.message || 'Workspace dossier restored.',
      });
      await onRestored();
      onNotify(data.message || 'Workspace dossier restored.');
    } catch (err) {
      setRestoreFeedback({
        ok: false,
        text: (err as Error).message || 'Invalid JSON dossier file.',
      });
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      className="editor tools-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="tools-dialog-title"
    >
      <div className="dialog-head">
        <div>
          <span className="eyebrow">System &amp; portability</span>
          <h2 id="tools-dialog-title">Health telemetry &amp; backup</h2>
        </div>
        <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <div className="tools-section">
        <div className="tools-section-head">
          <h3>
            <Activity size={16} /> Live system status
          </h3>
          <button
            type="button"
            className="text-button"
            onClick={() => void fetchHealth()}
            disabled={loadingHealth}
          >
            <RefreshCw size={13} className={loadingHealth ? 'spinning' : ''} /> Refresh
          </button>
        </div>

        {healthError ? (
          <p className="form-error">{healthError}</p>
        ) : health ? (
          <div className="health-grid">
            <div className="health-cell">
              <span>Status</span>
              <strong className={`health-badge ${health.status}`}>
                <CheckCircle2 size={13} /> {health.status}
              </strong>
            </div>
            <div className="health-cell">
              <span>
                <Database size={12} /> Database
              </span>
              <strong className="tabular">
                {health.checks.database.status} · {health.checks.database.latencyMs}ms
              </strong>
            </div>
            <div className="health-cell">
              <span>
                <HardDrive size={12} /> Object storage
              </span>
              <strong>{health.checks.storage.status}</strong>
            </div>
            <div className="health-cell">
              <span>Connectors</span>
              <strong className="tabular">{health.checks.platformConnectors.available.length} ready</strong>
            </div>
          </div>
        ) : (
          <div className="health-skeleton" />
        )}
      </div>

      <div className="tools-section">
        <div className="tools-section-head">
          <h3>
            <ShieldCheck size={16} /> Portable dossier backup
          </h3>
        </div>
        <p className="form-help">
          Export your problems, notes, profiles, and settings as a SHA-256 verified JSON dossier, or restore an earlier export.
        </p>

        <div className="backup-actions-row">
          <button type="button" className="primary" onClick={handleExport} disabled={exporting}>
            <Download size={16} />
            {exporting ? 'Preparing dossier…' : 'Export dossier JSON'}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={restoring}
          >
            <Upload size={16} />
            {restoring ? 'Verifying & restoring…' : 'Restore from JSON'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void handleRestoreFile(e.target.files?.[0])}
          />
        </div>

        {restoreFeedback && (
          <p
            className={restoreFeedback.ok ? 'restore-success' : 'form-error'}
            role={restoreFeedback.ok ? 'status' : 'alert'}
          >
            {restoreFeedback.text}
          </p>
        )}
      </div>
    </dialog>
  );
}
