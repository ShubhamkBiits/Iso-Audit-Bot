import { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  detail,
  confirmLabel = 'Remove',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 440,
          borderRadius: 14,
          backgroundColor: 'var(--surface, #ffffff)',
          color: 'var(--text-primary, #0f172a)',
          border: '1px solid var(--border, #e2e8f0)',
          boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.25)',
          padding: 22,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                backgroundColor:
                  variant === 'danger'
                    ? 'rgba(220, 38, 38, 0.1)'
                    : 'rgba(59, 130, 246, 0.1)',
                color: variant === 'danger' ? '#dc2626' : '#2563eb',
              }}
            >
              <AlertTriangle size={19} />
            </div>
            <div>
              <h3
                id="confirm-modal-title"
                style={{ margin: 0, fontSize: 16, fontWeight: 600 }}
              >
                {title}
              </h3>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: 13.5,
                  color: 'var(--text-secondary, #475569)',
                  lineHeight: 1.45,
                }}
              >
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="icon-button"
            aria-label="Close dialog"
            onClick={onCancel}
          >
            <X size={16} />
          </button>
        </div>

        {detail && (
          <div
            style={{
              marginTop: 14,
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 12.5,
              backgroundColor: 'var(--surface-muted, #f8fafc)',
              border: '1px solid var(--border, #e2e8f0)',
              color: 'var(--text-secondary, #475569)',
            }}
          >
            {detail}
          </div>
        )}

        <div
          className="actions"
          style={{
            marginTop: 20,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
          }}
        >
          <button type="button" className="btn secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={onConfirm}
            style={
              variant === 'danger'
                ? {
                    backgroundColor: '#dc2626',
                    borderColor: '#dc2626',
                    color: '#ffffff',
                  }
                : undefined
            }
          >
            <Trash2 size={14} />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}