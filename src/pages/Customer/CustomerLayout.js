import React, { useState } from 'react';
import Sidebar from '../../components/Sidebar';
import { useTheme } from '../../context/ThemeContext';

const customerNavItems = [
  { id: 'dashboard', label: 'Dashboard',  icon: 'bx bxs-grid-alt',    path: '/dashboard' },
  { id: 'profile',   label: 'My Profile', icon: 'bx bx-user-circle',  path: '/profile' },
];

const CustomerLayout = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  return (
    <>
      <link href="https://unpkg.com/boxicons@2.1.4/css/boxicons.min.css" rel="stylesheet" />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        .layout-root { display: flex; min-height: 100vh; background: var(--bg-main); font-family: 'Plus Jakarta Sans', sans-serif; transition: background 0.3s; }
        .layout-main { flex: 1; display: flex; flex-direction: column; overflow-x: hidden; }
        .layout-topbar { display: flex; align-items: center; justify-content: space-between; padding: 18px 36px; background: var(--bg-topbar); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 10; transition: background 0.3s, border-color 0.3s; }
        .topbar-left { display: flex; align-items: center; gap: 14px; }
        .topbar-collapse-btn { width: 36px; height: 36px; border-radius: 10px; border: 1.5px solid var(--border); background: var(--bg-card); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-secondary); font-size: 18px; transition: all 0.2s ease; }
        .topbar-collapse-btn:hover { background: var(--blue-bg); color: var(--blue); border-color: #BFDBFE; }
        .topbar-title { font-size: 16px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.3px; transition: color 0.3s; }
        .topbar-subtitle { font-size: 12px; color: var(--text-secondary); font-weight: 500; transition: color 0.3s; }
        .topbar-right { display: flex; align-items: center; gap: 12px; }
        .topbar-date { font-size: 12px; color: var(--text-secondary); font-weight: 600; }
        .layout-content { flex: 1; padding: 32px 36px; background: var(--bg-main); transition: background 0.3s; }

        @media (max-width: 768px) {
          .layout-topbar { padding: 14px 20px; }
          .layout-content { padding: 20px; }
          .topbar-subtitle, .topbar-date { display: none; }
          .sidebar-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 15; backdrop-filter: blur(2px); animation: fadeIn 0.2s ease; }
          @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
          .sidebar-wrapper { position: fixed; left: 0; top: 0; bottom: 0; z-index: 20; transform: translateX(0); transition: transform 0.3s cubic-bezier(0.4,0,0.2,1); }
          .sidebar-wrapper.collapsed { transform: translateX(-100%); }
        }
      `}</style>
      <div className="layout-root">
        <div className={`sidebar-wrapper ${collapsed ? 'collapsed' : ''}`}>
          <Sidebar items={customerNavItems} collapsed={false} onToggle={() => setCollapsed(p => !p)} />
        </div>
        {/* Overlay for mobile when sidebar is open */}
        {!collapsed && (
          <div className="sidebar-overlay" onClick={() => setCollapsed(true)} />
        )}
        <div className="layout-main">
          <div className="layout-topbar">
            <div className="topbar-left">
              <button className="topbar-collapse-btn" onClick={() => setCollapsed(p => !p)}>
                <i className={`bx ${collapsed ? 'bx-menu' : 'bx-menu-alt-left'}`} />
              </button>
              <div>
                <div className="topbar-title">AquaFlow Customer Portal</div>
                <div className="topbar-subtitle">{new Date().toLocaleDateString('en-LK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
              </div>
            </div>
            <div className="topbar-right">
              <button className="theme-toggle-btn" onClick={toggleTheme} title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
                <i className={`bx ${isDark ? 'bx-sun' : 'bx-moon'}`} />
              </button>
              <span className="topbar-date">
                <i className="bx bx-water" style={{ marginRight: 6, color: '#3F8CFF', verticalAlign: 'middle' }} />
                Water Delivery Portal
              </span>
            </div>
          </div>
          <div className="layout-content">
            {children}
          </div>
        </div>
      </div>
    </>
  );
};

export default CustomerLayout;
