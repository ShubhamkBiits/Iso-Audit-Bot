import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, BookOpen, Database, DownloadCloud, Trash2, X } from 'lucide-react';
import { Badge, Card, Empty, PageTitle, SectionHeading } from '../../components/ui';
import { useAuth } from '../../auth/AuthProvider';
import { importStandard, removeEdition, useStandardsLibrary, type EditionStatus } from '../standards/standardsStore';

// Catalogue of ISO families to pick from when importing. Choose "Other" for anything else.
const FAMILIES = [
  { code: 'ISO/IEC 27001', name: 'Information security management' },
  { code: 'ISO 9001', name: 'Quality management' },
  { code: 'ISO/IEC 42001', name: 'Artificial intelligence management systems' },
  { code: 'ISO 14001', name: 'Environmental management' },
  { code: 'ISO 45001', name: 'Occupational health and safety' },
  { code: 'ISO/IEC 27701', name: 'Privacy information management' },
];

const formatSize = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

interface PendingRemoval {
  standardCode: string;
  editionId: string;
  editionLabel: string;
  fileName: string;
  fileSize: number;
}

export default function Standards() {
  const { can } = useAuth();
  const canImport = can('standards:import');
  const library = useStandardsLibrary();

  const [open, setOpen] = useState(false);
  const [family, setFamily] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [label, setLabel] = useState('');
  const [status, setStatus] = useState<EditionStatus>('current');
  const [file, setFile] = useState<File | null>(null);
  const [licensed, setLicensed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(null);

  useEffect(() => {
    if (!pendingRemoval) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingRemoval(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingRemoval]);

  const resetForm = () => {
    setFamily('');
    setCode('');
    setName('');
    setLabel('');
    setStatus('current');
    setFile(null);
    setLicensed(false);
    setError(null);
  };

  const pickFamily = (value: string) => {
    setFamily(value);
    const preset = FAMILIES.find((f) => f.code === value);
    if (preset) {
      setCode(preset.code);
      setName(preset.name);
    } else {
      setCode('');
      setName('');
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!file) {
      setError('Attach the licensed standard file.');
      return;
    }
    if (!licensed) {
      setError('Confirm that your organisation holds a licence for this content.');
      return;
    }
    const res = importStandard({ code, name, label, status, fileName: file.name, fileSize: file.size });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(`${code.trim()} edition ${label.trim()} imported.`);
    resetForm();
    setOpen(false);
  };

  const confirmRemove = () => {
    if (!pendingRemoval) return;
    removeEdition(pendingRemoval.standardCode, pendingRemoval.editionId);
    setNotice(`Removed ${pendingRemoval.standardCode} edition ${pendingRemoval.editionLabel}.`);
    setPendingRemoval(null);
  };

  const modalNode =
    pendingRemoval && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-edition-title"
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
                    <h3 id="remove-edition-title" style={{ margin: 0, fontSize: 16 }}>
                      Remove {pendingRemoval.standardCode} edition {pendingRemoval.editionLabel}?
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.8 }}>
                      This edition will be removed from the local library and become unavailable in audit configuration.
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
                <Database size={16} />
                <span>
                  {pendingRemoval.fileName} ({formatSize(pendingRemoval.fileSize)})
                </span>
              </div>

              <div className="actions" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn secondary" onClick={() => setPendingRemoval(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={confirmRemove}
                  style={{ backgroundColor: '#dc2626', borderColor: '#dc2626', color: '#ffffff' }}
                >
                  <Trash2 size={15} /> Remove edition
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <PageTitle
        title="Standards library"
        subtitle="Browse the ISO standard editions registered in this local library."
      />

      {notice && <p className="success-message" role="status">{notice}</p>}

      {library.length === 0 ? (
        <Card>
          <Empty
            title="No standards imported yet"
            detail={
              canImport
                ? 'Use "Import standard" below to add a licensed standard edition.'
                : 'An administrator needs to import a standard first.'
            }
          />
        </Card>
      ) : (
        <div className="standard-grid">
          {library.map((s) => (
            <Card key={s.code}>
              <div className="standard-icon">
                <BookOpen size={20} />
              </div>
              <h2>{s.code}</h2>
              <p>{s.name}</p>
              {s.editions.map((ed) => (
                <div className="edition-row" key={ed.id}>
                  <div>
                    <b>Edition {ed.label}</b>
                    <small>
                      {ed.status} · {ed.kb === 'ready' ? 'Imported (stored locally)' : 'Not imported'}
                    </small>
                    <small>
                      {ed.fileName} · {formatSize(ed.fileSize)} · {ed.importedAt}
                    </small>
                  </div>
                  <div className="actions">
                    <Badge tone={ed.kb === 'ready' ? 'success' : 'warning'}>
                      {ed.kb === 'ready' ? 'Imported locally' : 'Not imported'}
                    </Badge>
                    {canImport && (
                      <button
                        type="button"
                        className="icon-button danger-icon"
                        title={`Remove edition ${ed.label}`}
                        onClick={() =>
                          setPendingRemoval({
                            standardCode: s.code,
                            editionId: ed.id,
                            editionLabel: ed.label,
                            fileName: ed.fileName,
                            fileSize: ed.fileSize,
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          ))}
        </div>
      )}

      <Card>
        <SectionHeading
          title="Import licensed standard content"
          detail="Only authorised standard copies may be imported into the internal knowledge base."
          action={
            canImport ? (
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  setOpen((v) => !v);
                  setError(null);
                  setNotice(null);
                }}
              >
                {open ? <X size={16} /> : <DownloadCloud size={16} />} {open ? 'Close' : 'Import standard'}
              </button>
            ) : null
          }
        />

        {open && canImport && (
          <form onSubmit={submit} className="version-panel" style={{ marginTop: 0, marginBottom: 14 }}>
            <div className="two-col">
              <label className="form-field">
                Standard
                <select value={family} onChange={(e) => pickFamily(e.target.value)} required>
                  <option value="" disabled>
                    Choose a standard
                  </option>
                  {FAMILIES.map((f) => (
                    <option key={f.code} value={f.code}>
                      {f.code} · {f.name}
                    </option>
                  ))}
                  <option value="other">Other (enter manually)</option>
                </select>
              </label>
              <label className="form-field">
                Edition (year)
                <input type="text" placeholder="e.g. 2022" value={label} onChange={(e) => setLabel(e.target.value)} required />
              </label>
            </div>

            <div className="two-col">
              <label className="form-field">
                Standard code
                <input type="text" placeholder="e.g. ISO/IEC 27001" value={code} onChange={(e) => setCode(e.target.value)} required />
              </label>
              <label className="form-field">
                Standard name
                <input type="text" placeholder="e.g. Information security management" value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
            </div>

            <div className="two-col">
              <label className="form-field">
                Edition status
                <select value={status} onChange={(e) => setStatus(e.target.value as EditionStatus)}>
                  <option value="current">Current</option>
                  <option value="draft">Draft</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
              </label>
              <label className="form-field">
                Licensed standard file
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.json,.xml"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, marginBottom: 12 }}>
              <input type="checkbox" checked={licensed} onChange={(e) => setLicensed(e.target.checked)} />
              My organisation holds a licence to use this standard content.
            </label>

            {error && (
              <div className="info-box" role="alert">
                {error}
              </div>
            )}

            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  resetForm();
                  setOpen(false);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn primary">
                <DownloadCloud size={16} /> Import edition
              </button>
            </div>
          </form>
        )}

        <div className="info-box">
          <Database size={17} /> Registered editions become selectable in audit configuration. Editions not imported remain
          unavailable for selection. In this local build the file name is recorded; the file is not processed until the
          backend knowledge-base service is connected.
        </div>
      </Card>

      {modalNode}
    </>
  );
}