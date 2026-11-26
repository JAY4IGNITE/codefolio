'use client';
import { useState } from 'react';
import { Braces, Search, Plus, Copy, Pencil, Trash2, ExternalLink, BookOpen, Check } from 'lucide-react';
import { templateLanguages, templateStatuses, type CodingTemplate, type Entry } from '../lib/models';

type Props = {
  entries: Entry<CodingTemplate>[];
  busy: boolean;
  onAdd: () => void;
  onEdit: (entry: Entry<CodingTemplate>) => void;
  onDelete: (entry: Entry<CodingTemplate>) => void;
  onSave: (kind: string, data: CodingTemplate, id: string) => Promise<boolean>;
};

export default function Templates({entries, busy, onAdd, onEdit, onDelete, onSave}: Props) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('');
  const [status, setStatus] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const topics = [...new Set(entries.map(entry => entry.data.topic))].sort((a,b) => a.localeCompare(b));
  const filtered = entries.filter(({data}) =>
    (!topic || data.topic === topic) && (!language || data.language === language) && (!status || data.status === status) &&
    [data.title, data.topic, data.explanation, data.code].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
  );
  const selected = filtered.find(entry => entry.id === selectedId) || filtered[0];
  const confident = entries.filter(entry => entry.data.status === 'Confident').length;
  const practicing = entries.filter(entry => entry.data.status === 'Practicing').length;

  function clearFilters() { setQuery(''); setTopic(''); setLanguage(''); setStatus(''); setCopyMessage(''); }
  async function copyCode() {
    if (!selected) return;
    try { await navigator.clipboard.writeText(selected.data.code); setCopyMessage('Code copied.'); }
    catch { setCopyMessage('Copy is unavailable. Select the code below and copy it manually.'); }
  }

  return <div className="templates-view">
    <div className="template-summary" aria-label="DSA learning progress">
      <div><Braces size={18}/><strong>{entries.length}</strong><span>saved templates</span></div>
      <div><BookOpen size={18}/><strong>{practicing}</strong><span>practicing</span></div>
      <div><Check size={18}/><strong>{confident}</strong><span>confident</span></div>
    </div>
    {entries.length === 0 ? <section className="panel template-welcome">
      <span className="template-empty-icon"><Braces size={30}/></span>
      <h2>Build your own DSA playbook</h2>
      <p>Save the patterns you’re learning, from two pointers to graph traversal. Keep the code, the reasoning, and your next practice steps together.</p>
      <button className="secondary" onClick={onAdd}><Plus size={17}/> Add your first template</button>
      <div className="template-topic-hints" aria-label="Example DSA topics">{['Binary search','Sliding window','Trees & graphs','Dynamic programming'].map(label => <span key={label}>{label}</span>)}</div>
    </section> : <>
      <div className="template-filters">
        <label className="template-filter-search">Search templates
          <span className="search-box"><Search size={17}/><input value={query} onChange={event=>{setQuery(event.target.value);setCopyMessage('');}} placeholder="Search code, topics, or notes…" /></span>
        </label>
        <label>Topic<select value={topic} onChange={event=>setTopic(event.target.value)}><option value="">All topics</option>{topics.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Language<select value={language} onChange={event=>setLanguage(event.target.value)}><option value="">All languages</option>{templateLanguages.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Status<select value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option>{templateStatuses.map(value=><option key={value}>{value}</option>)}</select></label>
      </div>
      <p className="template-result-count" role="status">{filtered.length} of {entries.length} templates</p>
      {selected ? <div className="template-layout">
        <div className="template-list" aria-label="Saved templates">
          {filtered.map(entry => <button key={entry.id} className={`template-list-item ${selected.id===entry.id?'selected':''}`} aria-pressed={selected.id===entry.id} onClick={()=>{setSelectedId(entry.id);setCopyMessage('');}}>
            <span className="template-item-topic">{entry.data.topic} <span>{entry.data.language}</span></span>
            <strong>{entry.data.title}</strong>
            <span className="template-status">{entry.data.status}</span>
          </button>)}
        </div>
        <article className="panel template-detail" key={selected.id}>
          <div className="template-detail-heading">
            <div><span className="eyebrow">{selected.data.topic} · {selected.data.language}</span><h2>{selected.data.title}</h2></div>
            <div className="template-actions">
              <button className="secondary" disabled={busy} onClick={()=>onEdit(selected)}><Pencil size={15}/> Edit template</button>
              <button className="icon-button" disabled={busy} aria-label={`Delete ${selected.data.title}`} onClick={()=>onDelete(selected)}><Trash2 size={17}/></button>
            </div>
          </div>
          <div className="template-learning-row">
            <label>Learning status<select value={selected.data.status} disabled={busy} onChange={event=>void onSave('template',{...selected.data,status:event.target.value as CodingTemplate['status']},selected.id)}>{templateStatuses.map(value=><option key={value}>{value}</option>)}</select></label>
            <dl className="template-complexity"><div><dt>Time</dt><dd>{selected.data.timeComplexity||'Not added'}</dd></div><div><dt>Space</dt><dd>{selected.data.spaceComplexity||'Not added'}</dd></div></dl>
          </div>
          <div className="template-code-frame">
            <div className="template-code-header">
              <span>{selected.data.language} · template</span>
              <div className="template-code-header-actions">
                {copyMessage && <span className="template-copy-message" role="status">{copyMessage}</span>}
                <button className="text-button" onClick={copyCode}><Copy size={14}/> Copy code</button>
              </div>
            </div>
            <pre className="template-code" tabIndex={0} aria-label={`${selected.data.title} code`}><code>{selected.data.code}</code></pre>
          </div>
          <section className="template-explanation"><h3>Explanation & learning notes</h3><p>{selected.data.explanation||'Add when to use this pattern, its edge cases, and what you want to practice next.'}</p></section>
          <footer className="template-detail-footer"><span>Updated {new Date(selected.updatedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})}</span>{selected.data.referenceUrl&&<a href={selected.data.referenceUrl} target="_blank" rel="noreferrer">Open learning resource <ExternalLink size={14}/></a>}</footer>
        </article>
      </div> : <section className="panel template-welcome"><Search size={28}/><h2>No matching templates</h2><p>Try a different topic, language, status, or search.</p><button className="secondary" onClick={clearFilters}>Clear filters</button></section>}
    </>}
  </div>;
}
