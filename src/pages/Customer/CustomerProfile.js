import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import toast from 'react-hot-toast';

const CustomerProfile = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({ full_name: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        address: profile.address || '',
      });
    }
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) { toast.error('Full name is required.'); return; }
    setSaving(true);
    setSaved(false);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: form.full_name.trim(),
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);
      if (error) throw error;
      await refreshProfile();
      setSaved(true);
      toast.success('Profile updated successfully!');
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const initials = (form.full_name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <>
      <style>{`
        .profile-page { max-width: 600px; animation: fadeIn 0.3s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .profile-header-card { background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); border-radius: 20px; padding: 28px; display: flex; align-items: center; gap: 20px; margin-bottom: 24px; box-shadow: 0 8px 24px rgba(63,140,255,0.3); }
        .profile-avatar-big { width: 70px; height: 70px; border-radius: 50%; background: rgba(255,255,255,0.2); border: 3px solid rgba(255,255,255,0.5); display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 800; color: white; flex-shrink: 0; }
        .profile-header-info h2 { font-size: 22px; font-weight: 800; color: white; letter-spacing: -0.5px; }
        .profile-header-info p { font-size: 13px; color: rgba(255,255,255,0.75); margin-top: 3px; font-weight: 500; }
        .profile-header-badge { margin-left: auto; background: rgba(255,255,255,0.2); color: white; font-size: 11px; font-weight: 700; padding: 6px 14px; border-radius: 99px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid rgba(255,255,255,0.3); }

        .profile-card { background: var(--bg-card); border-radius: 18px; border: 1px solid var(--border); padding: 28px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .profile-card-title { font-size: 16px; font-weight: 800; color: var(--text-primary); margin-bottom: 24px; display: flex; align-items: center; gap: 10px; }
        .profile-card-title i { font-size: 20px; color: #3F8CFF; }

        .field-group { margin-bottom: 18px; }
        .field-label { font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 7px; display: flex; align-items: center; gap: 6px; }
        .field-label i { font-size: 14px; }
        .field-input { width: 100%; padding: 14px 16px; border: 1.5px solid var(--border); border-radius: 12px; font-size: 14px; font-weight: 600; color: var(--text-primary); font-family: inherit; background: var(--bg-hover); outline: none; transition: all 0.2s ease; }
        .field-input:focus { border-color: #3F8CFF; background: var(--bg-card); box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }
        .field-input::placeholder { color: var(--text-muted); font-weight: 500; }
        .field-readonly { background: #F3F4F6; color: #6B7280; cursor: not-allowed; border-color: #E5E7EB; }
        .field-hint { font-size: 11px; color: var(--text-secondary); margin-top: 5px; font-weight: 500; }
        textarea.field-input { resize: vertical; min-height: 90px; line-height: 1.5; }

        .divider { border: none; border-top: 1px solid var(--border); margin: 24px 0; }

        .save-btn { padding: 14px 32px; background: #3F8CFF; color: white; border: none; border-radius: 12px; font-size: 14.5px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s ease; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; gap: 8px; }
        .save-btn:hover:not(:disabled) { background: #1A73E8; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .save-btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }
        .save-btn.saved { background: #10B981; box-shadow: 0 4px 14px rgba(16,185,129,0.3); }
        .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.35); border-top-color: white; border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .info-section { background: var(--bg-hover); border-radius: 12px; padding: 16px; border: 1px solid var(--border); margin-bottom: 22px; }
        .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--border); }
        .info-row:last-child { border-bottom: none; }
        .info-key { font-size: 12px; font-weight: 600; color: var(--text-secondary); }
        .info-val { font-size: 12px; font-weight: 700; color: var(--text-primary); }
      `}</style>

      <div className="profile-page">
        {/* Header */}
        <div className="profile-header-card">
          <div className="profile-avatar-big">{initials}</div>
          <div className="profile-header-info">
            <h2>{form.full_name || 'Your Profile'}</h2>
            <p>{user?.email}</p>
          </div>
          <span className="profile-header-badge">Customer</span>
        </div>

        {/* Account Info */}
        <div className="profile-card">
          <div className="profile-card-title">
            <i className="bx bx-user-circle" /> Account Information
          </div>
          <div className="info-section">
            <div className="info-row">
              <span className="info-key">Account Email</span>
              <span className="info-val">{user?.email}</span>
            </div>
            <div className="info-row">
              <span className="info-key">Account Role</span>
              <span className="info-val" style={{ color: '#3F8CFF' }}>Customer</span>
            </div>
            <div className="info-row">
              <span className="info-key">Member Since</span>
              <span className="info-val">{new Date(user?.created_at).toLocaleDateString('en-LK', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>

          <hr className="divider" />

          <div className="profile-card-title">
            <i className="bx bx-edit" /> Edit Profile
          </div>

          <form onSubmit={handleSubmit}>
            <div className="field-group">
              <div className="field-label"><i className="bx bx-user" /> Full Name</div>
              <input className="field-input" type="text" placeholder="John Silva" value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} required />
            </div>

            <div className="field-group">
              <div className="field-label"><i className="bx bx-envelope" /> Email Address</div>
              <input className="field-input field-readonly" type="email" value={user?.email} readOnly />
              <div className="field-hint">Email cannot be changed from this screen.</div>
            </div>

            <div className="field-group">
              <div className="field-label"><i className="bx bx-phone" /> Phone Number</div>
              <input className="field-input" type="tel" placeholder="+94 77 000 0000" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            </div>

            <div className="field-group">
              <div className="field-label"><i className="bx bx-map" /> Delivery Address</div>
              <textarea className="field-input" placeholder="Enter your full delivery address..." value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
            </div>

            <button type="submit" className={`save-btn${saved ? ' saved' : ''}`} disabled={saving}>
              {saving ? <><span className="spinner" /> Saving...</> : saved ? <><i className="bx bx-check" /> Saved!</> : <><i className="bx bx-save" /> Save Changes</>}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default CustomerProfile;
