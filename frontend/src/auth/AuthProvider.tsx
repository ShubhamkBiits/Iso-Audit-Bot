import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { adminPermissions, auditorPermissions, viewerPermissions, type Permission } from './permissions';

export type Role = 'admin' | 'auditor' | 'viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  organisation: string;
  permissions: Permission[];
}

export interface OrgDirectoryMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  organisation: string;
  password: string;
  mustChangePassword?: boolean;
  status: 'active' | 'invited';
  lastLogin: string;
  resetCode?: string;
}

export interface TargetedInviteNotice {
  id: string;
  to: string;
  subject: string;
  organisation: string;
  role: Role;
  tempPassword: string;
  sentAt: string;
}

export interface SignUpPayload {
  name: string;
  email: string;
  organisation?: string;
  role: Role;
  password: string;
}

export interface AddOrgUserInput {
  name: string;
  email: string;
  role: Role;
  password?: string;
  status?: 'active' | 'invited';
}

export type SignInResult =
  | { ok: true }
  | { ok: false; requiresPasswordChange: true; email: string; error?: string }
  | { ok: false; error: string };

interface AuthContextValue {
  user: User | null;
  orgUsers: OrgDirectoryMember[];
  inviteNotices: TargetedInviteNotice[];
  signInWithCredentials: (email: string, password: string) => SignInResult;
  completeTemporaryPasswordChange: (
    email: string,
    tempPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => { ok: boolean; error?: string };
  signUp: (payload: SignUpPayload) => { ok: boolean; error?: string };
  requestPasswordReset: (email: string) => { ok: boolean; resetCode?: string; error?: string };
  resetPassword: (email: string, codeOrToken: string, newPassword: string) => { ok: boolean; error?: string };
  addOrgUser: (input: AddOrgUserInput) => {
    ok: boolean;
    passwordUsed?: string;
    notice?: TargetedInviteNotice;
    error?: string;
  };
  updateOrgUserRole: (email: string, role: Role) => { ok: boolean; error?: string };
  removeOrgUser: (email: string) => { ok: boolean; error?: string };
  dismissInviteNotice: (id: string) => void;
  signOut: () => void;
  can: (permission: Permission) => boolean;
}

const SESSION_KEY = 'iso_audit_session_v1';
const ORG_USERS_KEY = 'iso_audit_org_directory_v2';
const REMOVED_USERS_KEY = 'iso_audit_removed_users_v2';
const INVITE_NOTICES_KEY = 'iso_audit_targeted_invites_v2';

// Optional overrides from .env (VITE_ORG_NAME, VITE_ADMIN_NAME, VITE_ADMIN_EMAIL, VITE_ADMIN_PASSWORD).
const env = import.meta.env as Record<string, string | undefined>;
const DEFAULT_ORG_NAME = env.VITE_ORG_NAME || '';

// Accounts that earlier builds seeded as demo users. They are dropped from local storage on load.
const LEGACY_DEMO_EMAILS = [
  'viewer@example.local',
  'auditor@example.local',
  'alex@acme.local',
  'jordan@acme.local',
  'taylor@acme.local',
];

function getPermissionsForRole(role: Role): Permission[] {
  if (role === 'admin') return adminPermissions;
  if (role === 'auditor') return auditorPermissions;
  return viewerPermissions;
}

// The ONLY built-in account. Everyone else is created by this admin (Users page) and kept in local storage.
const SEED_ADMIN: OrgDirectoryMember = {
  id: 'USR-001',
  name: env.VITE_ADMIN_NAME || 'Alex Morgan',
  email: (env.VITE_ADMIN_EMAIL || 'admin@example.local').toLowerCase(),
  role: 'admin',
  organisation: DEFAULT_ORG_NAME,
  password: env.VITE_ADMIN_PASSWORD || 'Admin@1234',
  mustChangePassword: false,
  status: 'active',
  lastLogin: '—',
};

function readOrgUsers(): OrgDirectoryMember[] {
  try {
    const raw = localStorage.getItem(ORG_USERS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const list = (Array.isArray(parsed) ? parsed : []) as OrgDirectoryMember[];
    const cleaned = list.filter(
      (m) => m && typeof m.email === 'string' && !LEGACY_DEMO_EMAILS.includes(m.email.toLowerCase())
    );
    // Never leave the workspace without an administrator.
    return cleaned.some((m) => m.role === 'admin') ? cleaned : [SEED_ADMIN, ...cleaned];
  } catch {
    return [SEED_ADMIN];
  }
}

function readRemovedUsers(): string[] {
  try {
    const raw = localStorage.getItem(REMOVED_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((e) => String(e).toLowerCase()) : [];
  } catch {
    return [];
  }
}

function readInviteNotices(): TargetedInviteNotice[] {
  try {
    const raw = localStorage.getItem(INVITE_NOTICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredSession(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    if (!parsed?.email || !parsed?.role) return null;
    return {
      ...parsed,
      permissions:
        Array.isArray(parsed.permissions) && parsed.permissions.length > 0
          ? parsed.permissions
          : getPermissionsForRole(parsed.role),
    };
  } catch {
    return null;
  }
}

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#!';
  let out = '';
  for (let i = 0; i < 10; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function toSessionUser(member: OrgDirectoryMember): User {
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    role: member.role,
    organisation: member.organisation || DEFAULT_ORG_NAME,
    permissions: getPermissionsForRole(member.role),
  };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => readStoredSession());
  const [orgUsers, setOrgUsers] = useState<OrgDirectoryMember[]>(() => readOrgUsers());
  const [removedEmails, setRemovedEmails] = useState<string[]>(() => readRemovedUsers());
  const [inviteNotices, setInviteNotices] = useState<TargetedInviteNotice[]>(() => readInviteNotices());

  useEffect(() => {
    localStorage.setItem(ORG_USERS_KEY, JSON.stringify(orgUsers));
  }, [orgUsers]);

  useEffect(() => {
    localStorage.setItem(REMOVED_USERS_KEY, JSON.stringify(removedEmails));
  }, [removedEmails]);

  useEffect(() => {
    localStorage.setItem(INVITE_NOTICES_KEY, JSON.stringify(inviteNotices));
  }, [inviteNotices]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const stillMember = orgUsers.some((m) => m.email.toLowerCase() === user.email.toLowerCase());
    if (!stillMember) {
      setUser(null);
    }
  }, [orgUsers, user]);

  const signInWithCredentials = useCallback(
    (email: string, password: string): SignInResult => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Enter both email and password.' };
      }

      if (removedEmails.includes(cleanEmail)) {
        return {
          ok: false,
          error: 'This account has been removed from the organisation. Ask an administrator to add you again.',
        };
      }

      const member = orgUsers.find((m) => m.email.toLowerCase() === cleanEmail);
      if (!member) {
        return {
          ok: false,
          error: 'Your email is not in this organisation. Ask an administrator to add your account.',
        };
      }

      if (member.password !== password) {
        return { ok: false, error: 'Invalid email or password.' };
      }

      if (member.mustChangePassword) {
        return {
          ok: false,
          requiresPasswordChange: true,
          email: member.email,
        };
      }

      const updatedMember: OrgDirectoryMember = {
        ...member,
        status: 'active',
        lastLogin: new Date().toLocaleString(),
      };

      setOrgUsers((prev) =>
        prev.map((m) => (m.email.toLowerCase() === cleanEmail ? updatedMember : m))
      );
      setUser(toSessionUser(updatedMember));
      return { ok: true };
    },
    [orgUsers, removedEmails]
  );

  const completeTemporaryPasswordChange = useCallback(
    (email: string, tempPassword: string, newPassword: string, confirmPassword: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !tempPassword || !newPassword || !confirmPassword) {
        return { ok: false, error: 'Temporary password, new password, and confirmation are required.' };
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      if (newPassword !== confirmPassword) {
        return { ok: false, error: 'New password and confirm password do not match.' };
      }
      if (newPassword === tempPassword) {
        return { ok: false, error: 'Choose a new password different from the temporary password.' };
      }

      const member = orgUsers.find((m) => m.email.toLowerCase() === cleanEmail);
      if (!member) {
        return { ok: false, error: 'Account not found in this organisation.' };
      }
      if (member.password !== tempPassword) {
        return { ok: false, error: 'Temporary password is incorrect.' };
      }

      const updated: OrgDirectoryMember = {
        ...member,
        password: newPassword,
        mustChangePassword: false,
        status: 'active',
        lastLogin: new Date().toLocaleString(),
      };

      setOrgUsers((prev) =>
        prev.map((m) => (m.email.toLowerCase() === cleanEmail ? updated : m))
      );
      setInviteNotices((prev) => prev.filter((n) => n.to.toLowerCase() !== cleanEmail));
      setUser(toSessionUser(updated));
      return { ok: true };
    },
    [orgUsers]
  );

  const signUp = useCallback(
    (payload: SignUpPayload) => {
      const cleanName = payload.name.trim();
      const cleanEmail = payload.email.trim().toLowerCase();
      const cleanOrg = (payload.organisation || '').trim() || user?.organisation || DEFAULT_ORG_NAME;
      const password = payload.password;

      if (!cleanName || !cleanEmail || !password) {
        return { ok: false, error: 'Full name, email, and password are required.' };
      }
      if (password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }
      if (orgUsers.some((m) => m.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const created: OrgDirectoryMember = {
        id: `USR-${String(Date.now()).slice(-4)}`,
        name: cleanName,
        email: cleanEmail,
        role: payload.role,
        organisation: cleanOrg,
        password,
        mustChangePassword: false,
        status: 'active',
        lastLogin: new Date().toLocaleString(),
      };

      setRemovedEmails((prev) => prev.filter((e) => e !== cleanEmail));
      setOrgUsers((prev) => [created, ...prev]);
      setUser(toSessionUser(created));
      return { ok: true };
    },
    [orgUsers, user?.organisation]
  );

  const requestPasswordReset = useCallback(
    (email: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { ok: false, error: 'Enter your account email address.' };
      }
      if (removedEmails.includes(cleanEmail)) {
        return { ok: false, error: 'This account has been removed from the organisation.' };
      }

      const member = orgUsers.find((m) => m.email.toLowerCase() === cleanEmail);
      if (!member) {
        return { ok: false, error: 'No account found for this email address.' };
      }

      const resetCode = String(Math.floor(100000 + Math.random() * 900000));
      setOrgUsers((prev) =>
        prev.map((m) => (m.email.toLowerCase() === cleanEmail ? { ...m, resetCode } : m))
      );

      return { ok: true, resetCode };
    },
    [orgUsers, removedEmails]
  );

  const resetPassword = useCallback(
    (email: string, codeOrToken: string, newPassword: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanCode = codeOrToken.trim();

      if (!cleanEmail || !cleanCode || !newPassword) {
        return { ok: false, error: 'Email, reset code, and new password are required.' };
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }

      const member = orgUsers.find((m) => m.email.toLowerCase() === cleanEmail);
      if (!member) {
        return { ok: false, error: 'No account found for this email.' };
      }
      if (member.resetCode && member.resetCode !== cleanCode) {
        return { ok: false, error: 'Invalid reset code.' };
      }

      const updated: OrgDirectoryMember = {
        ...member,
        password: newPassword,
        mustChangePassword: false,
        resetCode: undefined,
        status: 'active',
        lastLogin: new Date().toLocaleString(),
      };

      setOrgUsers((prev) =>
        prev.map((m) => (m.email.toLowerCase() === cleanEmail ? updated : m))
      );
      setUser(toSessionUser(updated));
      return { ok: true };
    },
    [orgUsers]
  );

  const addOrgUser = useCallback(
    (input: AddOrgUserInput) => {
      if (user?.role !== 'admin') {
        return { ok: false, error: 'Only administrators can add users.' };
      }
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanName = input.name.trim();

      if (!cleanName) {
        return { ok: false, error: 'Full name is required.' };
      }
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Enter a valid work email address.' };
      }

      if (orgUsers.some((m) => m.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: `${cleanEmail} is already in your organisation.` };
      }

      const orgName = user?.organisation || DEFAULT_ORG_NAME;
      const passwordUsed = (input.password || '').trim() || generateTempPassword();
      const nextStatus: 'active' | 'invited' = input.status ?? 'invited';

      const created: OrgDirectoryMember = {
        id: `USR-${String(Date.now()).slice(-4)}`,
        name: cleanName,
        email: cleanEmail,
        role: input.role,
        organisation: orgName,
        password: passwordUsed,
        mustChangePassword: true,
        status: nextStatus,
        lastLogin: '—',
      };

      const notice: TargetedInviteNotice = {
        id: `INV-${Date.now()}`,
        to: cleanEmail,
        subject: `Invitation to ${orgName} Audit Workspace`,
        organisation: orgName,
        role: input.role,
        tempPassword: passwordUsed,
        sentAt: new Date().toLocaleTimeString(),
      };

      setRemovedEmails((prev) => prev.filter((e) => e !== cleanEmail));
      setOrgUsers((prev) => [created, ...prev]);
      setInviteNotices((prev) => [notice, ...prev.filter((n) => n.to.toLowerCase() !== cleanEmail)]);

      return { ok: true, passwordUsed, notice };
    },
    [orgUsers, user?.organisation, user?.role]
  );

  const updateOrgUserRole = useCallback(
    (email: string, role: Role) => {
      if (user?.role !== 'admin') {
        return { ok: false, error: 'Only administrators can change roles.' };
      }
      const cleanEmail = email.trim().toLowerCase();
      const target = orgUsers.find((m) => m.email.toLowerCase() === cleanEmail);
      if (!target) {
        return { ok: false, error: 'User not found.' };
      }
      const adminCount = orgUsers.filter((m) => m.role === 'admin').length;
      if (target.role === 'admin' && role !== 'admin' && adminCount === 1) {
        return { ok: false, error: 'The last administrator cannot be demoted.' };
      }

      setOrgUsers((prev) =>
        prev.map((m) => (m.email.toLowerCase() === cleanEmail ? { ...m, role } : m))
      );
      // Keep the signed-in session in step if the admin changed their own role.
      if (user.email.toLowerCase() === cleanEmail) {
        setUser((u) => (u ? { ...u, role, permissions: getPermissionsForRole(role) } : u));
      }
      return { ok: true };
    },
    [orgUsers, user]
  );

  const removeOrgUser = useCallback(
    (email: string) => {
      if (user?.role !== 'admin') {
        return { ok: false, error: 'Only administrators can remove users.' };
      }
      const cleanEmail = email.trim().toLowerCase();
      const target = orgUsers.find((m) => m.email.toLowerCase() === cleanEmail);
      if (!target) {
        return { ok: false, error: 'User not found.' };
      }
      if (user.email.toLowerCase() === cleanEmail) {
        return { ok: false, error: 'You cannot remove your own currently signed-in account.' };
      }
      const admins = orgUsers.filter((m) => m.role === 'admin');
      if (target.role === 'admin' && admins.length === 1) {
        return { ok: false, error: 'The last administrator cannot be removed.' };
      }

      setOrgUsers((prev) => prev.filter((m) => m.email.toLowerCase() !== cleanEmail));
      setInviteNotices((prev) => prev.filter((n) => n.to.toLowerCase() !== cleanEmail));
      setRemovedEmails((prev) => (prev.includes(cleanEmail) ? prev : [...prev, cleanEmail]));
      return { ok: true };
    },
    [orgUsers, user]
  );

  const dismissInviteNotice = useCallback((id: string) => {
    setInviteNotices((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
  }, []);

  const can = useCallback(
    (permission: Permission) => {
      if (!user) return false;
      return user.permissions.includes(permission);
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      orgUsers,
      inviteNotices,
      signInWithCredentials,
      completeTemporaryPasswordChange,
      signUp,
      requestPasswordReset,
      resetPassword,
      addOrgUser,
      updateOrgUserRole,
      removeOrgUser,
      dismissInviteNotice,
      signOut,
      can,
    }),
    [
      user,
      orgUsers,
      inviteNotices,
      signInWithCredentials,
      completeTemporaryPasswordChange,
      signUp,
      requestPasswordReset,
      resetPassword,
      addOrgUser,
      updateOrgUserRole,
      removeOrgUser,
      dismissInviteNotice,
      signOut,
      can,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be inside AuthProvider');
  return v;
}