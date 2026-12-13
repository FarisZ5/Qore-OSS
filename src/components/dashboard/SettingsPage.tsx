import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabaseClient';
import { Check, Save, User, Camera } from 'lucide-react';
import { getLocalAvatarDataUri } from '../../lib/placeholders';

// ─── Local Deterministic Avatar Seeds ────────────────────────────────────────

const AVATAR_SEEDS = [
  'Felix',
  'Aneka',
  'Buster',
  'Milo',
  'Luna',
  'Jasper',
  'Zara',
  'Orion',
  'Cleo',
  'Atlas',
  'Nova',
  'Sage',
];

function getAvatarPreviewUrl(seed: string, size = 128) {
  return getLocalAvatarDataUri(seed, size);
}

// ─── Settings Page ──────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { user } = useAuth();

  // ─── State ──────────────────────────────────────────────────────────────
  const [fullName, setFullName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('Felix');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // ─── Load current values from user metadata ────────────────────────────
  useEffect(() => {
    if (user) {
      setFullName(user.user_metadata?.full_name || '');
      setSelectedAvatar(user.user_metadata?.avatar_seed || 'Felix');
    }
  }, [user]);

  // ─── Save Handler ─────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!fullName.trim()) {
      setError('Please enter your name.');
      return;
    }

    setSaving(true);
    setError('');
    setSaved(false);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
          avatar_seed: selectedAvatar,
        },
      });

      if (updateError) {
        setError(updateError.message);
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Derived ──────────────────────────────────────────────────────────
  const displayEmail = user?.email || '';

  return (
    <div>
      {/* Title */}
      <div className="dashboard-title-area">
        <h1 className="dashboard-title font-instrument">Settings</h1>
        <p className="dashboard-subtitle font-inter">
          Manage your profile, preferences, and account details.
        </p>
      </div>

      {/* Profile Card */}
      <div className="settings-card">
        <div className="settings-card-header">
          <User size={20} className="settings-card-header-icon" />
          <h2 className="settings-card-title font-inter">Profile</h2>
        </div>

        <div className="settings-card-body">
          {/* Current Avatar Preview */}
          <div className="settings-avatar-preview">
            <img
              src={getAvatarPreviewUrl(selectedAvatar, 128)}
              alt="Profile avatar"
              className="settings-avatar-large"
            />
            <div className="settings-avatar-info">
              <p className="settings-avatar-name font-inter">{fullName || 'Your Name'}</p>
              <p className="settings-avatar-email font-inter">{displayEmail}</p>
            </div>
          </div>

          {/* Avatar Selection */}
          <div className="settings-section">
            <label className="settings-label font-inter">
              <Camera size={15} />
              Profile Character
            </label>
            <p className="settings-label-hint font-inter">Choose a character that represents you</p>
            <div className="settings-avatar-grid">
              {AVATAR_SEEDS.map((seed) => (
                <button
                  key={seed}
                  type="button"
                  onClick={() => setSelectedAvatar(seed)}
                  className={`settings-avatar-option ${selectedAvatar === seed ? 'settings-avatar-option--selected' : ''}`}
                  title={seed}
                >
                  <img
                    src={getAvatarPreviewUrl(seed, 80)}
                    alt={`Avatar ${seed}`}
                    className="settings-avatar-option-img"
                  />
                  {selectedAvatar === seed && (
                    <div className="settings-avatar-check">
                      <Check size={12} strokeWidth={3} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Name Input */}
          <div className="settings-section">
            <label htmlFor="settings-name" className="settings-label font-inter">
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="settings-input font-inter"
            />
          </div>

          {/* Email (read-only) */}
          <div className="settings-section">
            <label className="settings-label font-inter">
              Email Address
            </label>
            <input
              type="email"
              value={displayEmail}
              disabled
              className="settings-input settings-input--disabled font-inter"
            />
            <p className="settings-input-hint font-inter">Email cannot be changed here.</p>
          </div>

          {/* Error / Success */}
          {error && (
            <div className="settings-error font-inter">
              {error}
            </div>
          )}

          {saved && (
            <div className="settings-success font-inter">
              <Check size={16} />
              Profile updated successfully!
            </div>
          )}

          {/* Save Button */}
          <div className="settings-actions">
            <button
              onClick={handleSave}
              disabled={saving}
              className="settings-save-btn font-inter"
            >
              {saving ? (
                <span className="settings-spinner" />
              ) : (
                <>
                  <Save size={16} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
