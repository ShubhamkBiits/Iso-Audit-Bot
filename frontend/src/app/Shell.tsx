
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  ClipboardList,
  ListChecks,
  FileBarChart,
  History,
  Bot,
  Building2,
  ClipboardCheck,
  FileEdit,
  FileText,
  FolderUp,
  Gauge,
  LogOut,
  ShieldCheck,
  Users,
  Workflow,
} from 'lucide-react'

import { useAuth } from '../auth/AuthProvider'

const items = [
  ['/dashboard', 'Dashboard', Gauge, 'findings:read'],
  ['/audits', 'Audits', ClipboardList, 'audits:read'],
  ['/upload', 'Upload evidence', FolderUp, 'documents:write'],
  ['/documents', 'Documents', FileText, 'documents:read'],
  ['/controls', 'Control assessments', ListChecks, 'findings:read'],
  ['/gaps', 'Gaps & findings', ClipboardCheck, 'findings:read'],
  ['/edits', 'Proposed edits', FileEdit, 'findings:read'],
  ['/assistant', 'Assistant', Bot, 'chat:use'],
  ['/remediation', 'Remediation', Workflow, 'findings:read'],
  ['/reports', 'Reports & exports', FileBarChart, 'reports:export'],
  ['/activity', 'Activity log', History, 'findings:read'],
  ['/organisation', 'Organisation', Building2, 'organisation:read'],
  ['/users', 'Users', Users, 'users:manage'],
  ['/standards', 'Standards library', BookOpen, 'standards:import'],
] as const

function getInitials(name?: string, fallback = 'U'): string {
  if (!name?.trim()) return fallback

  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || fallback
  )
}

export default function Shell() {
  const { user, signOut, can } = useAuth()
  const nav = useNavigate()
  const { pathname } = useLocation()

  const orgName = user?.organisation?.trim() || 'No organisation'
  const userName = user?.name?.trim() || 'Signed-in user'
  const userInitials = getInitials(user?.name, 'U')

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'auditor'
        ? 'Auditor'
        : user?.role === 'viewer'
          ? 'Viewer'
          : user?.role || 'Member'

  const handleSignOut = () => {
    signOut()
    nav('/login')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">ISO</span>
          <span className="brand-audit">Audit</span>
          <span className="brand-muted">Assistant</span>
        </div>

        <nav className="sidebar-nav">
          {items
            .filter(
              (item) =>
                can(item[3] as any),
            )
            .map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                <Icon size={18} strokeWidth={2} />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-section-divider">
          <span>WORKSPACE</span>
        </div>

        <div className="sidebar-bottom">
          <div className="security-note">
            <ShieldCheck size={17} />
            <span>Local workspace</span>
          </div>

          <div className="profile">
            <div className="avatar">{userInitials}</div>

            <div className="profile-info">
              <b className="profile-name" title={userName}>
                {userName}
              </b>
              <small className="profile-role">{roleLabel}</small>
            </div>

            <button
              type="button"
              className="icon-button logout-button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={19} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <span className="topbar-label">Workspace</span>
            <span className="crumb"> / {orgName}</span>
          </div>

          <div className="topbar-right">
            <div className="avatar">{userInitials}</div>
          </div>
        </header>

        <div className="content">
          <div key={pathname} className="route-enter">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
