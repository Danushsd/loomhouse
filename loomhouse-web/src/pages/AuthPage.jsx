import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api';
import AuthBackground from '../components/AuthBackground';

function LoomhouseLogo({ size = 48, animateTowers = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="LOOMHOUSE Logo"
    >
      <rect
        x="18"
        y="10"
        width="10"
        height="44"
        rx="5"
        fill="#1e4937"
        className={animateTowers ? 'loom-tower-bar' : ''}
      />
      <rect
        x="36"
        y="22"
        width="10"
        height="32"
        rx="5"
        fill="#1e4937"
        className={animateTowers ? 'loom-tower-bar' : ''}
      />
    </svg>
  );
}

function CircleBackButton({ onClick, ariaLabel = 'Back' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      style={{
        width: '36px',
        height: '36px',
        padding: 0,
        borderRadius: '50%',
        border: '1px solid #d5cfc4',
        backgroundColor: '#f7f4ef',
        color: '#1f4d3a',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        flexShrink: 0,
        transition: 'background-color 0.15s ease',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#dfece2')}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#f7f4ef')}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ display: 'block' }}
      >
        <polyline points="15 18 9 12 15 6" />
      </svg>
    </button>
  );
}

function PasswordInput({ name, autoComplete, placeholder, value, onChange }) {
  const [show, setShow] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <input
        type={show ? 'text' : 'password'}
        name={name}
        autoComplete={autoComplete}
        className="form-input"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        style={{ paddingRight: '42px' }}
      />
      <button
        type="button"
        onClick={() => setShow((prev) => !prev)}
        aria-label={show ? 'Hide password' : 'Show password'}
        style={{
          position: 'absolute',
          right: '10px',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          padding: '4px',
          cursor: 'pointer',
          color: '#6b7280',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {show ? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

const getPasswordChecks = (pwd) => ({
  length: pwd.length >= 8,
  upper: /[A-Z]/.test(pwd),
  number: /\d/.test(pwd),
  special: /[^A-Za-z0-9]/.test(pwd),
});

const validateStrongPassword = (pwd) => {
  const c = getPasswordChecks(pwd);
  if (!c.length) return 'Password must be at least 8 characters long.';
  if (!c.upper) return 'Password must include at least 1 capital letter (A-Z).';
  if (!c.number) return 'Password must include at least 1 number (0-9).';
  if (!c.special) return 'Password must include at least 1 special character (e.g. !@#$%).';
  return null;
};

function PasswordChecklist({ password }) {
  if (!password) return null;
  const checks = getPasswordChecks(password);
  const items = [
    { ok: checks.length, label: 'At least 8 characters' },
    { ok: checks.upper, label: 'At least 1 capital letter (A-Z)' },
    { ok: checks.number, label: 'At least 1 number (0-9)' },
    { ok: checks.special, label: 'At least 1 special character (!@#$%)' },
  ];

  return (
    <div style={{ marginTop: '6px', display: 'grid', gap: '3px', fontSize: '12px' }}>
      {items.map((item) => (
        <div
          key={item.label}
          style={{
            color: item.ok ? '#1f4d3a' : '#6b7280',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontWeight: item.ok ? 600 : 400,
          }}
        >
          <span>{item.ok ? '✓' : '•'}</span>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

const getAuthViewFromHash = () => {
  const hash = window.location.hash;
  if (hash === '#signup') return 'signup';
  if (hash === '#forgot') return 'forgot';
  return 'login';
};

export default function AuthPage({ onAuthSuccess, paused = false }) {
  const [view, setView] = useState(getAuthViewFromHash);
  const [signupStep, setSignupStep] = useState(1);

  const [loading, setLoading] = useState(false);
  const [isWeakNetwork, setIsWeakNetwork] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Login form
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Signup form (Phone + Mandatory OTP first, then Name, Email, Password, Confirm Password)
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [signupOtpInput, setSignupOtpInput] = useState('');
  const [signupOtpSent, setSignupOtpSent] = useState(false);
  const [signupPhoneVerified, setSignupPhoneVerified] = useState(false);
  const [signupDevOtpHint, setSignupDevOtpHint] = useState('');

  // Forgot password OTP state
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpGenerated, setOtpGenerated] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const resetMessages = () => {
    setError('');
    setInfo('');
  };

  const goToView = useCallback((nextView) => {
    resetMessages();
    const targetHash = nextView === 'login' ? '' : `#${nextView}`;
    const currentUrl = window.location.pathname + window.location.search + targetHash;
    if (window.location.hash !== targetHash) {
      window.history.pushState({ authView: nextView }, '', currentUrl);
    }
    setView(nextView);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      resetMessages();
      setSignupStep(1);
      setView(getAuthViewFromHash());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const checkConnection = () => {
      setIsWeakNetwork(!navigator.onLine);
    };

    checkConnection();
    window.addEventListener('online', checkConnection);
    window.addEventListener('offline', checkConnection);

    return () => {
      window.removeEventListener('online', checkConnection);
      window.removeEventListener('offline', checkConnection);
    };
  }, []);

  const sanitizePhone = (val) => val.replace(/\D/g, '').slice(0, 10);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setError('Please enter your email or 10-digit mobile number and password.');
      return;
    }

    const looksLikePhone = /^\d+$/.test(trimmed.replace(/[\s\-+]/g, ''));
    if (looksLikePhone && sanitizePhone(trimmed).length !== 10) {
      setError('Mobile number must be exactly 10 digits.');
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: trimmed,
          identifier: trimmed,
          password,
        }),
      });

      localStorage.setItem('loomhouse_token', data.token);
      localStorage.setItem('loomhouse_user', JSON.stringify(data.user));
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Signup Step 1a: Send OTP to mobile number
  const handleSendSignupOtp = async () => {
    resetMessages();
    const cleanPhone = sanitizePhone(formData.phone);
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest('/auth/signup/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone }),
      });
      setSignupOtpSent(true);
      setSignupPhoneVerified(false);
      setSignupOtpInput('');
      setSignupDevOtpHint(data.devOtp || '');
      setInfo('6-digit OTP sent to your mobile number. Enter it below to verify.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Signup Step 1b: Verify OTP before allowing Step 2
  const handleVerifySignupOtp = async () => {
    resetMessages();
    if (!/^\d{6}$/.test(signupOtpInput)) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    try {
      setLoading(true);
      await apiRequest('/auth/signup/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          phone: sanitizePhone(formData.phone),
          otp: signupOtpInput,
        }),
      });
      setSignupPhoneVerified(true);
      setSignupDevOtpHint('');
      setInfo('Mobile number verified! Now finish creating your account.');
      setSignupStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Signup Step 2: Submit account details
  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!signupPhoneVerified) {
      setError('Please verify your mobile number with OTP first.');
      setSignupStep(1);
      return;
    }

    if (!formData.username.trim() || !formData.email.trim() || !formData.password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (!formData.email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    const passwordError = validateStrongPassword(formData.password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          username: formData.username.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: sanitizePhone(formData.phone),
          password: formData.password,
          confirmPassword: formData.confirmPassword,
        }),
      });

      localStorage.setItem('loomhouse_token', data.token);
      localStorage.setItem('loomhouse_user', JSON.stringify(data.user));
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateOtp = async () => {
    resetMessages();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest('/auth/forgot-password/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      setOtpGenerated(true);
      setOtpVerified(false);
      setDevOtpHint(data.devOtp || '');
      setInfo('6-digit OTP generated! Enter it below to verify.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    resetMessages();
    if (!/^\d{6}$/.test(otpInput)) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    try {
      setLoading(true);
      await apiRequest('/auth/forgot-password/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail.trim(), otp: otpInput }),
      });
      setOtpVerified(true);
      setInfo('OTP verified! Now set your new password.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    resetMessages();

    const passwordError = validateStrongPassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    try {
      setLoading(true);
      await apiRequest('/auth/forgot-password/reset', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail.trim(), newPassword }),
      });
      setInfo('Password updated! Please log in with your new password.');
      setOtpGenerated(false);
      setOtpVerified(false);
      setOtpInput('');
      setNewPassword('');
      setDevOtpHint('');
      goToView('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const rectBtnStyle = { width: '100%', borderRadius: '8px' };

  return (
    <div className="auth-wrapper">
      <AuthBackground paused={paused} />
      <div className="auth-header">LOOMHOUSE</div>

      {isWeakNetwork && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(247, 244, 239, 0.78)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            gap: '12px',
          }}
        >
          <LoomhouseLogo size={58} animateTowers={true} />
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#1f4d3a' }}>
            Weak network detected… reconnecting
          </span>
        </div>
      )}

      <div className="auth-center">
        <div key={`${view}-${signupStep}`} className="auth-card ios-sheet-pop">
          {/* ---------------- VIEW 1: LOGIN ---------------- */}
          {view === 'login' && (
            <>
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '26px', fontWeight: 700, margin: '0 0 6px 0', color: '#161817' }}>
                  Welcome back
                </h1>
                <p style={{ fontSize: '13.5px', color: 'var(--text-muted, #6b7280)', margin: 0 }}>
                  Log in to browse products and track your orders
                </p>
              </div>

              {error && (
                <div
                  style={{
                    background: '#f8e0da',
                    color: '#a63a24',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '14px',
                  }}
                >
                  {error}
                </div>
              )}

              {info && (
                <div
                  style={{
                    background: '#dfece2',
                    color: '#1f4d3a',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '14px',
                  }}
                >
                  {info}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} autoComplete="off">
                <div className="form-group">
                  <label className="form-label">Email or mobile number</label>
                  <input
                    type="text"
                    name="loomhouse_login_id"
                    autoComplete="off"
                    className="form-input"
                    placeholder="you@example.com or 10-digit mobile"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <PasswordInput
                    name="loomhouse_login_pass"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  style={rectBtnStyle}
                  disabled={loading}
                >
                  {loading ? 'Logging in...' : 'Log In'}
                </button>
              </form>

              <div style={{ textAlign: 'center', marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail('');
                    setOtpGenerated(false);
                    setOtpVerified(false);
                    setOtpInput('');
                    setDevOtpHint('');
                    goToView('forgot');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--green-dark, #1f4d3a)',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <div style={{ marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{
                    ...rectBtnStyle,
                    borderColor: '#d5cfc4',
                    color: '#161817',
                  }}
                  onClick={() => {
                    setFormData({
                      username: '',
                      email: '',
                      phone: '',
                      password: '',
                      confirmPassword: '',
                    });
                    setSignupOtpInput('');
                    setSignupOtpSent(false);
                    setSignupPhoneVerified(false);
                    setSignupDevOtpHint('');
                    setSignupStep(1);
                    goToView('signup');
                  }}
                >
                  Sign Up
                </button>
              </div>
            </>
          )}

          {/* ---------------- VIEW 2: PHONE + MANDATORY OTP SIGNUP ---------------- */}
          {view === 'signup' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <CircleBackButton
                  ariaLabel="Back"
                  onClick={() => {
                    resetMessages();
                    if (signupStep === 2) {
                      setSignupStep(1);
                    } else {
                      goToView('login');
                    }
                  }}
                />
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: 0 }}>
                  {signupStep === 1 ? 'Verify your mobile number' : 'Finish creating account'}
                </h1>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>
                {signupStep === 1
                  ? 'Enter your 10-digit mobile number. OTP verification is mandatory to create a new account.'
                  : 'Mobile verified! Add your name, email address, and password.'}
              </p>

              {error && (
                <div
                  style={{
                    background: '#f8e0da',
                    color: '#a63a24',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '14px',
                  }}
                >
                  {error}
                </div>
              )}

              {info && (
                <div
                  style={{
                    background: '#dfece2',
                    color: '#1f4d3a',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '14px',
                  }}
                >
                  {info}
                  {signupDevOtpHint && (
                    <div style={{ marginTop: '4px', fontWeight: 700 }}>
                      Test OTP: {signupDevOtpHint}
                    </div>
                  )}
                </div>
              )}

              {signupStep === 1 ? (
                <div autoComplete="off">
                  <div className="form-group">
                    <label className="form-label">Mobile number (10 digits)</label>
                    <input
                      type="tel"
                      name="loomhouse_signup_phone"
                      autoComplete="off"
                      inputMode="numeric"
                      maxLength={10}
                      className="form-input"
                      placeholder="9000000000"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData((p) => ({ ...p, phone: sanitizePhone(e.target.value) }));
                        setSignupPhoneVerified(false);
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ ...rectBtnStyle, marginBottom: '14px' }}
                    onClick={handleSendSignupOtp}
                    disabled={loading}
                  >
                    {loading
                      ? 'Sending OTP...'
                      : signupOtpSent
                        ? 'Resend OTP'
                        : 'Send OTP'}
                  </button>

                  {signupOtpSent && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Enter 6-digit OTP</label>
                        <input
                          type="text"
                          name="loomhouse_signup_otp"
                          autoComplete="one-time-code"
                          inputMode="numeric"
                          maxLength={6}
                          className="form-input"
                          placeholder="000000"
                          value={signupOtpInput}
                          onChange={(e) =>
                            setSignupOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                        />
                      </div>

                      <button
                        type="button"
                        className="btn-secondary"
                        style={rectBtnStyle}
                        onClick={handleVerifySignupOtp}
                        disabled={loading}
                      >
                        {loading ? 'Verifying...' : 'Verify OTP & Continue'}
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSignupSubmit} autoComplete="off">
                  <div className="form-group">
                    <label className="form-label">Full Name / Username</label>
                    <input
                      type="text"
                      name="loomhouse_signup_name"
                      autoComplete="off"
                      className="form-input"
                      placeholder="Enter your name"
                      value={formData.username}
                      onChange={(e) => setFormData((p) => ({ ...p, username: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email ID</label>
                    <input
                      type="email"
                      name="loomhouse_signup_email"
                      autoComplete="off"
                      className="form-input"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <PasswordInput
                      name="loomhouse_signup_pass"
                      autoComplete="new-password"
                      placeholder="8+ chars, 1 capital, 1 number, 1 symbol"
                      value={formData.password}
                      onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                    />
                    <PasswordChecklist password={formData.password} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm Password</label>
                    <PasswordInput
                      name="loomhouse_signup_confirm_pass"
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={formData.confirmPassword}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, confirmPassword: e.target.value }))
                      }
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    style={rectBtnStyle}
                    disabled={loading}
                  >
                    {loading ? 'Creating account...' : 'Create Account'}
                  </button>
                </form>
              )}
            </>
          )}

          {/* ---------------- VIEW 3: FORGOT PASSWORD (6-DIGIT OTP) ---------------- */}
          {view === 'forgot' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <CircleBackButton ariaLabel="Back to Log in" onClick={() => goToView('login')} />
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: 0 }}>Forgot password</h1>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>
                Enter your registered email to receive a 6-digit verification code and set a new password.
              </p>

              {error && (
                <div
                  style={{
                    background: '#f8e0da',
                    color: '#a63a24',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '12px',
                  }}
                >
                  {error}
                </div>
              )}

              {info && (
                <div
                  style={{
                    background: '#dfece2',
                    color: '#1f4d3a',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '12px',
                  }}
                >
                  {info}
                  {devOtpHint && (
                    <div style={{ marginTop: '4px', fontWeight: 700 }}>
                      Test OTP: {devOtpHint}
                    </div>
                  )}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email address</label>
                <input
                  type="email"
                  name="loomhouse_forgot_email"
                  autoComplete="off"
                  className="form-input"
                  placeholder="Enter your email address"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  disabled={otpVerified}
                />
              </div>

              {!otpVerified && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ ...rectBtnStyle, marginBottom: '14px' }}
                  onClick={handleGenerateOtp}
                  disabled={loading}
                >
                  {loading ? 'Generating OTP...' : otpGenerated ? 'Resend OTP' : 'Generate OTP'}
                </button>
              )}

              {otpGenerated && !otpVerified && (
                <>
                  <div className="form-group">
                    <label className="form-label">Enter 6-digit OTP</label>
                    <input
                      type="text"
                      name="loomhouse_forgot_otp"
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      maxLength={6}
                      className="form-input"
                      placeholder="000000"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={rectBtnStyle}
                    onClick={handleVerifyOtp}
                    disabled={loading}
                  >
                    {loading ? 'Verifying...' : 'Verify OTP'}
                  </button>
                </>
              )}

              {otpVerified && (
                <form onSubmit={handleResetPassword} autoComplete="off">
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <PasswordInput
                      name="loomhouse_new_password"
                      autoComplete="new-password"
                      placeholder="8+ chars, 1 capital, 1 number, 1 symbol"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <PasswordChecklist password={newPassword} />
                  </div>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={rectBtnStyle}
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}