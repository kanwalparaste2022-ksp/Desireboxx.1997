import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';

export const AuthView: React.FC = () => {
  const {
    authInitialTab,
    signInWithGoogle,
    authLoading,
    googleOAuthStatus,
    setSessionToken,
    navigate,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<'login' | 'register' | 'recovery' | 'admin'>(authInitialTab);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [otpRequired, setOtpRequired] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState<string | null>(null);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'buyer' | 'seller'>('buyer');
  const [regCountry, setRegCountry] = useState('India');
  const [regReferral, setRegReferral] = useState('');
  const [regBio, setRegBio] = useState('');
  const [regPayoutMethod, setRegPayoutMethod] = useState('bank_transfer');
  const [regPayoutDetails, setRegPayoutDetails] = useState('');

  // Recovery state
  const [recEmail, setRecEmail] = useState('');
  const [recCode, setRecCode] = useState('');
  const [recNewPassword, setRecNewPassword] = useState('');
  const [recStep, setRecStep] = useState<'request' | 'confirm'>('request');
  const [recHint, setRecHint] = useState<string | null>(null);

  // Admin Claim / Sign-In state
  const [adminClaimed, setAdminClaimed] = useState<boolean>(false);
  const [adminEnvManaged, setAdminEnvManaged] = useState<boolean>(false);
  const [adminStatusLoaded, setAdminStatusLoaded] = useState<boolean>(false);
  const [adminName, setAdminName] = useState('DesireBoxx Owner');
  const [adminEmail, setAdminEmail] = useState('kanwalparaste2022@gmail.com');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [showAdminPasscode, setShowAdminPasscode] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTab(authInitialTab);
  }, [authInitialTab]);

  useEffect(() => {
    fetch('/api/admin/claim-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setAdminClaimed(Boolean(d.claimed));
          setAdminEnvManaged(Boolean(d.envManaged));
          if (d.ownerEmail) setAdminEmail(d.ownerEmail);
        }
      })
      .catch(() => {})
      .finally(() => setAdminStatusLoaded(true));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          otpCode: otpRequired ? otpCode : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Login failed.');
        return;
      }
      if (data.requiresTwoFactor) {
        setOtpRequired(true);
        setOtpHint(data.otpPreviewHint || null);
        return;
      }
      setSessionToken(data.token, data.user);
      showToast(`Welcome back, ${data.user.name}!`);
      if (data.user.role === 'admin') navigate('admin_dashboard');
      else if (data.user.role === 'seller') navigate('seller_dashboard');
      else navigate('buyer_dashboard');
    } catch {
      setErrorMsg('Network error during sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
          country: regCountry,
          referralCode: regReferral || undefined,
          bio: regRole === 'seller' ? regBio : undefined,
          payoutMethod: regRole === 'seller' ? regPayoutMethod : undefined,
          payoutDetails: regRole === 'seller' ? regPayoutDetails : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Registration failed.');
        return;
      }
      setSessionToken(data.token, data.user);
      showToast(
        `Account created! Verification code: ${data.verificationCodePreview} (verify in dashboard).`
      );
      navigate(data.user.role === 'seller' ? 'seller_dashboard' : 'buyer_dashboard');
    } catch {
      setErrorMsg('Network error during registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (recStep === 'request') {
        const res = await fetch('/api/auth/password-reset/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: recEmail }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Unable to issue recovery token.');
          return;
        }
        setRecHint(data.resetCodePreview || null);
        setRecStep('confirm');
      } else {
        const res = await fetch('/api/auth/password-reset/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: recEmail,
            code: recCode,
            newPassword: recNewPassword,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Password reset failed.');
          return;
        }
        showToast('Password updated! You can now sign in.');
        setTab('login');
        setRecStep('request');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const endpoint = adminClaimed ? '/api/admin/login' : '/api/admin/claim';
      const payload = adminClaimed
        ? { passcode: adminPasscode }
        : { name: adminName, email: adminEmail, passcode: adminPasscode };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Admin authentication failed.');
        return;
      }
      setSessionToken(data.token, data.user);
      setAdminClaimed(true);
      showToast('Signed in to Owner/Admin Dashboard.');
      navigate('admin_dashboard');
    } catch {
      setErrorMsg('Network error during admin authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div
        className="rounded-2xl border p-6 sm:p-8 space-y-6"
        style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
      >
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            DesireBoxx Account Access
          </h1>
          <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
            Buy assets globally, sell templates at 2.9% first-sale commission, or manage platform administration.
          </p>
        </div>

        {/* Google Sign-In */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={authLoading}
            className="w-full py-2.5 px-4 rounded-lg border text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: 'var(--dbx-surface-alt)',
              borderColor: 'var(--dbx-border)',
              color: 'var(--dbx-text)',
            }}
          >
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
            <span>{authLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>
          {googleOAuthStatus && googleOAuthStatus.configured && (
            <p className="text-[11px] text-center" style={{ color: 'var(--dbx-text-muted)' }}>
              Google OAuth 2.0 ready · Owner account enters Admin Panel directly
            </p>
          )}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 p-1 rounded-lg" style={{ backgroundColor: 'var(--dbx-surface-alt)' }}>
          {(
            [
              ['login', 'Login'],
              ['register', 'Sign Up'],
              ['recovery', 'Reset Password'],
              ['admin', 'Owner / Admin'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setErrorMsg(null);
              }}
              className="flex-1 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer"
              style={
                tab === id
                  ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                  : { color: 'var(--dbx-text-muted)' }
              }
            >
              {label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg border border-red-500/40 text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                Email Address
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>

            {otpRequired && (
              <div className="space-y-1">
                <label className="block text-xs font-medium" style={{ color: 'var(--dbx-accent)' }}>
                  2FA Verification Code {otpHint ? `(Preview Code: ${otpHint})` : ''}
                </label>
                <input
                  type="text"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="6-digit code"
                  className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent font-mono-num"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRegRole('buyer')}
                className="py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                style={
                  regRole === 'buyer'
                    ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)', borderColor: 'transparent' }
                    : { borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }
                }
              >
                Buyer Registration
              </button>
              <button
                type="button"
                onClick={() => setRegRole('seller')}
                className="py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                style={
                  regRole === 'seller'
                    ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)', borderColor: 'transparent' }
                    : { borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }
                }
              >
                Seller Registration (2.9% First Sale)
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                  Country
                </label>
                <input
                  type="text"
                  required
                  value={regCountry}
                  onChange={(e) => setRegCountry(e.target.value)}
                  placeholder="India / USA / UK"
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                Email Address
              </label>
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="creator@example.com"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                  Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                  Referral Code (optional)
                </label>
                <input
                  type="text"
                  value={regReferral}
                  onChange={(e) => setRegReferral(e.target.value)}
                  placeholder="DBX-..."
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
              </div>
            </div>

            {regRole === 'seller' && (
              <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--dbx-border)' }}>
                <div className="space-y-1">
                  <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                    Creator / Studio Bio
                  </label>
                  <input
                    type="text"
                    required
                    value={regBio}
                    onChange={(e) => setRegBio(e.target.value)}
                    placeholder="Full-stack templates, UI kits & automation assets"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                    style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                      Preferred Payout Method
                    </label>
                    <select
                      value={regPayoutMethod}
                      onChange={(e) => setRegPayoutMethod(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                      style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                    >
                      <option value="bank_transfer" className="bg-[#1f1f1f] text-white">Bank Transfer</option>
                      <option value="upi" className="bg-[#1f1f1f] text-white">UPI (India)</option>
                      <option value="paypal" className="bg-[#1f1f1f] text-white">PayPal</option>
                      <option value="razorpay_payout" className="bg-[#1f1f1f] text-white">RazorpayX</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                      Payout Account / UPI ID
                    </label>
                    <input
                      type="text"
                      required
                      value={regPayoutDetails}
                      onChange={(e) => setRegPayoutDetails(e.target.value)}
                      placeholder="Account or UPI ID"
                      className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                      style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              {submitting ? 'Creating Account...' : `Create ${regRole === 'seller' ? 'Seller' : 'Buyer'} Account`}
            </button>
          </form>
        )}

        {tab === 'recovery' && (
          <form onSubmit={handleRecovery} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                Account Email
              </label>
              <input
                type="email"
                required
                value={recEmail}
                onChange={(e) => setRecEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>

            {recStep === 'confirm' && (
              <>
                {recHint && (
                  <p className="text-xs font-mono-num" style={{ color: 'var(--dbx-accent)' }}>
                    Recovery token issued: {recHint}
                  </p>
                )}
                <div className="space-y-1">
                  <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                    Recovery Token
                  </label>
                  <input
                    type="text"
                    required
                    value={recCode}
                    onChange={(e) => setRecCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num"
                    style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                    New Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={recNewPassword}
                    onChange={(e) => setRecNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                    style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              {recStep === 'request' ? 'Send Recovery Token' : 'Confirm New Password'}
            </button>
          </form>
        )}

        {tab === 'admin' && (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <div
              className="p-3.5 rounded-xl border flex items-start gap-2.5 text-xs"
              style={{
                backgroundColor: 'var(--dbx-surface-alt)',
                borderColor: 'var(--dbx-border)',
                color: 'var(--dbx-text-muted)',
              }}
            >
              <KeyRound className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--dbx-accent)' }} />
              <div className="space-y-1">
                <p className="font-semibold" style={{ color: 'var(--dbx-text)' }}>
                  {!adminStatusLoaded
                    ? 'Checking Admin Passcode Status...'
                    : adminEnvManaged
                    ? 'Server-Managed Admin Passcode Active'
                    : adminClaimed
                    ? 'Owner / Admin Passcode Login'
                    : 'First-Run Owner Passcode Setup'}
                </p>
                <p>
                  {adminClaimed
                    ? 'Enter your Owner/Admin passcode below (or sign in via Google using the registered owner email).'
                    : 'Create an Owner/Admin passcode (min 8 characters) to lock and initialize the DesireBoxx Administration Dashboard.'}
                </p>
              </div>
            </div>

            {!adminClaimed && adminStatusLoaded && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="admin-owner-name" className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                    Owner Name
                  </label>
                  <input
                    id="admin-owner-name"
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                    style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="admin-owner-email" className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                    Owner Email
                  </label>
                  <input
                    id="admin-owner-email"
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                    style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="admin-passcode-input" className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                {adminClaimed ? 'Admin Passcode' : 'Create Admin Passcode (min 8 chars)'}
              </label>
              <div className="relative">
                <input
                  id="admin-passcode-input"
                  type={showAdminPasscode ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={adminClaimed ? 'current-password' : 'new-password'}
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  placeholder="Enter admin passcode (min 8 chars)"
                  className="w-full pl-3 pr-10 py-2.5 rounded-lg border text-sm bg-transparent"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPasscode((v) => !v)}
                  aria-label={showAdminPasscode ? 'Hide admin passcode' : 'Show admin passcode'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--dbx-text-muted)' }}
                >
                  {showAdminPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !adminStatusLoaded}
              className="w-full py-2.5 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              {submitting
                ? 'Verifying Passcode...'
                : adminClaimed
                ? 'Access Owner Dashboard'
                : 'Claim & Initialize Owner Dashboard'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
