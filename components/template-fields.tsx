import { templateLanguages, templateStatuses, type CodingTemplate } from '../lib/models';

export default function TemplateFields({initial}: {initial: Partial<CodingTemplate>}) {
  return <>
    <label>Template title
      <input name="title" autoFocus required maxLength={200} defaultValue={initial.title} placeholder="e.g. Binary search on an answer" />
    </label>
    <div className="form-row">
      <label>DSA topic
        <input name="topic" required maxLength={80} defaultValue={initial.topic} placeholder="e.g. Binary search, Graphs, DP" />
      </label>
      <label>Language
        <select name="language" defaultValue={initial.language || 'C++'}>{templateLanguages.map(language => <option key={language}>{language}</option>)}</select>
      </label>
    </div>
    <label>Learning status
      <select name="status" defaultValue={initial.status || 'To learn'}>{templateStatuses.map(status => <option key={status}>{status}</option>)}</select>
    </label>
    <label>Template code
      <textarea className="template-code-input" name="code" required rows={12} maxLength={100000} defaultValue={initial.code} spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="Paste your reusable C++ code here…" />
    </label>
    <label>Explanation & learning notes
      <textarea name="explanation" rows={4} maxLength={20000} defaultValue={initial.explanation} placeholder="When to use this pattern, the invariant, edge cases, and what you still need to practice." />
    </label>
    <div className="form-row">
      <label>Time complexity<input name="timeComplexity" maxLength={100} defaultValue={initial.timeComplexity} placeholder="e.g. O(log n)" /></label>
      <label>Space complexity<input name="spaceComplexity" maxLength={100} defaultValue={initial.spaceComplexity} placeholder="e.g. O(1)" /></label>
    </div>
    <label>Learning resource or practice link
      <input name="referenceUrl" type="url" pattern="https://.*" maxLength={2000} defaultValue={initial.referenceUrl} placeholder="https://…" />
    </label>
    <p className="form-help">Your code is saved as text, with its indentation preserved. Learning status is separate from your problem-solving streak.</p>
  </>;
}
