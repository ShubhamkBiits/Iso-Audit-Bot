import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Bot,
  Building2,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileEdit,
  FileText,
  FolderUp,
  Gauge,
  LogOut,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  Workflow,
} from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { useTheme } from '../hooks/useTheme';

const items = [
  ['/dashboard', 'Dashboard', Gauge, 'findings:read'],
  ['/upload', 'Upload & audit', FolderUp, 'documents:write'],
  ['/documents', 'Documents', FileText, 'documents:read'],
  ['/gaps', 'Gap report', ClipboardCheck, 'findings:read'],
  ['/edits', 'Proposed edits', FileEdit, 'findings:read'],
  ['/assistant', 'Assistant', Bot, 'chat:use'],
  ['/remediation', 'Remediation', Workflow, 'findings:read'],
  ['/reports', 'Reports', ChartNoAxesCombined, 'reports:export'],
  ['/organisation', 'Organisation', Building2, 'settings:read'],
  ['/users', 'Users', Users, 'users:manage'],
  ['/standards', 'Standards library', BookOpen, 'settings:write'],
  ['/system', 'System health', Activity, 'settings:write'],
] as const;

function getInitials(name?: string, fallback = 'U'): string {
  if (!name || !name.trim()) return fallback;
  const parts = name.trim().split(/\s+/);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || fallback
  );
}

export default function Shell() {
  const { user, signOut, can } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const nav = useNavigate();
  const { pathname } = useLocation();

  const orgName = user?.organisation?.trim() || 'No organisation';
  const orgInitial = getInitials(user?.organisation, 'W')[0];
  const userName = user?.name?.trim() || 'Signed-in user';
  const userInitials = getInitials(user?.name, 'U');
  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'auditor'
      ? 'Auditor'
      : user?.role === 'viewer'
      ? 'Viewer'
      : user?.role || 'Member';

  const handleSignOut = () => {
    signOut();
    nav('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">ISO</span> Audit<span className="brand-muted">Assistant</span>
        </div>

        <div className="org-switch">
          <div className="org-avatar">{orgInitial}</div>
          <div>
            <b>{orgName}</b>
            <small>Local workspace</small>
          </div>
        </div>

        <nav>
          {items
            .filter((item) => item[3] === 'settings:read' || can(item[3] as any))
            .map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="security-note">
            <ShieldCheck size={16} />
            <span>On-premise workspace</span>
          </div>

          <div className="profile" style={{ cursor: 'default' }}>
            <div className="avatar">{userInitials}</div>
            <div className="profile-info">
              <b>{userName}</b>
              <small>{roleLabel}</small>
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="topbar-label">Workspace</span>
            <span className="crumb"> / {orgName}</span>
          </div>

          <div className="topbar-right">
            <span className="local-pill">
              <span /> Internal network
            </span>

            <button
              type="button"
              className="icon-button"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              className="icon-button"
              title="Settings"
              aria-label="Organisation settings"
              onClick={() => nav('/organisation')}
            >
              <Settings size={18} />
            </button>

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
  );
}