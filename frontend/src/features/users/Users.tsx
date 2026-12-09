import { useMemo, useState, type FormEvent } from 'react';
import { BellRing, Check, Copy, Plus, RotateCw, Search, ShieldAlert, Trash2, X } from 'lucide-react';
import { Badge, Card, PageTitle, SectionHeading } from '../../components/ui';
import { useAuth, type OrgDirectoryMember, type Role } from '../../auth/AuthProvider';

const MAX_ADMINS = 2;

const MAIL_API_BASE =
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_MAIL_API_URL?.replace(
        /\/+$/,
        ''
    ) || '';

function generateTempPassword(length = 12): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    let result = '';
    for (let i = 0; i < length; i += 1) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

export default function Users() {
    const {
        user,
        orgUsers,
        inviteNotices,
        addOrgUser,
        updateOrgUserRole,
        removeOrgUser,
        dismissInviteNotice,
        can,
    } = useAuth();
    const canManage = can('users:manage') || user?.role === 'admin';
    const currentUserEmail = user?.email?.toLowerCase() || '';
    const isCurrentUserAdmin = user?.role === 'admin';

    const [showAddForm, setShowAddForm] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<Role>('auditor');
    const [tempPasswordInput, setTempPasswordInput] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [resendingEmail, setResendingEmail] = useState<string | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState<'all' | Role>('all');
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);

    const adminCount = useMemo(
        () => orgUsers.filter((member) => member.role === 'admin').length,
        [orgUsers]
    );

    const visibleDirectoryUsers = useMemo(() => {
        if (!isCurrentUserAdmin || !currentUserEmail) {
            return orgUsers;
        }
        return orgUsers.filter((member) => member.email.toLowerCase() !== currentUserEmail);
    }, [orgUsers, isCurrentUserAdmin, currentUserEmail]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return visibleDirectoryUsers.filter((member) => {
            const matchesRole = roleFilter === 'all' || member.role === roleFilter;
            const matchesQuery =
                !q ||
                member.name.toLowerCase().includes(q) ||
                member.email.toLowerCase().includes(q) ||
                member.role.toLowerCase().includes(q);
            return matchesRole && matchesQuery;
        });
    }, [visibleDirectoryUsers, roleFilter, searchQuery]);

    const sendInviteRequest = async (params: {
        memberName: string;
        memberEmail: string;
        memberRole: Role;
        tempPassword: string;
    }) => {
        const orgName = user?.organisation || 'Biits Technologies';
        if (!MAIL_API_BASE) {
            return {
                ok: false as const,
                reason: 'VITE_MAIL_API_URL is not configured.',
            };
        }

        try {
            const mailRes = await fetch(`${MAIL_API_BASE}/api/invites`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: params.memberName,
                    email: params.memberEmail,
                    role: params.memberRole,
                    tempPassword: params.tempPassword,
                    organisation: orgName,
                }),
            });

            if (mailRes.ok) {
                return { ok: true as const };
            }

            const errBody = await mailRes.json().catch(() => ({}));
            return {
                ok: false as const,
                reason: errBody.detail || `HTTP ${mailRes.status}`,
            };
        } catch {
            return {
                ok: false as const,
                reason: 'Could not reach the mail server.',
            };
        }
    };

    const handleCopyTempPassword = async (id: string, tempPassword: string) => {
        try {
            await navigator.clipboard.writeText(tempPassword);
            setCopiedId(id);
            window.setTimeout(() => {
                setCopiedId((prev) => (prev === id ? null : prev));
            }, 1800);
        } catch {
            setErrorMsg('Could not copy to clipboard automatically.');
        }
    };

    const handleAddSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        setStatusMsg(null);

        if (!canManage) {
            setErrorMsg('Only administrators can add new users.');
            return;
        }

        if (role === 'admin' && adminCount >= MAX_ADMINS) {
            setErrorMsg(`Maximum of ${MAX_ADMINS} administrators allowed in the organisation.`);
            return;
        }

        setSubmitting(true);
        try {
            const cleanName = name.trim();
            const cleanEmail = email.trim().toLowerCase();

            const res = addOrgUser({
                name: cleanName,
                email: cleanEmail,
                role,
                password: tempPasswordInput,
                status: 'invited',
            });

            if (!res.ok) {
                setErrorMsg(res.error || 'Unable to add user.');
                return;
            }

            const passwordUsed = res.passwordUsed || tempPasswordInput || generateTempPassword();
            const mailResult = await sendInviteRequest({
                memberName: cleanName,
                memberEmail: cleanEmail,
                memberRole: role,
                tempPassword: passwordUsed,
            });

            if (mailResult.ok) {
                setStatusMsg(`Added ${cleanEmail} and sent invite email.`);
            } else {
                setStatusMsg(
                    `Added ${cleanEmail} locally (${mailResult.reason}). Use the invite banner or CLI to send.`
                );
            }

            setName('');
            setEmail('');
            setTempPasswordInput('');
            setShowAddForm(false);
        } finally {
            setSubmitting(false);
        }
    };

    const handleResendInvite = async (member: OrgDirectoryMember) => {
        setErrorMsg(null);
        setStatusMsg(null);

        if (!canManage) {
            setErrorMsg('Only administrators can resend invites.');
            return;
        }

        setResendingEmail(member.email);
        try {
            const freshTempPass = generateTempPassword();
            const mailResult = await sendInviteRequest({
                memberName: member.name,
                memberEmail: member.email,
                memberRole: member.role,
                tempPassword: freshTempPass,
            });

            if (mailResult.ok) {
                setStatusMsg(`Resent invite to ${member.email} (temp password: ${freshTempPass}).`);
            } else {
                setErrorMsg(`Failed to resend invite to ${member.email}: ${mailResult.reason}`);
            }
        } finally {
            setResendingEmail(null);
        }
    };

    const handleRoleChange = (targetEmail: string, nextRole: Role) => {
        setErrorMsg(null);
        setStatusMsg(null);
        const target = orgUsers.find((m) => m.email.toLowerCase() === targetEmail.toLowerCase());
        const currentAdminsExcludingTarget = orgUsers.filter(
            (m) => m.role === 'admin' && m.email.toLowerCase() !== targetEmail.toLowerCase()
        ).length;

        if (nextRole === 'admin' && target?.role !== 'admin' && currentAdminsExcludingTarget >= MAX_ADMINS) {
            setErrorMsg(`Maximum of ${MAX_ADMINS} administrators allowed in the organisation.`);
            return;
        }

        if (target?.role === 'admin' && nextRole !== 'admin' && currentAdminsExcludingTarget === 0) {
            setErrorMsg('At least one administrator must remain in the organisation.');
            return;
        }

        const res = updateOrgUserRole(targetEmail, nextRole);
        if (!res.ok) {
            setErrorMsg(res.error || 'Unable to update role.');
            return;
        }

        setStatusMsg(`Updated role for ${targetEmail} to ${nextRole}.`);
    };

    const handleRemove = (targetEmail: string, targetName: string) => {
        setErrorMsg(null);
        setStatusMsg(null);
        const res = removeOrgUser(targetEmail);
        if (!res.ok) {
            setErrorMsg(res.error || `Unable to remove ${targetName}.`);
            return;
        }
        setStatusMsg(`Removed ${targetName} (${targetEmail}) from the organisation.`);
    };

    return (
        <>
            <PageTitle
                title="User management"
                subtitle={`Manage team members in ${user?.organisation || 'your organisation'}.`}
            />

            {errorMsg && (
                <div className="info-box" role="alert">
                    <ShieldAlert size={16} />
                    <span>{errorMsg}</span>
                </div>
            )}

            {statusMsg && (
                <div className="info-box" role="status">
                    <BellRing size={16} />
                    <span>{statusMsg}</span>
                </div>
            )}

            {inviteNotices.map((notice) => (
                <div key={notice.id} className="info-box">
                    <BellRing size={16} />
                    <div style={{ flex: 1 }}>
                        <b>
                            {notice.subject} — Sent to {notice.to} only
                        </b>
                        <div style={{ marginTop: 2 }}>
                            Role: <b>{notice.role}</b> · Temporary password: <code>{notice.tempPassword}</code> · Sent at{' '}
                            {notice.sentAt}
                        </div>
                        <small style={{ display: 'block', marginTop: 3 }}>
                            User signs in with {notice.to} and this temporary password, then sets New password &amp; Confirm password.
                        </small>
                    </div>
                    <button
                        type="button"
                        className="btn secondary"
                        onClick={() => handleCopyTempPassword(notice.id, notice.tempPassword)}
                        title="Copy temporary password"
                    >
                        {copiedId === notice.id ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedId === notice.id ? 'Copied' : 'Copy pass'}</span>
                    </button>
                    <button
                        type="button"
                        className="icon-button"
                        title="Dismiss notification"
                        onClick={() => dismissInviteNotice(notice.id)}
                    >
                        <X size={15} />
                    </button>
                </div>
            ))}

            <Card>
                <div className="section-heading">
                    <SectionHeading
                        title="Organisation users"
                        detail={`${filteredUsers.length} of ${visibleDirectoryUsers.length} ${visibleDirectoryUsers.length === 1 ? 'member' : 'members'
                            } shown in ${user?.organisation || 'your organisation'} (${adminCount}/${MAX_ADMINS} admins).`}
                    />

                    {canManage && (
                        <button
                            type="button"
                            className="btn primary"
                            onClick={() => {
                                setErrorMsg(null);
                                setShowAddForm((prev) => !prev);
                            }}
                        >
                            {showAddForm ? <X size={15} /> : <Plus size={15} />}
                            <span>{showAddForm ? 'Close' : 'Add'}</span>
                        </button>
                    )}
                </div>

                <div className="two-col" style={{ marginBottom: 14, gap: 10, alignItems: 'center' }}>
                    <label className="form-field" style={{ marginBottom: 0 }}>
                        <span className="sr-only">Search users</span>
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                            <Search size={15} style={{ position: 'absolute', left: 10, opacity: 0.6 }} />
                            <input
                                type="search"
                                placeholder="Search by name, email, or role..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                style={{ paddingLeft: 32, width: '100%' }}
                            />
                        </div>
                    </label>

                    <label className="form-field" style={{ marginBottom: 0 }}>
                        <span className="sr-only">Filter by role</span>
                        <select
                            aria-label="Filter by role"
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value as 'all' | Role)}
                        >
                            <option value="all">All roles</option>
                            <option value="admin">Admin</option>
                            <option value="auditor">Auditor</option>
                            <option value="viewer">Viewer</option>
                        </select>
                    </label>
                </div>

                {showAddForm && canManage && (
                    <form
                        onSubmit={handleAddSubmit}
                        className="version-panel"
                        style={{ marginTop: 0, marginBottom: 16 }}
                    >
                        <div className="two-col">
                            <label className="form-field">
                                Full name
                                <input
                                    type="text"
                                    placeholder="e.g. Priya Sharma"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </label>

                            <label className="form-field">
                                Work email (recipient)
                                <input
                                    type="email"
                                    placeholder="priya@company.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </label>
                        </div>

                        <div className="two-col">
                            <label className="form-field">
                                Role
                                <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                                    <option value="viewer">Viewer</option>
                                    <option value="auditor">Auditor</option>
                                    <option value="admin" disabled={adminCount >= MAX_ADMINS}>
                                        Admin{adminCount >= MAX_ADMINS ? ` (max ${MAX_ADMINS} reached)` : ''}
                                    </option>
                                </select>
                            </label>

                            <label className="form-field">
                                Temporary password (optional)
                                <input
                                    type="text"
                                    placeholder="Auto-generated if left blank"
                                    value={tempPasswordInput}
                                    onChange={(e) => setTempPasswordInput(e.target.value)}
                                />
                            </label>
                        </div>

                        <div className="actions" style={{ justifyContent: 'flex-end' }}>
                            <button
                                type="button"
                                className="btn secondary"
                                onClick={() => setShowAddForm(false)}
                                disabled={submitting}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn primary" disabled={submitting}>
                                <Plus size={15} /> {submitting ? 'Adding...' : 'Add & send invite'}
                            </button>
                        </div>
                    </form>
                )}

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>User</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Last login</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: 'center', padding: '18px 12px' }}>
                                        No matching organisation users found.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((member: OrgDirectoryMember) => {
                                    const isSelf = member.email.toLowerCase() === currentUserEmail;
                                    const isPendingInvite =
                                        member.status === 'invited' || Boolean(member.mustChangePassword);
                                    const isResending = resendingEmail === member.email;
                                    const canPromoteToAdmin =
                                        member.role === 'admin' ||
                                        orgUsers.filter(
                                            (m) => m.role === 'admin' && m.email.toLowerCase() !== member.email.toLowerCase()
                                        ).length < MAX_ADMINS;

                                    return (
                                        <tr key={member.id}>
                                            <td>
                                                <b>{member.name}</b>
                                                <small className="table-sub">{member.email}</small>
                                            </td>
                                            <td>
                                                {canManage ? (
                                                    <select
                                                        aria-label={`Role for ${member.name}`}
                                                        value={member.role}
                                                        onChange={(e) =>
                                                            handleRoleChange(member.email, e.target.value as Role)
                                                        }
                                                    >
                                                        <option value="admin" disabled={!canPromoteToAdmin}>
                                                            Admin
                                                        </option>
                                                        <option value="auditor">Auditor</option>
                                                        <option value="viewer">Viewer</option>
                                                    </select>
                                                ) : (
                                                    member.role
                                                )}
                                            </td>
                                            <td>
                                                <Badge
                                                    tone={
                                                        member.mustChangePassword
                                                            ? 'warning'
                                                            : member.status === 'active'
                                                                ? 'success'
                                                                : 'warning'
                                                    }
                                                >
                                                    {member.mustChangePassword ? 'temp password' : member.status}
                                                </Badge>
                                            </td>
                                            <td>{member.lastLogin}</td>
                                            <td>
                                                {canManage && (
                                                    <div className="actions" style={{ gap: 6 }}>
                                                        {isPendingInvite && (
                                                            <button
                                                                type="button"
                                                                className="btn secondary"
                                                                disabled={isResending}
                                                                title={`Resend invite email to ${member.email}`}
                                                                onClick={() => handleResendInvite(member)}
                                                            >
                                                                <RotateCw size={14} />
                                                                <span>{isResending ? 'Sending...' : 'Resend invite'}</span>
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="btn secondary"
                                                            disabled={isSelf}
                                                            title={
                                                                isSelf
                                                                    ? 'Cannot remove your own active session'
                                                                    : `Remove ${member.name}`
                                                            }
                                                            onClick={() => handleRemove(member.email, member.name)}
                                                        >
                                                            <Trash2 size={14} />
                                                            <span>Remove</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>
        </>
    );
}