import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';

const Login = () => {
  const navigate = useNavigate();
  const { signInWithPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password states
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotError, setForgotError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { error: err, role } = await signInWithPassword(email, password);
      if (err) { setError(err.message || 'Login failed. Please check your credentials.'); setLoading(false); return; }
      navigate(role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch {
      setError('Login failed. Please try again.');
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setForgotLoading(true); setForgotError(''); setForgotSuccess('');
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (resetError) { setForgotError(resetError.message); } 
    else { setForgotSuccess('Reset link sent! Check your email.'); setForgotEmail(''); }
    setForgotLoading(false);
  };

  return (
    <div className="auth-page">
      <link href="https://unpkg.com/boxicons@2.1.4/css/boxicons.min.css" rel="stylesheet" />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        .auth-page {
          min-height: 100vh; display: grid; grid-template-columns: 1fr 1.1fr;
          font-family: 'Plus Jakarta Sans', sans-serif; background: var(--bg-main);
          transition: background 0.3s;
        }
        .auth-left {
          display: flex; flex-direction: column; padding: 40px 60px;
          background: var(--bg-card); overflow-y: auto; justify-content: center;
          align-items: center; border-right: 1px solid var(--border);
          transition: background 0.3s, border-color 0.3s;
        }
        .auth-logo { display: flex; align-items: center; gap: 12px; margin-bottom: 45px; align-self: flex-start; }
        .auth-logo-icon {
          width: 38px; height: 38px; border-radius: 11px;
          background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 4px 14px rgba(63,140,255,0.25);
        }
        .auth-logo-icon i { font-size: 20px; color: white; }
        .auth-logo-text { font-size: 22px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; transition: color 0.3s; }
        .auth-logo-text span { color: #3F8CFF; }
        .auth-content { max-width: 380px; width: 100%; animation: fadeIn 0.4s ease; }
        @keyframes fadeIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }
        .auth-content h1 { font-size: 30px; font-weight: 800; color: var(--text-primary); margin-bottom: 8px; letter-spacing: -0.8px; transition: color 0.3s; }
        .auth-subtitle { font-size: 14px; color: var(--text-secondary); margin-bottom: 28px; font-weight: 500; line-height: 1.5; transition: color 0.3s; }
        .auth-tabs {
          display: flex; border: 1.5px solid var(--border); border-radius: 12px;
          overflow: hidden; margin-bottom: 28px; background: var(--bg-input); padding: 3px;
          transition: background 0.3s, border-color 0.3s;
        }
        .auth-tab {
          flex: 1; padding: 10px 0; font-size: 14px; font-weight: 700; border: none;
          background: transparent; cursor: pointer; color: var(--text-secondary); transition: all 0.2s ease;
          font-family: inherit; border-radius: 9px;
        }
        .auth-tab.active {
          background: var(--bg-card); color: #3F8CFF;
          box-shadow: 0 3px 10px rgba(0,0,0,0.08);
        }
        .input-group { margin-bottom: 18px; }
        .input-wrapper {
          display: flex; align-items: center; border: 1.5px solid var(--border); border-radius: 12px;
          padding: 0 16px; height: 56px; transition: all 0.2s ease; background: var(--bg-input); position: relative;
        }
        .input-wrapper:focus-within { border-color: #3F8CFF; background: var(--bg-card); box-shadow: 0 0 0 3px rgba(63,140,255,0.12); }
        .input-icon { font-size: 20px; margin-right: 12px; color: var(--text-secondary); flex-shrink: 0; }
        .input-body { flex: 1; display: flex; flex-direction: column; justify-content: center; }
        .input-label { font-size: 10px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
        .input-field { border: none; outline: none; font-size: 14px; font-weight: 600; color: var(--text-primary); font-family: inherit; background: transparent; width: 100%; }
        .input-field::placeholder { color: var(--text-muted); }
        .eye-btn { background: none; border: none; color: var(--text-secondary); font-size: 18px; padding: 4px; cursor: pointer; display: flex; align-items: center; }
        .eye-btn:hover { color: #3F8CFF; }
        .forgot-row { display: flex; justify-content: flex-end; margin-top: -10px; margin-bottom: 22px; }
        .forgot-btn { font-size: 12px; font-weight: 700; color: #3F8CFF; background: none; border: none; cursor: pointer; font-family: inherit; }
        .forgot-btn:hover { color: #1A73E8; text-decoration: underline; }
        .submit-btn {
          width: 100%; padding: 16px; background: #3F8CFF; color: white; border: none;
          border-radius: 12px; font-size: 15px; font-weight: 700; cursor: pointer;
          font-family: inherit; transition: all 0.2s ease; box-shadow: 0 4px 14px rgba(63,140,255,0.3);
          display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .submit-btn:hover:not(:disabled) { background: #1A73E8; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .submit-btn:disabled { background: #93C5FD; cursor: not-allowed; transform: none; box-shadow: none; }
        .submit-btn.secondary { background: var(--bg-section); color: var(--text-secondary); box-shadow: none; margin-top: 10px; border: 1.5px solid var(--border); }
        .submit-btn.secondary:hover:not(:disabled) { background: var(--bg-hover); transform: none; box-shadow: none; }
        .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.35); border-top-color: white; border-radius: 50%; animation: spin 0.6s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .alert { padding: 12px 16px; border-radius: 10px; font-size: 13px; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; font-weight: 600; }
        .alert.error { background: #FFEFEF; color: #FF5A5F; border: 1px solid #FFD1D2; }
        .alert.success { background: #EAF9F1; color: #10B981; border: 1px solid #C1F0D5; }
        .auth-footer { margin-top: 28px; text-align: center; font-size: 13px; color: var(--text-secondary); }
        .auth-footer button { color: #3F8CFF; background: none; border: none; font-weight: 700; cursor: pointer; font-family: inherit; font-size: inherit; }
        .auth-footer button:hover { color: #1A73E8; text-decoration: underline; }

        /* Right Panel — stays dark always (intentional branding) */
        .auth-right {
          background: linear-gradient(135deg, #0D0F1A 0%, #161929 100%);
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 40px; position: relative; overflow: hidden;
        }
        .auth-right::before {
          content: ''; position: absolute; width: 500px; height: 500px;
          background: radial-gradient(circle, rgba(63,140,255,0.08) 0%, transparent 70%);
          top: -100px; right: -100px; border-radius: 50%;
        }
        .preview-wrapper { width: 100%; max-width: 340px; z-index: 2; }
        .preview-header { text-align: center; margin-bottom: 28px; color: white; }
        .preview-header h2 { font-size: 26px; font-weight: 800; letter-spacing: -0.8px; }
        .preview-header p { font-size: 13px; color: #6B7A9F; margin-top: 6px; }
        .cards-stack { display: flex; flex-direction: column; gap: 14px; }
        .preview-card {
          width: 100%; height: 130px; border-radius: 18px; padding: 18px; color: white;
          display: flex; flex-direction: column; justify-content: space-between;
          position: relative; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.35);
          animation: slideUp 0.5s ease forwards; opacity: 0;
        }
        .preview-card:nth-child(1) { animation-delay: 0.1s; }
        .preview-card:nth-child(2) { animation-delay: 0.2s; }
        .preview-card:nth-child(3) { animation-delay: 0.3s; }
        @keyframes slideUp { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform: translateY(0); } }
        .preview-card::after {
          content: ''; position: absolute; width: 90px; height: 90px;
          background: rgba(255,255,255,0.04); border-radius: 50%; top: -20px; right: -20px;
        }
        .card-teal { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); }
        .card-orange { background: linear-gradient(135deg, #FF5F6D 0%, #FFC371 100%); }
        .card-dark { background: linear-gradient(135deg, #1E2235 0%, #252840 100%); border: 1px solid rgba(255,255,255,0.08); }
        .card-row { display: flex; justify-content: space-between; align-items: center; }
        .card-brand { font-size: 14px; font-weight: 800; letter-spacing: -0.3px; }
        .card-brand span { color: #3F8CFF; opacity: 0.9; }
        .card-icon { font-size: 22px; opacity: 0.85; }
        .card-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.75; }
        .card-value { font-size: 20px; font-weight: 800; letter-spacing: -0.5px; margin-top: 2px; }
        .card-name { font-size: 11px; font-weight: 700; opacity: 0.85; }
        .card-badge { font-size: 9px; font-weight: 800; background: rgba(255,255,255,0.2); padding: 3px 8px; border-radius: 99px; text-transform: uppercase; }

        @media (max-width: 860px) {
          .auth-page { grid-template-columns: 1fr; }
          .auth-right { display: none; }
          .auth-left { border-right: none; padding: 30px 24px; }
        }
      `}</style>

      {/* LEFT */}
      <div className="auth-left">
        <div className="auth-logo">
          <div className="auth-logo-icon"><i className="bx bx-water" /></div>
          <span className="auth-logo-text">Aqua<span>Flow</span></span>
        </div>

        <div className="auth-content">
          {!showForgot ? (
            <>
              <h1>Welcome Back</h1>
              <p className="auth-subtitle">Sign in to manage your water delivery account</p>

              <div className="auth-tabs">
                <button className="auth-tab active">Sign In</button>
                <button className="auth-tab" onClick={() => navigate('/signup')}>Sign Up</button>
              </div>

              {error && <div className="alert error"><i className="bx bx-error-circle" style={{fontSize:18}}/><span>{error}</span></div>}

              <form onSubmit={handleLogin}>
                <div className="input-group">
                  <div className="input-wrapper">
                    <i className="bx bx-envelope input-icon" />
                    <div className="input-body">
                      <span className="input-label">Email Address</span>
                      <input type="email" className="input-field" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                  </div>
                </div>

                <div className="input-group">
                  <div className="input-wrapper">
                    <i className="bx bx-lock-alt input-icon" />
                    <div className="input-body">
                      <span className="input-label">Password</span>
                      <input type={showPassword ? 'text' : 'password'} className="input-field" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required />
                    </div>
                    <button type="button" className="eye-btn" onClick={() => setShowPassword(p => !p)}>
                      <i className={`bx ${showPassword ? 'bx-hide' : 'bx-show'}`} />
                    </button>
                  </div>
                </div>

                <div className="forgot-row">
                  <button type="button" className="forgot-btn" onClick={() => { setShowForgot(true); setError(''); }}>Forgot Password?</button>
                </div>

                <button type="submit" className="submit-btn" disabled={loading}>
                  {loading && <span className="spinner" />}
                  {loading ? 'Signing in...' : <>Continue <i className="bx bx-right-arrow-alt" style={{ fontSize: 18, verticalAlign: 'middle' }} /></>}
                </button>
              </form>

              <div className="auth-footer">
                Don't have an account? <button onClick={() => navigate('/signup')}>Sign Up</button>
              </div>
            </>
          ) : (
            <>
              <h1>Reset Password</h1>
              <p className="auth-subtitle">Enter your email and we'll send you a secure reset link</p>

              {forgotSuccess && <div className="alert success"><i className="bx bx-check-circle" style={{fontSize:18}}/><span>{forgotSuccess}</span></div>}
              {forgotError && <div className="alert error"><i className="bx bx-error-circle" style={{fontSize:18}}/><span>{forgotError}</span></div>}

              <form onSubmit={handleForgotPassword}>
                <div className="input-group">
                  <div className="input-wrapper">
                    <i className="bx bx-envelope input-icon" />
                    <div className="input-body">
                      <span className="input-label">Email Address</span>
                      <input type="email" className="input-field" placeholder="your@email.com" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} required />
                    </div>
                  </div>
                </div>
                <button type="submit" className="submit-btn" disabled={forgotLoading}>
                  {forgotLoading && <span className="spinner" />}
                  {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
                <button type="button" className="submit-btn secondary" onClick={() => { setShowForgot(false); setForgotSuccess(''); setForgotError(''); }}>
                  <><i className="bx bx-left-arrow-alt" style={{ fontSize: 18, verticalAlign: 'middle' }} /> Back to Sign In</>
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* RIGHT */}
      <div className="auth-right">
        <div className="preview-wrapper">
          <div className="preview-header">
            <h2>AquaFlow Cloud</h2>
            <p>Real-time stock telemetry & billing management</p>
          </div>
          <div className="cards-stack">
            <div className="preview-card card-teal">
              <div className="card-row"><span className="card-brand">Aqua<span>Flow</span></span><i className="bx bx-water card-icon" /></div>
              <div><div className="card-label">Dispensers In Stock</div><div className="card-value">248 Jars</div></div>
              <div className="card-row"><span className="card-name">19L Heavy Supply</span><span className="card-badge">Active</span></div>
            </div>
            <div className="preview-card card-orange">
              <div className="card-row"><span className="card-brand">Aqua<span>Flow</span></span><i className="bx bx-coin-stack card-icon" /></div>
              <div><div className="card-label">Base Price per Litre</div><div className="card-value">LKR 5.00 / L</div></div>
              <div className="card-row"><span className="card-name">Active Supply Rate</span><span className="card-badge">Stable</span></div>
            </div>
            <div className="preview-card card-dark">
              <div className="card-row"><span className="card-brand">Aqua<span>Flow</span></span><i className="bx bx-shield-quarter card-icon" /></div>
              <div><div className="card-label">Purity Filtration Index</div><div className="card-value">99.98% Pure</div></div>
              <div className="card-row"><span className="card-name">RO & UV Filtered</span><span className="card-badge">Certified</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
