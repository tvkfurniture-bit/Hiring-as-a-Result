import React, { useEffect, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, KeyRound, Lock, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { ROUTES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

interface AuthPageProps {
  mode: 'login' | 'register';
  onNavigate: (route: string) => void;
}

export const AuthPages: React.FC<AuthPageProps> = ({ mode, onNavigate }) => {
  const { login, registerClient, capturedReferralCode, showToast, settings } = useAuth();

  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Forgot Password Flow State
  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);

  // Register State
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [sizeBand, setSizeBand] = useState('10-50');
  const [website, setWebsite] = useState('');
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [referralCode, setReferralCode] = useState(capturedReferralCode || '');
  const [regBusy, setRegBusy] = useState(false);

  useEffect(() => {
    if (capturedReferralCode && !referralCode) {
      setReferralCode(capturedReferralCode);
    }
  }, [capturedReferralCode, referralCode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    try {
      const loggedUser = await login(loginEmail, loginPassword);
      if (loggedUser.role === 'ADMIN') onNavigate(ROUTES.ADMIN_DASHBOARD);
      else if (loggedUser.role === 'VALIDATOR') onNavigate(ROUTES.VALIDATOR_WORKBENCH);
      else onNavigate(ROUTES.CLIENT_DASHBOARD);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotBusy(true);
    try {
      const res = await api.requestPasswordReset(forgotEmail);
      showToast('info', res.message);
      setForgotStep(2);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to request reset code.');
    } finally {
      setForgotBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('error', 'New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('error', 'New passwords do not match.');
      return;
    }
    setForgotBusy(true);
    try {
      const res = await api.confirmPasswordReset({
        email: forgotEmail,
        resetCode: resetCode.trim(),
        newPassword
      });
      showToast('success', res.message);
      setShowForgot(false);
      setForgotStep(1);
      setLoginEmail(forgotEmail);
      setLoginPassword('');
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setForgotBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword.length < 8) {
      showToast('error', 'Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirm) {
      showToast('error', 'Passwords do not match.');
      return;
    }
    setRegBusy(true);
    try {
      await registerClient({
        companyName,
        industry,
        sizeBand,
        website,
        fullName,
        email: regEmail,
        billingEmail: billingEmail || regEmail,
        password: regPassword,
        referralCode
      });
      onNavigate(ROUTES.CLIENT_DASHBOARD);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setRegBusy(false);
    }
  };

  if (mode === 'login') {
    return (
      <div className="section">
        <div className="container" style={{ maxWidth: 460 }}>
          <div className="card" style={{ padding: 28 }}>
            {showForgot ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <ShieldCheck size={24} color="#1D4ED8" />
                  <h1 style={{ fontSize: '1.45rem', margin: 0 }}>Reset Password</h1>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginBottom: 20 }}>
                  {forgotStep === 1
                    ? 'Enter your account email to receive an 8-character verification code.'
                    : `Enter the 8-character code sent to ${forgotEmail} and choose your new password.`}
                </p>

                {forgotStep === 1 ? (
                  <form onSubmit={handleRequestResetCode}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="forgot-email">Account Email</label>
                      <input
                        id="forgot-email"
                        type="email"
                        required
                        className="form-input"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="you@company.com"
                        autoComplete="email"
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={forgotBusy}>
                      {forgotBusy ? <span className="spinner" /> : <Mail size={16} />}
                      Send Verification Code
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmReset}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reset-code">Verification Code *</label>
                      <input
                        id="reset-code"
                        required
                        className="form-input mono"
                        style={{ letterSpacing: 2, textTransform: 'uppercase' }}
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                        placeholder="8-CHAR CODE"
                        maxLength={12}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="new-pwd">New Password (min 8 chars) *</label>
                      <input
                        id="new-pwd"
                        type="password"
                        required
                        minLength={8}
                        className="form-input"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="confirm-new-pwd">Confirm New Password *</label>
                      <input
                        id="confirm-new-pwd"
                        type="password"
                        required
                        minLength={8}
                        className="form-input"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={forgotBusy}>
                      {forgotBusy ? <span className="spinner" /> : <CheckCircle2 size={16} />}
                      Reset Password &amp; Continue
                    </button>
                  </form>
                )}

                <div style={{ marginTop: 18, textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgot(false);
                      setForgotStep(1);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--ink-secondary)',
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <ArrowLeft size={14} /> Back to Sign In
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <KeyRound size={22} color="#1D4ED8" />
                  <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Sign In</h1>
                </div>
                <p style={{ fontSize: '0.9rem', marginBottom: 20 }}>
                  Access your Client Shortlist Room, Human Validator Workbench, or Admin Command Centre.
                </p>

                <form onSubmit={handleLogin}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="login-email">Email Address</label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      className="form-input"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      autoComplete="email"
                    />
                  </div>

                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="form-label" htmlFor="login-pwd" style={{ margin: 0 }}>Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(loginEmail);
                          setShowForgot(true);
                          setForgotStep(1);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary)',
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      id="login-pwd"
                      type="password"
                      required
                      className="form-input"
                      style={{ marginTop: 6 }}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      autoComplete="current-password"
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loginBusy}>
                    {loginBusy ? <span className="spinner" /> : <Lock size={16} />}
                    Sign In
                  </button>
                </form>

                <div
                  style={{
                    marginTop: 20,
                    paddingTop: 16,
                    borderTop: '1px solid var(--border)',
                    fontSize: '0.86rem',
                    textAlign: 'center'
                  }}
                >
                  Need to hire 3 qualified candidates?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate(ROUTES.REGISTER)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    Create a Company Account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="card" style={{ padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Building2 size={24} color="#1D4ED8" />
            <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Create Company Account</h1>
          </div>
          <p style={{ fontSize: '0.92rem', marginBottom: 20 }}>
            Register your company to submit role requests, review 3 human-validated finalists, and
            track outcome-based invoices.
          </p>

          {referralCode && (
            <div className="alert alert-success">
              Referral code <strong className="mono">{referralCode}</strong> applied — your account
              will qualify for a {settings.CURRENCY} {settings.REFERRAL_REWARD_AMOUNT || 250} credit
              after your first paid invoice.
            </div>
          )}

          <form onSubmit={handleRegister}>
            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-comp">Company Name *</label>
                <input
                  id="reg-comp"
                  required
                  className="form-input"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-ind">Industry</label>
                <input
                  id="reg-ind"
                  className="form-input"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. SaaS, FinTech, Healthcare"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-size">Company Size</label>
                <select
                  id="reg-size"
                  className="form-select"
                  value={sizeBand}
                  onChange={(e) => setSizeBand(e.target.value)}
                >
                  <option value="1-10">1–10 employees</option>
                  <option value="10-50">10–50 employees</option>
                  <option value="51-250">51–250 employees</option>
                  <option value="250+">250+ employees</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-web">Website (Optional)</label>
                <input
                  id="reg-web"
                  className="form-input"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://company.com"
                />
              </div>
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">Your Full Name *</label>
                <input
                  id="reg-name"
                  required
                  className="form-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">Work Email *</label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  className="form-input"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-bemail">Billing Email (Optional)</label>
                <input
                  id="reg-bemail"
                  type="email"
                  className="form-input"
                  value={billingEmail}
                  onChange={(e) => setBillingEmail(e.target.value)}
                  placeholder="Defaults to work email"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-ref">Referral Code (Optional)</label>
                <input
                  id="reg-ref"
                  className="form-input mono"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="HAR-XXXXXX"
                />
              </div>
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-pwd">Password (min 8 chars) *</label>
                <input
                  id="reg-pwd"
                  type="password"
                  required
                  minLength={8}
                  className="form-input"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-cpwd">Confirm Password *</label>
                <input
                  id="reg-cpwd"
                  type="password"
                  required
                  minLength={8}
                  className="form-input"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                />
              </div>
            </div>

            <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
              By creating an account, you agree to our{' '}
              <a
                href={`#${ROUTES.TERMS}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(ROUTES.TERMS);
                }}
              >
                Terms &amp; Conditions
              </a>{' '}
              and{' '}
              <a
                href={`#${ROUTES.PRIVACY}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(ROUTES.PRIVACY);
                }}
              >
                Privacy Policy
              </a>
              .
            </p>

            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={regBusy}>
              {regBusy ? <span className="spinner" /> : <UserPlus size={18} />}
              Create Account &amp; Enter Dashboard
            </button>
          </form>

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
              textAlign: 'center',
              fontSize: '0.86rem'
            }}
          >
            Already registered?{' '}
            <button
              type="button"
              onClick={() => onNavigate(ROUTES.LOGIN)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0
              }}
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
