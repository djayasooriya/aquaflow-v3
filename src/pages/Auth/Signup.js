import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Signup = () => {
  const navigate = useNavigate();
  const { signUpWithPassword, signInWithPassword } = useAuth();

  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', agree: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const handle = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; }
    if (!form.agree) { setError('You must agree to the Terms & Conditions.'); return; }

    setLoading(true);
    try {
      const { error: signupErr } = await signUpWithPassword({
        email: form.email, password: form.password,
        fullName: form.fullName, phone: form.phone,
      });
      if (signupErr) { setError(signupErr.message || 'Signup failed. Please try again.'); setLoading(false); return; }

      // Auto sign-in after signup
      const { error: loginErr } = await signInWithPassword(form.email, form.password);
      setLoading(false);
      if (loginErr) {
        navigate('/login', { state: { message: 'Account created! Please sign in.', email: form.email } });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch {
      setError('Signup failed. Please try again.');
      setLoading(false);
    }
  };

  const passMatch = form.confirmPassword && form.password === form.confirmPassword;
  const nameOk = form.fullName.length > 2;

  return (
    <div className="auth-page">
      <link href="https://unpkg.com/boxicons@2.1.4/css/boxicons.min.css" rel="stylesheet" />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        .auth-page {
          min-height: 100vh; display: grid; grid-template-columns: 1fr 1.1fr;
          font-family: 'Plus Jakarta Sans', sans-serif; background: var(--bg-hover);
        }
        .auth-left {
          display: flex; flex-direction: column; padding: 32px 56px;
          background: var(--bg-card); overflow-y: auto; max-height: 100vh;
          justify-content: center; align-items: center; border-right: 1px solid var(--border);
        }
        .auth-logo { display: flex; align-items: center; gap: 12px; margin-bottom: 28px; align-self: flex-start; }
        .auth-logo-icon { width: 38px; height: 38px; border-radius: 11px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(63,140,255,0.25); }
        .auth-logo-icon i { font-size: 20px; color: white; }
        .auth-logo-text { font-size: 22px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; }
        .auth-logo-text span { color: #3F8CFF; }
        .auth-content { max-width: 440px; width: 100%; animation: fadeIn 0.4s ease; }
        @keyframes fadeIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }
        .auth-content h1 { font-size: 28px; font-weight: 800; color: var(--text-primary); margin-bottom: 6px; letter-spacing: -0.8px; }
        .auth-subtitle { font-size: 13px; color: var(--text-secondary); margin-bottom: 22px; font-weight: 500; line-height: 1.5; }
        .auth-tabs { display: flex; border: 1.5px solid var(--border); border-radius: 12px; overflow: hidden; margin-bottom: 22px; background: var(--bg-hover); padding: 3px; }
        .auth-tab { flex: 1; padding: 10px 0; font-size: 14px; font-weight: 700; border: none; background: transparent; cursor: pointer; color: var(--text-secondary); transition: all 0.2s ease; font-family: inherit; border-radius: 9px; }
        .auth-tab.active { background: var(--bg-card); color: #3F8CFF; box-shadow: 0 3px 10px rgba(0,0,0,0.05); }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .input-group { margin-bottom: 14px; }
        .input-wrapper { display: flex; align-items: center; border: 1.5px solid var(--border); border-radius: 12px; padding: 0 14px; height: 54px; transition: all 0.2s ease; background: var(--bg-hover); }
        .input-wrapper:focus-within { border-color: #3F8CFF; background: var(--bg-card); box-shadow: 0 0 0 3px rgba(63,140,255,0.1); }
        .input-icon { font-size: 19px; margin-right: 11px; color: var(--text-secondary); flex-shrink: 0; }
        .input-body { flex: 1; display: flex; flex-direction: column; justify-content: center; }
        .input-label { font-size: 9px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
        .input-field { border: none; outline: none; font-size: 13.5px; font-weight: 600; color: var(--text-primary); font-family: inherit; background: transparent; width: 100%; }
        .input-field::placeholder { color: var(--text-muted); }
        .input-check { width: 18px; height: 18px; border-radius: 50%; background: #10B981; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-left: 8px; }
        .input-check i { font-size: 11px; color: white; }
        .eye-btn { background: none; border: none; color: var(--text-secondary); font-size: 18px; cursor: pointer; display: flex; align-items: center; padding: 4px; }
        .eye-btn:hover { color: #3F8CFF; }
        .terms-row { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 20px; }
        .terms-row input[type=checkbox] { width: 16px; height: 16px; accent-color: #3F8CFF; margin-top: 2px; cursor: pointer; flex-shrink: 0; }
        .terms-row label { font-size: 12.5px; color: #4A4D6B; line-height: 1.5; cursor: pointer; font-weight: 500; }
        .terms-row label a { color: #3F8CFF; text-decoration: none; font-weight: 700; }
        .submit-btn { width: 100%; padding: 15px; background: #3F8CFF; color: white; border: none; border-radius: 12px; font-size: 14.5px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all 0.2s ease; box-shadow: 0 4px 14px rgba(63,140,255,0.3); display: flex; align-items: center; justify-content: center; gap: 8px; }
        .submit-btn:hover:not(:disabled) { background: #1A73E8; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(63,140,255,0.4); }
        .submit-btn:disabled { background: #93C5FD; cursor: not-allowed; transform: none; box-shadow: none; }
        .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.35); border-top-color: white; border-radius: 50%; animation: spin 0.6s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .alert { padding: 12px 15px; border-radius: 10px; font-size: 13px; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; font-weight: 600; }
        .alert.error { background: #FFEFEF; color: #FF5A5F; border: 1px solid #FFD1D2; }
        .auth-footer { margin-top: 20px; text-align: center; font-size: 13px; color: var(--text-secondary); }
        .auth-footer button { color: #3F8CFF; background: none; border: none; font-weight: 700; cursor: pointer; font-family: inherit; font-size: inherit; }
        .auth-footer button:hover { color: #1A73E8; text-decoration: underline; }

        /* Right Panel */
        .auth-right { background: linear-gradient(135deg, #1E2022 0%, #151618 100%); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px; position: relative; overflow: hidden; }
        .auth-right::before { content: ''; position: absolute; width: 500px; height: 500px; background: radial-gradient(circle, rgba(63,140,255,0.06) 0%, transparent 70%); top: -100px; right: -100px; border-radius: 50%; }
        .preview-wrapper { width: 100%; max-width: 340px; z-index: 2; }
        .preview-header { text-align: center; margin-bottom: 28px; color: white; }
        .preview-header h2 { font-size: 26px; font-weight: 800; letter-spacing: -0.8px; }
        .preview-header p { font-size: 13px; color: var(--text-secondary); margin-top: 6px; }
        .cards-stack { display: flex; flex-direction: column; gap: 14px; }
        .preview-card { width: 100%; height: 130px; border-radius: 18px; padding: 18px; color: white; display: flex; flex-direction: column; justify-content: space-between; position: relative; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.25); animation: slideUp 0.5s ease forwards; opacity: 0; }
        .preview-card:nth-child(1) { animation-delay: 0.1s; }
        .preview-card:nth-child(2) { animation-delay: 0.2s; }
        .preview-card:nth-child(3) { animation-delay: 0.3s; }
        @keyframes slideUp { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform: translateY(0); } }
        .preview-card::after { content: ''; position: absolute; width: 90px; height: 90px; background: rgba(255,255,255,0.04); border-radius: 50%; top: -20px; right: -20px; }
        .card-teal { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); }
        .card-orange { background: linear-gradient(135deg, #FF5F6D 0%, #FFC371 100%); }
        .card-dark { background: linear-gradient(135deg, #1E2022 0%, #3A3D40 100%); border: 1px solid rgba(255,255,255,0.06); }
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
          .auth-left { border-right: none; padding: 28px 20px; }
          .form-row { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* LEFT */}
      <div className="auth-left">
        <div className="auth-logo">
          <div className="auth-logo-icon"><i className="bx bx-water" /></div>
          <span className="auth-logo-text">Aqua<span>Flow</span></span>
        </div>

        <div className="auth-content">
          <h1>Get Started</h1>
          <p className="auth-subtitle">Create your customer account — no verification email needed</p>

          <div className="auth-tabs">
            <button className="auth-tab" onClick={() => navigate('/login')}>Sign In</button>
            <button className="auth-tab active">Sign Up</button>
          </div>

          {error && <div className="alert error"><i className="bx bx-error-circle" style={{fontSize:18}}/><span>{error}</span></div>}

          <form onSubmit={handleSignup}>
            {/* Full Name */}
            <div className="input-group">
              <div className="input-wrapper">
                <i className="bx bx-user input-icon" />
                <div className="input-body">
                  <span className="input-label">Full Name</span>
                  <input type="text" name="fullName" className="input-field" placeholder="John Silva" value={form.fullName} onChange={handle} required />
                </div>
                {nameOk && <div className="input-check"><i className="bx bx-check" /></div>}
              </div>
            </div>

            {/* Email + Phone */}
            <div className="form-row">
              <div className="input-group">
                <div className="input-wrapper">
                  <i className="bx bx-envelope input-icon" />
                  <div className="input-body">
                    <span className="input-label">Email</span>
                    <input type="email" name="email" className="input-field" placeholder="your@email.com" value={form.email} onChange={handle} required />
                  </div>
                </div>
              </div>
              <div className="input-group">
                <div className="input-wrapper">
                  <i className="bx bx-phone input-icon" />
                  <div className="input-body">
                    <span className="input-label">Phone</span>
                    <input type="tel" name="phone" className="input-field" placeholder="+94 77 000 0000" value={form.phone} onChange={handle} />
                  </div>
                </div>
              </div>
            </div>

            {/* Password + Confirm */}
            <div className="form-row">
              <div className="input-group">
                <div className="input-wrapper">
                  <i className="bx bx-lock-alt input-icon" />
                  <div className="input-body">
                    <span className="input-label">Password</span>
                    <input type={showPass ? 'text' : 'password'} name="password" className="input-field" placeholder="Min. 8 chars" value={form.password} onChange={handle} required />
                  </div>
                  <button type="button" className="eye-btn" onClick={() => setShowPass(p => !p)}><i className={`bx ${showPass ? 'bx-hide' : 'bx-show'}`} /></button>
                </div>
              </div>
              <div className="input-group">
                <div className="input-wrapper">
                  <i className="bx bx-lock-alt input-icon" />
                  <div className="input-body">
                    <span className="input-label">Confirm Password</span>
                    <input type={showConfirmPass ? 'text' : 'password'} name="confirmPassword" className="input-field" placeholder="Re-enter password" value={form.confirmPassword} onChange={handle} required />
                  </div>
                  {passMatch
                    ? <div className="input-check"><i className="bx bx-check" /></div>
                    : <button type="button" className="eye-btn" onClick={() => setShowConfirmPass(p => !p)}><i className={`bx ${showConfirmPass ? 'bx-hide' : 'bx-show'}`} /></button>
                  }
                </div>
              </div>
            </div>

            {/* Terms */}
            <div className="terms-row">
              <input type="checkbox" id="agree" name="agree" checked={form.agree} onChange={handle} />
              <label htmlFor="agree">
                I agree to the <a href="#terms">Terms & Conditions</a> and <a href="#privacy">Privacy Policy</a>
              </label>
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading && <span className="spinner" />}
              {loading ? 'Creating Account...' : <>Create Account <i className="bx bx-right-arrow-alt" style={{ fontSize: 18, verticalAlign: 'middle' }} /></>}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account? <button onClick={() => navigate('/login')}>Sign In</button>
          </div>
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

export default Signup;
