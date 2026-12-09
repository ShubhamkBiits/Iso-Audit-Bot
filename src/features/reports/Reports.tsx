import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Plus } from 'lucide-react';
import { Card, PageTitle, Badge, SectionHeading } from '../../components/ui';
import { audits } from '../../api/mockData';
import { useAuth } from '../../auth/AuthProvider';

export interface ReportRow {
  id: string;
  audit: string;
  format: string;
  date: string;
  status: string;
}

export default function Reports() {
  const { can } = useAuth();
  const [selectedAuditId, setSelectedAuditId] = useState<string>(audits[0]?.id ?? '');
  const [format, setFormat] = useState('pdf');
  const [rows, setRows] = useState<ReportRow[]>([]);

  useEffect(() => {
    if (!selectedAuditId && audits.length > 0) {
      setSelectedAuditId(audits[0].id);
    }
  }, [selectedAuditId]);

  const handleGenerate = () => {
    if (!selectedAuditId) return;
    setRows((p) => [
      {
        id: `RPT-${String(p.length + 1).padStart(3, '0')}`,
        audit: selectedAuditId,
        format: format.toUpperCase(),
        date: new Date().toISOString().slice(0, 10),
        status: 'Preparing',
      },
      ...p,
    ]);
  };

  return (
    <>
      <PageTitle
        title="Reports & exports"
        subtitle="Generate audit reports and access previously prepared exports."
        action={
          can('reports:export') ? (
            <button className="btn primary" onClick={handleGenerate} disabled={!selectedAuditId}>
              <Plus size={16} /> Generate report
            </button>
          ) : null
        }
      />
      <Card>
        <SectionHeading title="New report" detail="Choose the audit and export format." />
        <div className="report-form">
          <label className="form-field">
            Audit
            <select
              value={selectedAuditId}
              onChange={(e) => setSelectedAuditId(e.target.value)}
              disabled={audits.length === 0}
            >
              {audits.length > 0 ? (
                audits.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} · {a.standard} {a.edition}
                  </option>
                ))
              ) : (
                <option value="">No audits available</option>
              )}
            </select>
          </label>
          <label className="form-field">
            Format
            <select value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="pdf">PDF report</option>
              <option value="xlsx">Excel workbook</option>
            </select>
          </label>
        </div>
        <p className="muted">
          In production, report generation is queued and status is polled until a short-lived download link is
          available.
        </p>
      </Card>
      <Card>
        <SectionHeading title="Report history" detail="Generated files for this organisation." />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Audit</th>
                <th>Format</th>
                <th>Created</th>
                <th>Status</th>
                <th>Download</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <b>{r.id}</b>
                    </td>
                    <td>{r.audit}</td>
                    <td>
                      <span className="doc-cell">
                        {r.format === 'PDF' ? <FileText size={17} /> : <FileSpreadsheet size={17} />} {r.format}
                      </span>
                    </td>
                    <td>{r.date}</td>
                    <td>
                      <Badge tone={r.status === 'Ready' ? 'success' : 'warning'}>{r.status}</Badge>
                    </td>
                    <td>
                      <button className="icon-button" title="Download report">
                        <Download size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>No reports generated yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}