import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Building2,
    KeyRound,
    Mail,
    ShieldCheck,
    UserPlus,
} from 'lucide-react';
import { useAuth, type Role } from '../../auth/AuthProvider';
import PasswordInput from '../dashboard/PasswordInput';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset' | 'set-new-password';

export default function Login() {
    const {
        inviteNotices,
        signInWithCredentials,
        completeTemporaryPasswordChange,
        signUp,
        requestPasswordReset,
        resetPassword,
    } = useAuth();
    const nav = useNavigate();
    const location = useLocation();

    const redirectTarget =
        (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

    const [mode, setMode] = useState<AuthMode>('signin');

    // Sign-in fields
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    // First-time temporary password -> New password & Confirm password fields
    const [pendingTempEmail, setPendingTempEmail] = useState('');
    const [pendingTempPassword, setPendingTempPassword] = useState('');
    const [firstNewPassword, setFirstNewPassword] = useState('');
    const [firstConfirmPassword, setFirstConfirmPassword] = useState('');

    // Sign-up fields
    const [fullName, setFullName] = useState('');
    const [signupEmail, setSignupEmail] = useState('');
    const [organisation, setOrganisation] = useState('Biits Technologies');
    const [signupRole, setSignupRole] = useState<Role>('viewer');
    const [signupPassword, setSignupPassword] = useState('');

    // Forgot & Reset password fields
    const [resetEmail, setResetEmail] = useState('');
    const [resetCode, setResetCode] = useState('');
    const [generatedCodeHint, setGeneratedCodeHint] = useState<string | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [error, setError] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    const switchMode = (nextMode: AuthMode) => {
        setMode(nextMode);
        setError(null);
        setStatusMessage(null);
    };

    const goAfterAuth = () => {
        nav(redirectTarget, { replace: true });
    };

    const handleSignInSubmit = (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        const res = signInWithCredentials(loginEmail, loginPassword);
        if (res.ok) {
            goAfterAuth();
            return;
        }
        if ('requiresPasswordChange' in res && res.requiresPasswordChange) {
            setPendingTempEmail(res.email);
            setPendingTempPassword(loginPassword);
            setFirstNewPassword('');
            setFirstConfirmPassword('');
            setStatusMessage(
                `Temporary password verified for ${res.email}. Set your new password below.`
            );
            setMode('set-new-password');
            return;
        }
        setError(('error' in res && res.error) || 'Unable to sign in.');
    };

    const handleSetNewPasswordSubmit = (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        const res = completeTemporaryPasswordChange(
            pendingTempEmail,
            pendingTempPassword,
            firstNewPassword,
            firstConfirmPassword
        );
        if (!res.ok) {
            setError(res.error || 'Could not update password.');
            return;
        }
        goAfterAuth();
    };

    const handleSignUpSubmit = (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        const res = signUp({
            name: fullName,
            email: signupEmail,
            organisation,
            role: signupRole,
            password: signupPassword,
        });
        if (!res.ok) {
            setError(res.error || 'Could not create account.');
            return;
        }
        goAfterAuth();
    };

    const handleForgotSubmit = (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setStatusMessage(null);
        const res = requestPasswordReset(resetEmail);
        if (!res.ok) {
            setError(res.error || 'Could not send reset code.');
            return;
        }
        setGeneratedCodeHint(res.resetCode || null);
        setResetCode(res.resetCode || '');
        setStatusMessage(
            `Reset code generated for ${resetEmail.trim()}. Enter it below to set a new password.`
        );
        setMode('reset');
    };

    const handleResetSubmit = (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        if (newPassword !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        const res = resetPassword(resetEmail, resetCode, newPassword);
        if (!res.ok) {
            setError(res.error || 'Could not reset password.');
            return;
        }
        goAfterAuth();
    };

    const targetedNoticeForPending = inviteNotices.find(
        (n) => n.to.toLowerCase() === pendingTempEmail.trim().toLowerCase()
    );

    return (
        <div className="login-page">
            <div className="login-brand">
                <div className="brand-mark">ISO</div>
                <span>Audit Assistant</span>
            </div>

            <div className="login-card">
                <div className="login-icon">
                    {mode === 'signup' ? (
                        <UserPlus size={24} />
                    ) : mode === 'forgot' || mode === 'reset' || mode === 'set-new-password' ? (
                        <KeyRound size={24} />
                    ) : (
                        <ShieldCheck size={24} />
                    )}
                </div>

                {mode === 'signin' && (
                    <>
                        <h1>Welcome back</h1>
                        <p>Sign in to your organisation&apos;s audit workspace.</p>

                        <form onSubmit={handleSignInSubmit}>
                            <div className="form-field">
                                <label htmlFor="login-email">Work email</label>
                                <input
                                    id="login-email"
                                    type="email"
                                    placeholder="name@company.com"
                                    value={loginEmail}
                                    onChange={(e) => setLoginEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="login-password">Password or temporary password</label>
                                <PasswordInput
                                    id="login-password"
                                    placeholder="Enter your password"
                                    value={loginPassword}
                                    onChange={(e) => setLoginPassword(e.target.value)}
                                    autoComplete="current-password"
                                    required
                                />
                            </div>

                            {error && <div className="info-box">{error}</div>}

                            <button type="submit" className="btn primary full">
                                <Mail size={15} /> Sign in
                            </button>
                        </form>

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                gap: '12px',
                                marginTop: '14px',
                                fontSize: '12px',
                            }}
                        >
                            <button
                                type="button"
                                className="text-link"
                                style={{ background: 'none', border: 0, padding: 0 }}
                                onClick={() => {
                                    setResetEmail(loginEmail);
                                    switchMode('forgot');
                                }}
                            >
                                Forgot password?
                            </button>
                            <button
                                type="button"
                                className="text-link"
                                style={{ background: 'none', border: 0, padding: 0 }}
                                onClick={() => switchMode('signup')}
                            >
                                Create account
                            </button>
                        </div>
                    </>
                )}

                {mode === 'set-new-password' && (
                    <>
                        <h1>Set your password</h1>
                        <p>Create a new password to activate your account.</p>

                        {statusMessage && <div className="info-box">{statusMessage}</div>}
                        {targetedNoticeForPending && (
                            <div className="info-box">
                                <div>
                                    Invite sent to <b>{targetedNoticeForPending.to}</b> · Temp password:{' '}
                                    <code>{targetedNoticeForPending.tempPassword}</code>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleSetNewPasswordSubmit}>
                            <div className="form-field">
                                <label htmlFor="first-temp-password">Temporary password</label>
                                <PasswordInput
                                    id="first-temp-password"
                                    value={pendingTempPassword}
                                    onChange={(e) => setPendingTempPassword(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="first-new-password">New password</label>
                                <PasswordInput
                                    id="first-new-password"
                                    placeholder="At least 6 characters"
                                    value={firstNewPassword}
                                    onChange={(e) => setFirstNewPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="first-confirm-password">Confirm password</label>
                                <PasswordInput
                                    id="first-confirm-password"
                                    placeholder="Re-enter new password"
                                    value={firstConfirmPassword}
                                    onChange={(e) => setFirstConfirmPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </div>

                            {error && <div className="info-box">{error}</div>}

                            <button type="submit" className="btn primary full">
                                Save new password &amp; enter workspace
                            </button>
                        </form>

                        <div style={{ marginTop: '14px', textAlign: 'center', fontSize: '12px' }}>
                            <button
                                type="button"
                                className="text-link"
                                style={{ background: 'none', border: 0, padding: 0 }}
                                onClick={() => switchMode('signin')}
                            >
                                Back to sign in
                            </button>
                        </div>
                    </>
                )}

                {mode === 'signup' && (
                    <>
                        <h1>Create account</h1>
                        <p>Set up a new local workspace account.</p>

                        <form onSubmit={handleSignUpSubmit}>
                            <div className="form-field">
                                <label htmlFor="signup-name">Full name</label>
                                <input
                                    id="signup-name"
                                    type="text"
                                    placeholder="Jordan Patel"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="signup-email">Work email</label>
                                <input
                                    id="signup-email"
                                    type="email"
                                    placeholder="jordan@company.com"
                                    value={signupEmail}
                                    onChange={(e) => setSignupEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="signup-org">Organisation</label>
                                <input
                                    id="signup-org"
                                    type="text"
                                    value={organisation}
                                    onChange={(e) => setOrganisation(e.target.value)}
                                />
                            </div>


                            <div className="form-field">
                                <label htmlFor="signup-password">Password</label>
                                <PasswordInput
                                    id="signup-password"
                                    placeholder="At least 6 characters"
                                    value={signupPassword}
                                    onChange={(e) => setSignupPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </div>

                            {error && <div className="info-box">{error}</div>}

                            <button type="submit" className="btn primary full">
                                <Building2 size={16} /> Create account &amp; continue
                            </button>
                        </form>

                        <div style={{ marginTop: '14px', textAlign: 'center', fontSize: '12px' }}>
                            <button
                                type="button"
                                className="text-link"
                                style={{ background: 'none', border: 0, padding: 0 }}
                                onClick={() => switchMode('signin')}
                            >
                                Already have an account? Sign in
                            </button>
                        </div>
                    </>
                )}

                {mode === 'forgot' && (
                    <>
                        <h1>Forgot password</h1>
                        <p>Enter your email to receive a password reset code.</p>

                        <form onSubmit={handleForgotSubmit}>
                            <div className="form-field">
                                <label htmlFor="forgot-email">Account email</label>
                                <input
                                    id="forgot-email"
                                    type="email"
                                    placeholder="name@company.com"
                                    value={resetEmail}
                                    onChange={(e) => setResetEmail(e.target.value)}
                                    required
                                />
                            </div>

                            {error && <div className="info-box">{error}</div>}

                            <button type="submit" className="btn primary full">
                                Send reset code
                            </button>
                        </form>

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                gap: '12px',
                                marginTop: '14px',
                                fontSize: '12px',
                            }}
                        >
                            <button
                                type="button"
                                className="text-link"
                                style={{ background: 'none', border: 0, padding: 0 }}
                                onClick={() => switchMode('signin')}
                            >
                                <ArrowLeft size={13} style={{ verticalAlign: 'middle' }} /> Back to sign in
                            </button>
                            <button
                                type="button"
                                className="text-link"
                                style={{ background: 'none', border: 0, padding: 0 }}
                                onClick={() => switchMode('reset')}
                            >
                                Have a code? Reset now
                            </button>
                        </div>
                    </>
                )}

                {mode === 'reset' && (
                    <>
                        <h1>Reset password</h1>
                        <p>Enter your reset code and choose a new password.</p>

                        {statusMessage && <div className="info-box">{statusMessage}</div>}
                        {generatedCodeHint && (
                            <div className="info-box">
                                Local demo reset code: <strong>{generatedCodeHint}</strong>
                            </div>
                        )}

                        <form onSubmit={handleResetSubmit}>
                            <div className="form-field">
                                <label htmlFor="reset-email">Account email</label>
                                <input
                                    id="reset-email"
                                    type="email"
                                    placeholder="name@company.com"
                                    value={resetEmail}
                                    onChange={(e) => setResetEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="reset-code">Reset code</label>
                                <input
                                    id="reset-code"
                                    type="text"
                                    placeholder="6-digit code"
                                    value={resetCode}
                                    onChange={(e) => setResetCode(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="new-password">New password</label>
                                <PasswordInput
                                    id="new-password"
                                    placeholder="At least 6 characters"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="confirm-password">Confirm new password</label>
                                <PasswordInput
                                    id="confirm-password"
                                    placeholder="Re-enter new password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </div>

                            {error && <div className="info-box">{error}</div>}

                            <button type="submit" className="btn primary full">
                                Update password &amp; sign in
                            </button>
                        </form>

                        <div style={{ marginTop: '14px', textAlign: 'center', fontSize: '12px' }}>
                            <button
                                type="button"
                                className="text-link"
                                style={{ background: 'none', border: 0, padding: 0 }}
                                onClick={() => switchMode('signin')}
                            >
                                Back to sign in
                            </button>
                        </div>
                    </>
                )}

                <div className="login-note">
                    Local demo mode · Keycloak OIDC integration is configured as a backend connection point.
                </div>
            </div>

            <div className="login-footer">Private deployment · Internal network only</div>
        </div>
    );
}