import { Link } from 'react-router-dom'
import {
  Palette,
  Building2,
  ShieldCheck,
  ArrowRight,
  SlidersHorizontal,
  SunMoon,
  Settings2,
  FileCog,
} from 'lucide-react'

export default function SettingsHomePage() {
  return (
    <div className="settings-page">

      {/* Page heading */}
      <div className="settings-page-header">
        <div>
          <span className="settings-eyebrow">
            WORKSPACE CONTROL CENTRE
          </span>

          <h1>Settings</h1>

          <p>
            Manage your workspace preferences, appearance and
            organisation configuration from one place.
          </p>
        </div>

        <div className="settings-header-icon">
          <SlidersHorizontal size={25} />
        </div>
      </div>

      {/* Overview */}
      <div className="settings-overview">
        <div className="settings-overview-icon">
          <Settings2 size={21} />
        </div>

        <div>
          <h2>Workspace preferences</h2>
          <p>
            Personalise your ISO Audit Assistant workspace and
            configure organisation-level settings.
          </p>
        </div>

        <span className="settings-status">
          <span />
          Workspace active
        </span>
      </div>

      {/* Section heading */}
      <div className="settings-section-header">
        <div>
          <h2>General settings</h2>
          <p>Choose what you want to configure.</p>
        </div>

        <span className="settings-section-count">
          02 sections
        </span>
      </div>

      {/* Settings cards */}
      <div className="settings-card-grid">

        {/* Appearance */}
        <section className="settings-hub-card">
          <div className="settings-card-top">
            <div className="settings-card-icon appearance-icon">
              <Palette size={25} />
            </div>

            <span className="settings-card-category">
              PERSONALISATION
            </span>
          </div>

          <div className="settings-card-content">
            <h3>Appearance</h3>

            <p className="settings-card-description">
              Customise application colours, theme presets and
              visual preferences to match your workspace.
            </p>

            <div className="settings-feature-list">
              <div>
                <SunMoon size={17} />
                <span>
                  <b>Theme preferences</b>
                  <small>Light and dark appearance</small>
                </span>
              </div>

              <div>
                <Palette size={17} />
                <span>
                  <b>Custom colours</b>
                  <small>Configure your own colour palette</small>
                </span>
              </div>
            </div>
          </div>

          <div className="settings-card-footer">
            <Link
              to="/settings/appearance"
              className="settings-action-button"
            >
              Customize appearance
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>

        {/* Organisation */}
        <section className="settings-hub-card">
          <div className="settings-card-top">
            <div className="settings-card-icon organisation-icon">
              <Building2 size={25} />
            </div>

            <span className="settings-card-category">
              WORKSPACE CONFIGURATION
            </span>
          </div>

          <div className="settings-card-content">
            <h3>Organisation settings</h3>

            <p className="settings-card-description">
              Manage organisation information, audit policies
              and analysis configuration.
            </p>

            <div className="settings-feature-list">
              <div>
                <Building2 size={17} />
                <span>
                  <b>Organisation profile</b>
                  <small>Company information and details</small>
                </span>
              </div>

              <div>
                <FileCog size={17} />
                <span>
                  <b>Audit configuration</b>
                  <small>Audit policies and analysis rules</small>
                </span>
              </div>
            </div>
          </div>

          <div className="settings-card-footer">
            <Link
              to="/organisation"
              className="settings-action-button"
            >
              Manage organisation
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </div>

      {/* Security information */}
      <div className="settings-security-note">
        <div className="settings-security-icon">
          <ShieldCheck size={32} />
        </div>

        <div>
          <h4>Your preferences are protected</h4>
          
        </div>
      </div>

    </div>
  )
}