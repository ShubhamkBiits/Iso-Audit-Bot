import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, FolderUp, Trash2 } from 'lucide-react';
import { Card, PageTitle, SectionHeading } from '../../components/ui';
import { useStandardsLibrary } from '../standards/standardsStore';
import { workspace, type AuditType } from '../../services/workspaceStore';
import { useAuth } from '../../auth/AuthProvider';

const fmt = (n: number) => n >= 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

export default function Upload() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const existingAuditId = params.get('audit') || '';
  const { can } = useAuth();
  const library = useStandardsLibrary();
  const [name, setName] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [type, setType] = useState<AuditType>('readiness');
  const [sites, setSites] = useState('');
  const [processes, setProcesses] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [error, setError] = useState('');
  const editions = useMemo(() => library.flatMap(s => s.editions.filter(e => e.kb === 'ready').map(e => ({ id: e.id, label: `${s.code} ${e.label}` }))), [library]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setFiles(prev => {
      const map = new Map(prev.map(f => [`${f.name}:${f.size}`, f]));
      Array.from(list).forEach(f => map.set(`${f.name}:${f.size}`, f));
      return [...map.values()];
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (!can('documents:write') || (!existingAuditId && !can('audits:create'))) { setError('You do not have permission to create an audit and attach evidence.'); return; }
    if (!existingAuditId && !name.trim()) { setError('Enter an audit name.'); return; }
    if (!existingAuditId && !selected.length) { setError('Select at least one imported standard edition.'); return; }
    if (!existingAuditId && type === 'transition' && (!selected.includes('iso-9001-2015') || !selected.includes('iso-9001-2026'))) { setError('A transition audit requires both ISO 9001:2015 and ISO 9001:2026 editions to be imported and selected.'); return; }
    if (!files.length) { setError('Attach at least one evidence file.'); return; }
    if (periodStart && periodEnd && periodStart > periodEnd) { setError('Audit period end must be on or after the start date.'); return; }
    try {
      const existing = existingAuditId ? workspace.get().audits.find(a => a.id === existingAuditId) : undefined;
      if (existingAuditId && !existing) { setError('The selected audit could not be found.'); return; }
      const standards = selected.map(id => {
        const found = library.flatMap(s => s.editions.map(ed => ({ s, ed }))).find(x => x.ed.id === id);
        return found ? `${found.s.code}:${found.ed.label}` : id;
      });
      const audit = existing || workspace.createAudit({
        name: name.trim(), standardEditionIds: selected, standards, type,
        sites: sites.split(',').map(x => x.trim()).filter(Boolean),
        processes: processes.split(',').map(x => x.trim()).filter(Boolean), periodStart, periodEnd,
      });
      workspace.addDocuments(audit.id, files);
      navigate(`/audits/${audit.id}`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save audit.'); }
  }

  return <>
    <PageTitle title={existingAuditId ? 'Add evidence to audit' : 'Create audit'} subtitle="Define the audit scope and attach evidence documents." />
    <form onSubmit={submit}>
      <div className="two-col" style={{ alignItems: 'start' }}>
        <Card>
          <SectionHeading title="1. Evidence files" detail="Files are recorded as local metadata only. File contents are not uploaded in frontend-only mode." />
          <label className="upload-drop"><FolderUp size={25} /><b>Choose evidence files</b><small>PDF, DOCX, XLSX, CSV, TXT, ZIP</small>
            <input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" onChange={e => addFiles(e.target.files)} />
          </label>
          {files.map((f, i) => <div className="file-row" key={`${f.name}-${f.size}`}><FileText size={16} /><span>{f.name} · {fmt(f.size)}</span><button type="button" className="icon-button" onClick={() => setFiles(p => p.filter((_, j) => i !== j))}><Trash2 size={15} /></button></div>)}
        </Card>
        <Card>
          <SectionHeading title="2. Audit setup" detail="Only editions registered as imported in Standards Library can be selected." />
          {!existingAuditId && <>
            <label className="form-field">Audit name<input value={name} onChange={e => setName(e.target.value)} placeholder="Audit name" /></label>
            <label className="form-field">Standards and imported editions<select multiple value={selected} onChange={e => setSelected(Array.from(e.target.selectedOptions).map(o => o.value))} size={Math.min(5, Math.max(2, editions.length))}>{editions.map(ed => <option key={ed.id} value={ed.id}>{ed.label}</option>)}</select></label>
            {!editions.length && <p className="muted">No editions imported. Import a licensed edition in Standards Library first.</p>}
            <label className="form-field">Audit type<select value={type} onChange={e => setType(e.target.value as AuditType)}><option value="readiness">Readiness</option><option value="gap">Gap assessment</option><option value="conformity">Conformity audit</option><option value="transition">ISO 9001:2015 → 2026 transition audit</option></select></label>
            <label className="form-field">Sites (comma-separated)<input value={sites} onChange={e => setSites(e.target.value)} placeholder="Sites in scope" /></label>
            <label className="form-field">Processes (comma-separated)<input value={processes} onChange={e => setProcesses(e.target.value)} placeholder="Processes in scope" /></label>
            <div className="two-col"><label className="form-field">Period start<input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} /></label><label className="form-field">Period end<input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} /></label></div>
          </>}
          {existingAuditId && <p className="muted">Selected audit: {workspace.get().audits.find(a => a.id === existingAuditId)?.name || 'Not found'}</p>}
          {error && <p role="alert" className="error-message">{error}</p>}
          <button className="btn primary" type="submit" disabled={!can('documents:write') || (!existingAuditId && !can('audits:create'))}>{existingAuditId ? 'Attach documents to audit' : 'Create audit and attach documents'}</button>
        </Card>
      </div>
    </form>
  </>;
}
