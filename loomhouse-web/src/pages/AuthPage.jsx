import React, { useState } from 'react';
import { apiRequest } from '../api';
import AuthBackground from '../components/AuthBackground';

export default function AuthPage({ onAuthSuccess, paused = false }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    phone: '',
    password: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.email || !formData.password) {
      setError('Please enter your email and password.');
      return;
    }

    if (isSignUp && (!formData.username || !formData.phone)) {
      setError('Please fill in your username and phone number.');
      return;
    }

    try {
      setLoading(true);

      const endpoint = isSignUp ? '/auth/signup' : '/auth/login';
      const payload = isSignUp
        ? formData
        : { email: formData.email, password: formData.password };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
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

  return (
    <div className="auth-wrapper">
      <AuthBackground paused={paused} />
      <div className="auth-header">LOOMHOUSE</div>

      <div className="auth-center">
        <div className="auth-card">
          <h1 style={{ fontSize: '26px', fontWeight: 600, marginBottom: '6px' }}>
            {isSignUp ? 'Create an account' : 'Welcome back'}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>
            {isSignUp
              ? 'Sign up to explore LOOMHOUSE products and place orders'
              : 'Log in to browse products and track your orders'}
          </p>

          {error && (
            <div
              style={{
                background: '#f8e0da',
                color: '#a63a24',
                padding: '10px 12px',
                borderRadius: '8px',
                fontSize: '13px',
                marginBottom: '16px',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {isSignUp && (
              <div className="form-group">
                <label className="form-label">Username</label>
                <input
                  type="text"
                  name="username"
                  className="form-input"
                  placeholder="Enter your name"
                  value={formData.username}
                  onChange={handleChange}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email address</label>
              <input
                type="email"
                name="email"
                className="form-input"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            {isSignUp && (
              <div className="form-group">
                <label className="form-label">Phone number</label>
                <input
                  type="tel"
                  name="phone"
                  className="form-input"
                  placeholder="+91 90000 00000"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                name="password"
                className="form-input"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Log In'}
            </button>
          </form>

          <div style={{ marginTop: '12px' }}>
            {!isSignUp ? (
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%' }}
                onClick={() => {
                  setError('');
                  setIsSignUp(true);
                }}
              >
                Sign Up
              </button>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%' }}
                onClick={() => {
                  setError('');
                  setIsSignUp(false);
                }}
              >
                Back to Log In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}