import { useEffect, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';
import { findings, type FindingRecord } from '../../api/mockData';
import { Card, PageTitle, Badge, SectionHeading, Stat } from '../../components/ui';
import { useAuth } from '../../auth/AuthProvider';

export default function Gaps() {
  const { can } = useAuth();
  const [severity, setSeverity] = useState('all');
  const [review, setReview] = useState('all');
  const [rows, setRows] = useState<FindingRecord[]>(findings);
  const [active, setActive] = useState<string | null>(findings[0]?.id ?? null);
  const [comment, setComment] = useState('');

  const filtered = rows.filter(
    (x) => (severity === 'all' || x.severity === severity) && (review === 'all' || x.review === review)
  );

  useEffect(() => {
    if (filtered.length === 0) {
      if (active !== null) setActive(null);
      return;
    }
    if (!active || !filtered.some((x) => x.id === active)) {
      setActive(filtered[0].id);
    }
  }, [filtered, active]);

  const selected = rows.find((x) => x.id === active) ?? null;

  const decide = (value: 'accepted' | 'rejected') => {
    if (!selected) return;
    if (value === 'rejected' && !comment.trim()) {
      alert('Please add a review comment before rejecting.');
      return;
    }
    setRows((p) => p.map((f) => (f.id === selected.id ? { ...f, review: value } : f)));
    setComment('');
  };

  return (
    <>
      <PageTitle
        title="Gap report"
        subtitle="Review AI-detected findings, evidence and recommended corrective actions."
      />
      <div className="stats-grid compact">
        <Stat label="Total findings" value={rows.length} />
        <Stat label="Major" value={rows.filter((x) => x.severity === 'major').length} />
        <Stat label="Minor" value={rows.filter((x) => x.severity === 'minor').length} />
        <Stat label="Awaiting review" value={rows.filter((x) => x.review === 'pending').length} />
      </div>
      <div className="gap-layout">
        <Card>
          <SectionHeading title="Findings" detail={`${filtered.length} results`} />
          <div className="filter-row">
            <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
              <option value="all">All severities</option>
              <option value="major">Major</option>
              <option value="minor">Minor</option>
              <option value="observation">Observation</option>
            </select>
            <select value={review} onChange={(e) => setReview(e.target.value)}>
              <option value="all">All review states</option>
              <option value="pending">Needs review</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          {filtered.length > 0 ? (
            filtered.map((f) => (
              <button
                className={`finding-row ${active === f.id ? 'active' : ''}`}
                key={f.id}
                onClick={() => setActive(f.id)}
              >
                <div className={`priority-mark ${f.severity}`} />
                <div className="finding-row-copy">
                  <b>{f.title}</b>
                  <small>
                    {f.clause} · {f.standard}
                  </small>
                  <div className="finding-tags">
                    <Badge
                      tone={f.severity === 'major' ? 'danger' : f.severity === 'minor' ? 'warning' : 'info'}
                    >
                      {f.severity}
                    </Badge>
                    <Badge
                      tone={f.review === 'accepted' ? 'success' : f.review === 'rejected' ? 'danger' : 'warning'}
                    >
                      {f.review}
                    </Badge>
                  </div>
                </div>
              </button>
            ))
          ) : (
            <p className="empty-state">No findings available.</p>
          )}
        </Card>
        {selected ? (
          <Card className="finding-detail">
            <div className="detail-top">
              <div>
                <span className="eyebrow">
                  {selected.clause} · {selected.standard}
                </span>
                <h2>{selected.title}</h2>
              </div>
              <Badge tone="warning">AI draft</Badge>
            </div>
            <div className="detail-block">
              <h3>Requirement</h3>
              <p>{selected.requirement}</p>
            </div>
            <div className="detail-block">
              <h3>What the documents say</h3>
              <p>{selected.observed}</p>
            </div>
            <div className="detail-block">
              <h3>Evidence</h3>
              {selected.evidence.length ? (
                selected.evidence.map((e) => (
                  <div className="evidence" key={e.doc}>
                    <div>
                      <b>{e.doc}</b>
                      <small>
                        Page {e.page} · {e.verified ? 'Verified quote' : 'Needs verification'}
                      </small>
                    </div>
                    <p>“{e.quote}”</p>
                  </div>
                ))
              ) : (
                <div className="info-box">
                  <Search size={16} />
                  No evidence quote was found. Review the search trace and source documents before accepting.
                </div>
              )}
            </div>
            <div className="detail-block">
              <h3>Suggested corrective action</h3>
              <p>{selected.fix}</p>
              <div className="confidence">
                AI confidence <b>{Math.round(selected.confidence * 100)}%</b>
                {selected.confidence < 0.7 && <Badge tone="danger">Needs review</Badge>}
              </div>
            </div>
            {can('findings:review') && selected.review === 'pending' && (
              <div className="review-box">
                <label className="form-field">
                  Reviewer comment
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Required when rejecting; recommended for audit trail."
                  />
                </label>
                <div className="actions">
                  <button className="btn secondary" onClick={() => decide('rejected')}>
                    Reject finding
                  </button>
                  <button className="btn primary" onClick={() => decide('accepted')}>
                    Accept finding
                  </button>
                </div>
              </div>
            )}
            <div className="draft-note">
              <ShieldAlert size={16} /> AI-generated output is a draft. Human review is required before it becomes an
              accepted finding.
            </div>
          </Card>
        ) : (
          <Card>
            <p className="empty-state">No finding selected or available.</p>
          </Card>
        )}
      </div>
    </>
  );
}