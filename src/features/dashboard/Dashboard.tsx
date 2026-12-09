import { useState } from 'react';
import { ArrowUpRight, Clock3, FileWarning, ShieldCheck, Target } from 'lucide-react';
import { audits, findings, standards } from '../../api/mockData';
import { Card, PageTitle, Stat, Badge, SectionHeading } from '../../components/ui';

export default function Dashboard() {
  const [tab, setTab] = useState('Combined');

  const currentAudit = audits[0] ?? null;
  const score = currentAudit?.score ?? 0;
  const scoreDelta = currentAudit ? score - currentAudit.previous : 0;
  const majorFindingsCount = findings.filter((f) => f.severity === 'major').length;
  const pendingFindings = findings.filter((f) => f.review === 'pending');
  const openActionsCount = 0;
  const assessedClauses = 0;
  const totalClauses = 0;
  const coveragePercent = totalClauses > 0 ? Math.round((assessedClauses / totalClauses) * 1000) / 10 : 0;

  const complianceCounts = {
    conformity: 0,
    partial: 0,
    missing: 0,
    notApplicable: 0,
  };

  const domainCoverage: { label: string; value: number }[] = [];

  return (
    <>
      <PageTitle
        title="Audit overview"
        subtitle="Monitor compliance posture, audit activity and improvement priorities."
        action={
          <button className="btn primary" onClick={() => location.assign('/upload')}>
            Start new audit <ArrowUpRight size={16} />
          </button>
        }
      />

      {currentAudit ? (
        <div className="welcome-strip">
          <div>
            <span className="eyebrow">CURRENT AUDIT · {currentAudit.id}</span>
            <h2>{currentAudit.name}</h2>
            <p>
              {currentAudit.standard} · Edition {currentAudit.edition} · Completed {currentAudit.date}
            </p>
          </div>
          <Badge tone="success">Completed</Badge>
        </div>
      ) : (
        <div className="welcome-strip">
          <div>
            <span className="eyebrow">CURRENT AUDIT · NONE</span>
            <h2>No active audit</h2>
            <p>Connect or sync with the backend, or start a new audit to view results.</p>
          </div>
          <Badge tone="info">Empty</Badge>
        </div>
      )}

      <div className="stats-grid">
        <Stat
          label="Overall compliance"
          value={`${score}%`}
          change={
            currentAudit
              ? `${scoreDelta >= 0 ? '↑' : '↓'} ${Math.abs(scoreDelta)} points vs previous audit`
              : 'No audit data synced'
          }
          icon={<ShieldCheck />}
        />
        <Stat
          label="Major findings"
          value={majorFindingsCount}
          change={majorFindingsCount > 0 ? 'Requires priority action' : 'No findings'}
          icon={<FileWarning />}
        />
        <Stat
          label="Open actions"
          value={openActionsCount}
          change={openActionsCount > 0 ? 'Open remediation items' : 'No open actions'}
          icon={<Clock3 />}
        />
        <Stat
          label="Clauses assessed"
          value={`${assessedClauses} / ${totalClauses}`}
          change={`${coveragePercent}% coverage`}
          icon={<Target />}
        />
      </div>

      <div className="dashboard-grid">
        <Card>
          <SectionHeading title="Compliance by standard" detail="Select a standard to inspect its coverage." />
          <div className="tabs">
            <button className={tab === 'Combined' ? 'selected' : ''} onClick={() => setTab('Combined')}>
              Combined
            </button>
            {standards.slice(0, 3).map((s) => (
              <button
                className={tab === s.code ? 'selected' : ''}
                key={s.code}
                onClick={() => setTab(s.code)}
              >
                {s.code}
              </button>
            ))}
          </div>

          <div className="score-layout">
            <div className="score-ring" style={{ '--score': `${score}%` } as React.CSSProperties}>
              <div>
                <b>{score}%</b>
                <small>Compliance</small>
              </div>
            </div>
            <div className="score-legend">
              <div>
                <i className="dot green" /> Conformity <b>{complianceCounts.conformity}</b>
              </div>
              <div>
                <i className="dot amber" /> Partial <b>{complianceCounts.partial}</b>
              </div>
              <div>
                <i className="dot red" /> Missing <b>{complianceCounts.missing}</b>
              </div>
              <div>
                <i className="dot gray" /> Not applicable <b>{complianceCounts.notApplicable}</b>
              </div>
            </div>
          </div>

          {domainCoverage.length > 0 ? (
            <div className="coverage-list">
              {domainCoverage.map((item) => (
                <div className="coverage-row" key={item.label}>
                  <span>{item.label}</span>
                  <div className="bar">
                    <i style={{ width: `${item.value}%` }} />
                  </div>
                  <b>{item.value}%</b>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">No coverage breakdown available yet.</p>
          )}
        </Card>

        <Card>
          <SectionHeading
            title="Priority findings"
            detail="Items requiring attention."
            action={
              <a href="/gaps" className="text-link">
                View all
              </a>
            }
          />
          {pendingFindings.length > 0 ? (
            pendingFindings.map((f) => (
              <div className="priority-item" key={f.id}>
                <div className={`priority-mark ${f.severity}`} />
                <div className="priority-copy">
                  <b>{f.title}</b>
                  <small>
                    {f.clause} · {f.standard}
                  </small>
                </div>
                <Badge tone={f.severity === 'major' ? 'danger' : f.severity === 'minor' ? 'warning' : 'info'}>
                  {f.severity}
                </Badge>
              </div>
            ))
          ) : (
            <p className="empty-state">No priority findings.</p>
          )}
        </Card>
      </div>

      <Card className="recent-card">
        <SectionHeading title="Recent audits" detail="Your organisation's latest audit activity." />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Audit</th>
                <th>Standard</th>
                <th>Edition</th>
                <th>Score</th>
                <th>Previous</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {audits.length > 0 ? (
                audits.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <b>{a.name}</b>
                      <small className="table-sub">{a.id}</small>
                    </td>
                    <td>{a.standard}</td>
                    <td>{a.edition}</td>
                    <td>
                      <b>{a.score}%</b>
                    </td>
                    <td>{a.previous}%</td>
                    <td>
                      <Badge tone="success">Completed</Badge>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>No audits available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}