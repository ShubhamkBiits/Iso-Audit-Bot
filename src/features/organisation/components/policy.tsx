import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, FileText, Plus, Trash2, X } from 'lucide-react';
import { Badge, Card, SectionHeading } from '../../../components/ui';

export type PolicyStatus = 'Approved' | 'Review due';

export interface PolicyItem {
  id: string;
  name: string;
  owner: string;
  lastReviewed: string;
  status: PolicyStatus;
}

const STORAGE_KEY = 'iso_audit_org_policies_v1';

function loadPoliciesFromStorage(): PolicyItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface PoliciesSectionProps {
  canEdit: boolean;
}

export default function PoliciesSection({ canEdit }: PoliciesSectionProps) {
  const [policies, setPolicies] = useState<PolicyItem[]>(loadPoliciesFromStorage);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [lastReviewed, setLastReviewed] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<PolicyStatus>('Approved');
  const [pendingRemoval, setPendingRemoval] = useState<PolicyItem | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(policies));
    } catch {
      // Ignore storage quota or private-mode write errors
    }
  }, [policies]);

  useEffect(() => {
    if (!pendingRemoval) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingRemoval(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingRemoval]);

  const resetForm = () => {
    setName('');
    setOwner('');
    setLastReviewed(new Date().toISOString().slice(0, 10));
    setStatus('Approved');
  };

  const handleAddPolicy = (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    const cleanName = name.trim();
    const cleanOwner = owner.trim();
    if (!cleanName || !cleanOwner) return;

    const newPolicy: PolicyItem = {
      id: `pol-${Date.now()}`,
      name: cleanName,
      owner: cleanOwner,
      lastReviewed: lastReviewed || new Date().toISOString().slice(0, 10),
      status,
    };

    setPolicies((prev) => [newPolicy, ...prev]);
    resetForm();
    setShowForm(false);
  };

  const handleConfirmRemove = () => {
    if (!pendingRemoval) return;
    setPolicies((prev) => prev.filter((item) => item.id !== pendingRemoval.id));
    setPendingRemoval(null);
  };

  const removeModal =
    pendingRemoval && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-policy-title"
            onClick={() => setPendingRemoval(null)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              backgroundColor: 'rgba(15, 23, 42, 0.45)',
            }}
          >
            <div
              className="version-panel"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: 440,
                margin: 0,
                boxShadow: '0 20px 45px rgba(15, 23, 42, 0.22)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={18} style={{ flexShrink: 0, color: '#dc2626' }} />
                  <div>
                    <h3 id="remove-policy-title" style={{ margin: 0, fontSize: 16 }}>
                      Remove {pendingRemoval.name}?
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.8 }}>
                      This policy will be removed from the organisation policy register.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Close confirmation modal"
                  onClick={() => setPendingRemoval(null)}
                >
                  <X size={15} />
                </button>
              </div>

              <div className="info-box" style={{ marginTop: 14, marginBottom: 16 }}>
                <FileText size={16} />
                <span>
                  Owner: {pendingRemoval.owner} · Last reviewed: {pendingRemoval.lastReviewed}
                </span>
              </div>

              <div className="actions" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn secondary" onClick={() => setPendingRemoval(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={handleConfirmRemove}
                  style={{ backgroundColor: '#dc2626', borderColor: '#dc2626', color: '#ffffff' }}
                >
                  <Trash2 size={15} /> Remove policy
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <Card>
        <SectionHeading
          title="Policies"
          detail="Policy register and operational status."
          action={
            canEdit ? (
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowForm((prev) => !prev)}
              >
                {showForm ? <X size={15} /> : <Plus size={15} />}
                <span>{showForm ? 'Close' : 'Add policy'}</span>
              </button>
            ) : null
          }
        />

        {showForm && canEdit && (
          <form onSubmit={handleAddPolicy} className="version-panel" style={{ marginTop: 0, marginBottom: 14 }}>
            <div className="two-col">
              <label className="form-field">
                Policy name
                <input
                  type="text"
                  placeholder="e.g. Incident Response Policy"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>

              <label className="form-field">
                Owner
                <input
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="two-col">
              <label className="form-field">
                Last reviewed
                <input
                  type="date"
                  value={lastReviewed}
                  onChange={(e) => setLastReviewed(e.target.value)}
                  required
                />
              </label>

              <label className="form-field">
                Status
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PolicyStatus)}
                >
                  <option value="Approved">Approved</option>
                  <option value="Review due">Review due</option>
                </select>
              </label>
            </div>

            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn primary">
                <Plus size={15} /> Add policy
              </button>
            </div>
          </form>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Policy</th>
                <th>Owner</th>
                <th>Last reviewed</th>
                <th>Status</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {policies.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 5 : 4} style={{ textAlign: 'center', padding: '18px 12px' }}>
                    No policies registered yet. Click &ldquo;Add policy&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                policies.map((policy) => (
                  <tr key={policy.id}>
                    <td>
                      <b>{policy.name}</b>
                    </td>
                    <td>{policy.owner}</td>
                    <td>{policy.lastReviewed}</td>
                    <td>
                      <Badge tone={policy.status === 'Approved' ? 'success' : 'warning'}>
                        {policy.status}
                      </Badge>
                    </td>
                    {canEdit && (
                      <td>
                        <button
                          type="button"
                          className="icon-button danger-icon"
                          title={`Remove ${policy.name}`}
                          aria-label={`Remove ${policy.name}`}
                          onClick={() => setPendingRemoval(policy)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {removeModal}
    </>
  );
}