import React, { useState, useEffect } from 'react';

const InstallPWA = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      // Prevent standard browser mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Show custom install UI
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Also check if app is already installed/standalone
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
      setShowBanner(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    // Show the install prompt
    deferredPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    } else {
      console.log('User dismissed the install prompt');
    }
    // Clear deferredPrompt
    setDeferredPrompt(null);
    setShowBanner(false);
  };

  const handleDismiss = () => {
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9999,
      width: '90%',
      maxWidth: '420px',
      background: 'var(--bg-card, #ffffff)',
      border: '1px solid var(--border, #E2E8F0)',
      borderRadius: '16px',
      padding: '16px 20px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
      display: 'flex',
      alignItems: 'center',
      justify: 'space-between',
      gap: '12px',
      animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
    }}>
      <style>{`
        @keyframes slideUp {
          from { transform: translate(-50%, 100%); opacity: 0; }
          to { transform: translate(-50%, 0); opacity: 1; }
        }
      `}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: '42px',
          height: '42px',
          background: 'linear-gradient(135deg, #1A73E8, #3F8CFF)',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justify: 'center',
          fontSize: '22px',
          color: '#ffffff',
          flexShrink: 0
        }}>
          💧
        </div>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary, #0F172A)' }}>
            Install AquaFlow App
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary, #64748B)', marginTop: '2px' }}>
            Add to home screen for fast access
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          onClick={handleInstallClick}
          style={{
            background: 'linear-gradient(135deg, #3F8CFF, #1A73E8)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            padding: '8px 16px',
            fontSize: '13px',
            fontWeight: '700',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(63,140,255,0.3)'
          }}
        >
          Install
        </button>
        <button
          onClick={handleDismiss}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary, #94A3B8)',
            fontSize: '18px',
            cursor: 'pointer',
            padding: '4px'
          }}
          title="Dismiss"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export default InstallPWA;
