
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Palette, RotateCcw, Trash2 } from 'lucide-react'
import { Card, PageTitle } from '../../components/ui'
import ConfirmDialog from '../../components/ConfirmModal'
import {
  DEFAULT_PRESET,
  normalizeHex,
  useTheme,
} from '../../context/ThemeProvider'

export default function ThemeCustomizerPage() {
  const {
    colors,
    activeThemeId,
    savedThemes,
    applyTheme,
    saveCustomTheme,
    deleteCustomTheme,
    resetTheme,
  } = useTheme()
  const [themeToDelete, setThemeToDelete] = useState<{ id: string; name: string } | null>(null)
  const [themeName, setThemeName] = useState('')
  const [hexInput, setHexInput] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isDefaultActive = activeThemeId === DEFAULT_PRESET.id

  const handleSaveTheme = () => {
    const normalized = normalizeHex(hexInput)

    if (!normalized) {
      setError('Enter a valid HEX colour, for example #069494.')
      setSuccess('')
      return
    }

    if (!themeName.trim()) {
      setError('Please enter a name for your theme.')
      setSuccess('')
      return
    }

    const saved = saveCustomTheme(themeName, normalized)

    if (saved) {
      setError('')
      setSuccess(`${themeName.trim()} theme saved and applied.`)
      setThemeName('')
      setHexInput('')
    }
  }

  const handleDelete = (id: string, name: string) => {
    setThemeToDelete({ id, name })
  }

  const confirmDeleteTheme = () => {
    if (!themeToDelete) return

    deleteCustomTheme(themeToDelete.id)
    setSuccess(`${themeToDelete.name} has been deleted.`)
    setError('')
    setThemeToDelete(null)
  }

  const cancelDeleteTheme = () => {
    setThemeToDelete(null)
  }

  const handleRestore = () => {
    resetTheme()
    setSuccess('Navy Blue default theme has been restored.')
    setError('')
  }

  return (
    <>
      <div className="settings-breadcrumb">
        <Link to="/settings">Settings</Link>
        <span>/</span>
        <span>Appearance</span>
      </div>

      <PageTitle
        title="Theme customizer"
        subtitle="Personalise the appearance of your ISO Audit Assistant workspace."
        action={
          <button
            className="btn"
            type="button"
            onClick={handleRestore}
          >
            <RotateCcw size={15} />
            Restore default
          </button>
        }
      />

      <div className="theme-customizer-layout">
        <div className="theme-controls">
          {/* Default theme */}
          <Card>
            <div className="theme-section-heading">
              <div>
                <h3>Default theme</h3>
                <p className="muted">
                  Your original application colour palette.
                </p>
              </div>
              <span className="tag neutral">Built-in</span>
            </div>

            <button
              type="button"
              className={`theme-preset ${isDefaultActive ? 'selected' : ''
                }`}
              onClick={() => applyTheme(DEFAULT_PRESET)}
              aria-pressed={isDefaultActive}
            >
              <span className="theme-swatch-row">
                <i style={{ background: '#2f5bea' }} />
                <i style={{ background: '#e8eefe' }} />
                <i style={{ background: '#ffffff' }} />
              </span>

              <span>Navy Blue</span>

              {isDefaultActive && (
                <Check size={17} aria-label="Selected" />
              )}
            </button>
          </Card>

          {/* Create custom theme */}
          <Card>
            <div className="theme-section-heading">
              <div>
                <h3>Create custom theme</h3>
                <p className="muted">
                  Enter one HEX colour. Matching application colours
                  will be generated automatically.
                </p>
              </div>
              <Palette size={21} />
            </div>

            <div className="custom-theme-form">
              <div className="custom-theme-field">
                <label htmlFor="theme-name">Theme name</label>
                <input
                  id="theme-name"
                  className="input"
                  type="text"
                  placeholder="Example: Teal Professional"
                  value={themeName}
                  maxLength={35}
                  onChange={(event) =>
                    setThemeName(event.target.value)
                  }
                />
              </div>

              <div className="custom-theme-field">
                <label htmlFor="theme-hex">Primary HEX colour</label>

                <div className="custom-hex-control">
                  <input
                    type="color"
                    aria-label="Choose primary colour"
                    value={normalizeHex(hexInput) || colors.primary}
                    onChange={(event) =>
                      setHexInput(event.target.value)
                    }
                  />

                  <input
                    id="theme-hex"
                    className="input"
                    type="text"
                    placeholder="#069494"
                    value={hexInput}
                    maxLength={7}
                    spellCheck={false}
                    onChange={(event) => {
                      setHexInput(event.target.value)
                      setError('')
                      setSuccess('')
                    }}
                    onBlur={() => {
                      const normalized = normalizeHex(hexInput)
                      if (normalized) setHexInput(normalized)
                    }}
                  />
                </div>
              </div>

              <button
                className="btn p"
                type="button"
                onClick={handleSaveTheme}
              >
                <Palette size={16} />
                Save and apply theme
              </button>
            </div>

            {error && (
              <p className="theme-message error" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p className="theme-message success" role="status">
                {success}
              </p>
            )}

            <p className="muted theme-help">
              Example: Enter <code>#069494</code> to create a teal
              colour palette. Your custom theme is saved in this
              browser.
            </p>
          </Card>

          {/* Saved themes */}
          <Card>
            <div className="theme-section-heading">
              <div>
                <h3>Saved custom themes</h3>
                <p className="muted">
                  Apply or remove your saved colour palettes.
                </p>
              </div>

              <span className="tag neutral">
                {savedThemes.length} saved
              </span>
            </div>

            {savedThemes.length === 0 ? (
              <div className="theme-empty-state">
                <Palette size={25} />
                <b>No custom themes saved</b>
                <p className="muted">
                  Create a custom theme above. It will appear here.
                </p>
              </div>
            ) : (
              <div className="saved-theme-list">
                {savedThemes.map((theme) => {
                  const selected = activeThemeId === theme.id

                  return (
                    <div
                      className={`saved-theme-item ${selected ? 'selected' : ''
                        }`}
                      key={theme.id}
                    >
                      <button
                        type="button"
                        className="saved-theme-apply"
                        onClick={() => applyTheme(theme)}
                        aria-pressed={selected}
                      >
                        <span
                          className="saved-theme-swatch"
                          style={{
                            background: theme.primary,
                          }}
                        />

                        <span className="saved-theme-details">
                          <b>{theme.name}</b>
                          <small>{theme.primary.toUpperCase()}</small>
                        </span>

                        {selected && (
                          <span className="saved-theme-selected">
                            <Check size={15} />
                            Active
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        className="theme-delete-button"
                        onClick={() =>
                          handleDelete(theme.id, theme.name)
                        }
                        aria-label={`Delete ${theme.name} theme`}
                        title={`Delete ${theme.name}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Application preview */}
        <aside className="theme-preview-column">
          <Card className="theme-preview-card">
            <h3>Application preview</h3>
            <p className="muted">
              Preview how your selected theme looks.
            </p>

            <div
              className="theme-mini-app"
              style={{
                background: colors.pageBg,
                borderColor: colors.border,
              }}
            >
              <div
                className="theme-mini-sidebar"
                style={{
                  background: colors.primary,
                  color: colors.sidebarText,
                }}
              >
                <b style={{ color: '#ffffff' }}>ISO Audit</b>
                <span className="theme-mini-nav-active">
                  Dashboard
                </span>
                <span>Upload & audit</span>
                <span>Gap report</span>
                <span>Assistant</span>
              </div>

              <div className="theme-mini-content">
                <div
                  className="theme-mini-topbar"
                  style={{
                    background: colors.cardBg,
                    borderColor: colors.border,
                    color: colors.text,
                  }}
                >
                  Workspace / Your organisation
                </div>

                <div className="theme-mini-body">
                  <b style={{ color: colors.text }}>
                    Audit overview
                  </b>

                  <div
                    className="theme-mini-alert"
                    style={{
                      background: colors.primaryLight,
                      color: colors.text,
                      borderColor: colors.border,
                    }}
                  >
                    Current audit · No active audit
                  </div>

                  <div
                    className="theme-mini-card"
                    style={{
                      background: colors.cardBg,
                      borderColor: colors.border,
                    }}
                  >
                    <small style={{ color: colors.muted }}>
                      Overall compliance
                    </small>

                    <strong style={{ color: colors.text }}>
                      82%
                    </strong>

                    <button
                      type="button"
                      style={{
                        background: colors.primary,
                        color: '#ffffff',
                      }}
                    >
                      Start new audit
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <p className="muted theme-preview-note">
              The selected palette is applied to your application.
            </p>
          </Card>

          <Card>
            <h3>Theme information</h3>

            <div className="theme-info-row">
              <span>Active theme</span>
              <b>
                {isDefaultActive
                  ? 'Navy Blue'
                  : savedThemes.find(
                    (theme) => theme.id === activeThemeId,
                  )?.name || 'Navy Blue'}
              </b>
            </div>

            <div className="theme-info-row">
              <span>Primary colour</span>
              <code>{colors.primary.toUpperCase()}</code>
            </div>

            <div className="theme-info-row">
              <span>Saved custom themes</span>
              <b>{savedThemes.length}</b>
            </div>

            <p className="muted theme-preview-note">
              Theme preferences are stored locally in this browser.
              They do not change server-side settings.
            </p>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={themeToDelete !== null}
        title="Delete custom theme?"
        message={
          themeToDelete
            ? `Are you sure you want to delete "${themeToDelete.name}"? This action cannot be undone.`
            : ''
        }
        confirmText="Delete theme"
        onCancel={cancelDeleteTheme}
        onConfirm={confirmDeleteTheme}
      />
    </>
  )
}
