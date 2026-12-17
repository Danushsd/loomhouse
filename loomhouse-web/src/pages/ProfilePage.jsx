import React, { useState } from 'react';
import { apiRequest } from '../api';

export default function ProfilePage({ user, onUpdateUser, onLogout }) {
  const [formData, setFormData] = useState({
    username: user.username || '',
    email: user.email || '',
    phone: user.phone || '',
  });

  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const sanitizePhone = (val) => val.replace(/\D/g, '').slice(0, 10);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (!formData.username.trim() || !formData.email.trim() || !formData.phone.trim()) {
      setFeedback({ type: 'error', text: 'Username, email, and phone number cannot be empty.' });
      return;
    }

    const cleanPhone = sanitizePhone(formData.phone);
    if (!/^\d{10}$/.test(cleanPhone)) {
      setFeedback({ type: 'error', text: 'Phone number must be exactly 10 digits.' });
      return;
    }

    try {
      setSaving(true);
      const data = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...formData,
          phone: cleanPhone,
        }),
      });

      localStorage.setItem('loomhouse_user', JSON.stringify(data.user));
      onUpdateUser(data.user);
      setFeedback({ type: 'success', text: 'Your profile details have been saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (!passwords.currentPassword || !passwords.newPassword) {
      setFeedback({ type: 'error', text: 'Please enter both your current and new password.' });
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setFeedback({ type: 'error', text: 'New password and confirm password do not match.' });
      return;
    }

    try {
      setSaving(true);
      await apiRequest('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });

      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordBox(false);
      setFeedback({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My profile</h1>
          <p className="page-subtitle">Your account details</p>
        </div>
        <button className="btn-primary" onClick={handleSaveDetails} disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>

      {feedback.text && (
        <div
          style={{
            backgroundColor: feedback.type === 'error' ? '#f8e0da' : '#dcefe2',
            color: feedback.type === 'error' ? '#a63a24' : '#1f6b45',
            padding: '12px 16px',
            borderRadius: '10px',
            fontSize: '13px',
            marginBottom: '20px',
          }}
        >
          {feedback.text}
        </div>
      )}

      <div className="two-col-grid">
        <form className="card" onSubmit={handleSaveDetails}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
            Personal details
          </h3>

          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email address</label>
            <input
              type="email"
              className="form-input"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone number</label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className="form-input"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: sanitizePhone(e.target.value) })
              }
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginTop: '8px',
            }}
          >
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setFeedback({ type: '', text: '' });
                setShowPasswordBox(!showPasswordBox);
              }}
            >
              Change password
            </button>

            <button
              type="button"
              onClick={onLogout}
              style={{
                padding: '10px 20px',
                borderRadius: '999px',
                border: '1px solid #b91c1c',
                backgroundColor: '#fef2f2',
                color: '#b91c1c',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Log out
            </button>
          </div>
        </form>

        {showPasswordBox && (
          <form className="card" onSubmit={handleSavePassword}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
              Change password
            </h3>

            <div className="form-group">
              <label className="form-label">Current password</label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, currentPassword: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">New password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter new password"
                value={passwords.newPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, newPassword: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm new password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Re-enter new password"
                value={passwords.confirmPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirmPassword: e.target.value })
                }
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowPasswordBox(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Updating...' : 'Update password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}