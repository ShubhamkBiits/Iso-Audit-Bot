import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileText, FolderUp, Play, Trash2 } from 'lucide-react';
import { Card, PageTitle, SectionHeading } from '../../components/ui';
import { useStandardsLibrary, type EditionStatus, type StandardEdition } from '../standards/standardsStore';

type AuditType = 'conformity' | 'gap' | 'readiness';

interface EditionOption {
  key: string;
  code: string;
  name: string;
  edition: StandardEdition;
  label: string;
}

const formatFileSize = (bytes: number): string => {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const formatStatusLabel = (status: EditionStatus): string => {
  if (status === 'current') return 'Current';
  if (status === 'draft') return 'Draft';
  return 'Withdrawn';
};

export default function Upload() {
  const navigate = useNavigate();
  const library = useStandardsLibrary();

  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [auditType, setAuditType] = useState<AuditType>('conformity');
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const editionOptions = useMemo<EditionOption[]>(() => {
    return library.flatMap((standard) =>
      standard.editions.map((edition) => ({
        key: `${standard.code}::${edition.id}`,
        code: standard.code,
        name: standard.name,
        edition,
        label: `${standard.code} — Edition ${edition.label} (${formatStatusLabel(edition.status)})`,
      }))
    );
  }, [library]);

  useEffect(() => {
    if (editionOptions.length === 0) {
      setSelectedKey('');
      return;
    }
    const stillExists = editionOptions.some((opt) => opt.key === selectedKey);
    if (!selectedKey || !stillExists) {
      setSelectedKey(editionOptions[0].key);
    }
  }, [editionOptions, selectedKey]);

  const selectedOption = useMemo(
    () => editionOptions.find((opt) => opt.key === selectedKey) ?? null,
    [editionOptions, selectedKey]
  );

  const handleFilesAdded = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const incoming = Array.from(fileList);
    setEvidenceFiles((prev) => {
      const existingNames = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const uniqueNew = incoming.filter((f) => !existingNames.has(`${f.name}-${f.size}`));
      return [...prev, ...uniqueNew];
    });
  };

  const handleRemoveFile = (indexToRemove: number) => {
    setEvidenceFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedOption) {
      setError('Select a standard edition first, or import one in Standards library.');
      return;
    }

    if (evidenceFiles.length === 0) {
      setError('Attach at least one evidence document before starting an audit.');
      return;
    }

    setStarting(true);
    try {
      const draftAuditConfig = {
        standardCode: selectedOption.code,
        standardName: selectedOption.name,
        editionId: selectedOption.edition.id,
        editionLabel: selectedOption.edition.label,
        editionStatus: selectedOption.edition.status,
        kb: selectedOption.edition.kb,
        auditType,
        evidenceFiles: evidenceFiles.map((file) => ({
          name: file.name,
          size: file.size,
          type: file.type,
        })),
        createdAt: new Date().toISOString(),
      };

      sessionStorage.setItem('iso_audit_active_config', JSON.stringify(draftAuditConfig));
      navigate('/gaps');
    } finally {
      setStarting(false);
    }
  };

  const isKbReady = selectedOption?.edition.kb === 'ready';

  return (
    <>
      <PageTitle
        title="Upload & audit"
        subtitle="Add evidence documents, select applicable ISO editions and start an assessment."
      />

      <form onSubmit={handleSubmit}>
        <div className="two-col" style={{ alignItems: 'start' }}>
          <Card>
            <SectionHeading
              title="1. Add documents"
              detail="Select files to include as audit evidence."
            />

            <label
              className="form-field"
              style={{
                border: '1px dashed var(--border, #cbd5e1)',
                borderRadius: 12,
                padding: 24,
                textAlign: 'center',
                cursor: 'pointer',
                display: 'block',
              }}
            >
              <FolderUp size={24} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.8 }} />
              <div style={{ fontWeight: 600 }}>Drop files here or browse</div>
              <small style={{ display: 'block', marginTop: 4, opacity: 0.75 }}>
                PDF, DOCX, XLSX, TXT · Maximum size is enforced by the server
              </small>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.json,.xml"
                style={{ display: 'none' }}
                onChange={(e) => {
                  handleFilesAdded(e.target.files);
                  e.target.value = '';
                }}
              />
              <span className="btn secondary" style={{ marginTop: 12, display: 'inline-flex' }}>
                Choose files
              </span>
            </label>

            {evidenceFiles.length > 0 && (
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {evidenceFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${file.size}-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--border, #e2e8f0)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <FileText size={16} style={{ flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: 13.5,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {file.name}
                        </div>
                        <small style={{ opacity: 0.75 }}>
                          {formatFileSize(file.size)} · Ready to upload
                        </small>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="icon-button danger-icon"
                      title={`Remove ${file.name}`}
                      aria-label={`Remove ${file.name}`}
                      onClick={() => handleRemoveFile(idx)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <SectionHeading
              title="2. Audit configuration"
              detail="Choose standards and the audit approach."
            />

            <label className="form-field">
              Standard and edition
              <select
                value={selectedKey}
                onChange={(e) => {
                  setError(null);
                  setSelectedKey(e.target.value);
                }}
                disabled={editionOptions.length === 0}
              >
                {editionOptions.length === 0 ? (
                  <option value="">No standards imported yet</option>
                ) : (
                  editionOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="form-field">
              Audit type
              <select
                value={auditType}
                onChange={(e) => setAuditType(e.target.value as AuditType)}
              >
                <option value="conformity">Conformity audit</option>
                <option value="gap">Gap analysis</option>
                <option value="readiness">Pre-certification readiness</option>
              </select>
            </label>

            <div className="info-box" style={{ marginBottom: 14 }}>
              <CheckCircle2 size={17} />
              <span>
                {selectedOption
                  ? isKbReady
                    ? `Selected edition (${selectedOption.code} ${selectedOption.edition.label}) is available in the local standards knowledge base.`
                    : `Selected edition (${selectedOption.code} ${selectedOption.edition.label}) is not yet imported into the knowledge base.`
                  : 'Import a standard edition in Standards library to make it available for audit configuration.'}
              </span>
            </div>

            {error && (
              <div className="info-box" role="alert" style={{ marginBottom: 14 }}>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn primary"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={starting || editionOptions.length === 0}
            >
              <Play size={16} />
              <span>{starting ? 'Starting audit...' : 'Upload and start audit'}</span>
            </button>
          </Card>
        </div>
      </form>
    </>
  );
}