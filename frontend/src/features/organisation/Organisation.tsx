import { useState } from 'react';
import { Save, SlidersHorizontal } from 'lucide-react';
import { Card, PageTitle, SectionHeading, Badge } from '../../components/ui';
import { useAuth } from '../../auth/AuthProvider';
import PoliciesSection from './components/policy';

export default function Organisation() {
  const { can } = useAuth();
  const [saved, setSaved] = useState(false);
  const [review, setReview] = useState(true);
  const [onPrem, setOnPrem] = useState(true);
  const [threshold, setThreshold] = useState(75);

  return (
    <>
      <PageTitle
        title="Organisation settings"
        subtitle="Manage organisation profile, audit policies and analysis rules."
      />
      <div className="two-col">
        <Card>
          <SectionHeading title="Organisation profile" detail="Organisation identity and audit scope." />
          <label className="form-field">
            Organisation name
            <input defaultValue="Biits Technologies" disabled={!can('settings:write')} />
          </label>
          <label className="form-field">
            Industry
            <input defaultValue="Technology & professional services" disabled={!can('settings:write')} />
          </label>
          <label className="form-field">
            Audit scope
            <textarea
              rows={4}
              defaultValue="Design, development and support of enterprise software services, including supporting corporate functions."
              disabled={!can('settings:write')}
            />
          </label>
          <label className="form-field">
            Primary contact
            <input defaultValue="Alex Morgan · Compliance Lead" disabled={!can('settings:write')} />
          </label>
        </Card>

        <Card>
          <SectionHeading title="Analysis rules" detail="Controls applied to AI-assisted audit workflows." />
          <div className="setting-row">
            <div>
              <b>Human review required</b>
              <small>AI findings and edits remain drafts until reviewed.</small>
            </div>
            <input
              type="checkbox"
              checked={review}
              onChange={(e) => setReview(e.target.checked)}
              disabled={!can('settings:write')}
            />
          </div>
          <div className="setting-row">
            <div>
              <b>On-premises only</b>
              <small>Keep processing within the organisation's internal network.</small>
            </div>
            <input
              type="checkbox"
              checked={onPrem}
              onChange={(e) => setOnPrem(e.target.checked)}
              disabled={!can('settings:write')}
            />
          </div>
          <label className="form-field">
            Minimum confidence threshold <b>{threshold}%</b>
            <input
              type="range"
              min="50"
              max="99"
              value={threshold}
              onChange={(e) => setThreshold(+e.target.value)}
              disabled={!can('settings:write')}
            />
          </label>
          <div className="info-box">
            <SlidersHorizontal size={17} /> Scoring weights and enabled editions are controlled by the organisation policy service.
          </div>
          {can('settings:write') && (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setSaved(true);
                setTimeout(() => setSaved(false), 2500);
              }}
            >
              <Save size={16} /> Save settings
            </button>
          )}
          {saved && <Badge tone="success">Saved in local demo</Badge>}
        </Card>
      </div>

      <PoliciesSection canEdit={can('documents:write')} />
    </>
  );
}