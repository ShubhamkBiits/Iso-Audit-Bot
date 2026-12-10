import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileSpreadsheet } from 'lucide-react';
import { Badge, Card, Empty, PageTitle, SectionHeading, Stat } from '../../components/ui';
import { workspace, type Finding, type FindingType } from '../../services/workspaceStore';

const findingTypes: FindingType[] = ['conformity', 'major_nonconformity', 'minor_nonconformity', 'observation'];
const toCsv = (rows: string[][]) => rows.map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
function download(name: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

export default function Reports() {
  const [data, setData] = useState(() => workspace.get());
  const [params] = useSearchParams();
  const [auditId, setAuditId] = useState(params.get('audit') || '');
  useEffect(() => { const refresh = () => setData(workspace.get()); refresh(); return workspace.subscribe(refresh); }, []);
  const audit = data.audits.find(a => a.id === auditId) || data.audits[0];
  const selectedId = auditId || audit?.id || '';
  const findings = data.findings.filter(f => f.auditId === selectedId);
  const assessments = data.assessments.filter(a => a.auditId === selectedId);
  const docs = data.documents.filter(d => d.auditId === selectedId);
  const counts = findingTypes.map(type => ({ type, count: findings.filter(f => f.type === type).length }));

  function exportAudits() {
    download('iso-audit-register.csv', toCsv([
      ['Audit ID', 'Name', 'Criteria', 'Audit type', 'Sites', 'Processes', 'Period start', 'Period end', 'Status', 'Created'],
      ...data.audits.map(a => [a.id, a.name, a.standards.join('; '), a.type, a.sites.join('; '), a.processes.join('; '), a.periodStart, a.periodEnd, a.status, a.createdAt]),
    ]));
  }
  function exportFindings() {
    download('iso-audit-findings.csv', toCsv([
      ['Finding ID', 'Audit ID', 'Criteria edition ID', 'Standard / edition', 'Clause', 'Title', 'Finding type', 'Requirement', 'Evidence', 'Gap', 'Recommendation', 'Confidence', 'Review state', 'Reviewer history'],
      ...findings.map((f: Finding) => [f.id, f.auditId, f.standardEditionId, f.standard, f.clause, f.title, data.org.gradeLabels[f.type], f.requirement, f.evidenceText, f.gap, f.recommendation, `${Math.round(f.confidence * 100)}%`, f.review, f.reviews.map(r => `${r.reviewer}: ${r.decision} (${r.at}) ${r.comment}`).join(' | ')]),
    ]));
  }
  return <>
    <PageTitle title="Audit reports & exports" subtitle="Review audit scope, criteria, findings and a transparent conclusion before exporting." />
    <Card>
      <SectionHeading title="Select audit" />
      <label className="form-field">Audit<select value={selectedId} onChange={e => setAuditId(e.target.value)}><option value="">Select audit</option>{data.audits.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      {!audit && <Empty title="No audit selected" detail="Create an audit to generate a report preview." />}
    </Card>
    {audit && <>
      <Card><SectionHeading title="Audit report preview" detail={`${audit.id} · ${audit.type}`} /><h3>{audit.name}</h3><p><b>Criteria:</b> {audit.standards.join(', ') || 'Not specified'}</p><p><b>Sites:</b> {audit.sites.join(', ') || 'Not specified'}</p><p><b>Processes:</b> {audit.processes.join(', ') || 'Not specified'}</p><p><b>Audit period:</b> {audit.periodStart || 'Not specified'} to {audit.periodEnd || 'Not specified'}</p><p><b>Evidence records:</b> {docs.length}</p><p><b>Control assessments:</b> {assessments.length}</p></Card>
      <Card><SectionHeading title="Findings by type" /><div className="stats-grid">{counts.map(x => <Stat key={x.type} label={data.org.gradeLabels[x.type]} value={x.count} />)}</div></Card>
      <Card><SectionHeading title="Audit conclusion" /><p>{assessments.length === 0 ? 'Conclusion unavailable: no control assessments have been recorded.' : assessments.some(a => a.status === 'Not assessed') ? 'Conclusion pending: one or more controls remain not assessed.' : findings.some(f => f.review === 'pending') ? 'Conclusion pending: one or more findings are awaiting reviewer decision.' : 'Review data is recorded. A certification or overall conformity conclusion must be made by the responsible auditor; this frontend does not automatically declare compliance.'}</p></Card>
    </>}
    <Card><SectionHeading title="Exports" detail="The findings export includes the criteria edition and review history." /><div className="button-row"><button className="btn primary" disabled={!data.audits.length} onClick={exportAudits}><Download size={15} /> Export audit register CSV</button><button className="btn secondary" disabled={!findings.length} onClick={exportFindings}><FileSpreadsheet size={15} /> Export selected audit findings CSV</button></div></Card>
  </>;
}
