import React from 'react';

const LoadingSpinner = ({ fullscreen = true, message = 'Loading...' }) => {
  const styles = {
    wrapper: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: fullscreen ? '100vh' : '200px',
      background: fullscreen ? '#F8FAFD' : 'transparent',
      gap: '16px',
    },
    logoBox: {
      width: '48px',
      height: '48px',
      borderRadius: '14px',
      background: 'linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(63,140,255,0.3)',
      marginBottom: '4px',
    },
    spinner: {
      width: '32px',
      height: '32px',
      border: '3px solid #EEF0F5',
      borderTopColor: '#3F8CFF',
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
    },
    text: {
      fontSize: '14px',
      color: '#8E92BC',
      fontWeight: '600',
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    },
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.logoBox}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M12 2C12 2 5 9.5 5 14.5a7 7 0 0014 0C19 9.5 12 2 12 2z" fill="white" opacity="0.9"/>
        </svg>
      </div>
      <div style={styles.spinner} />
      <p style={styles.text}>{message}</p>
    </div>
  );
};

export default LoadingSpinner;
