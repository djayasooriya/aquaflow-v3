import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ items, collapsed, onToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, logout } = useAuth();

  const fullName = profile?.full_name || user?.user_metadata?.full_name || 'User';
  const email = user?.email || '';
  const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <style>{`
        .sidebar {
          background: var(--bg-sidebar);
          border-right: 1px solid var(--border);
          display: flex; flex-direction: column; height: 100vh;
          position: sticky; top: 0; overflow: hidden; z-index: 20;
          padding: 22px 14px;
          width: ${collapsed ? '78px' : '252px'};
          transition: width 0.3s cubic-bezier(0.4,0,0.2,1), background 0.3s, border-color 0.3s;
          flex-shrink: 0;
        }
        .sidebar-top { display: flex; align-items: center; gap: 12px; margin-bottom: 32px; padding-left: 6px; }
        .sidebar-logo-icon { width: 38px; height: 38px; border-radius: 12px; background: linear-gradient(135deg, #3F8CFF 0%, #1A73E8 100%); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 4px 15px rgba(63,140,255,0.25); }
        .sidebar-logo-icon i { font-size: 20px; color: white; }
        .sidebar-logo-text { font-size: 20px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; white-space: nowrap; opacity: ${collapsed ? '0' : '1'}; transition: opacity 0.2s ease, color 0.3s; pointer-events: none; }
        .sidebar-logo-text span { color: #3F8CFF; }
        .sidebar-nav { flex: 1; display: flex; flex-direction: column; gap: 4px; }
        .sidebar-section-label { font-size: 10px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 1px; padding-left: 10px; margin-top: 14px; margin-bottom: 6px; white-space: nowrap; opacity: ${collapsed ? '0' : '1'}; transition: opacity 0.2s ease, color 0.3s; }
        .sidebar-item { display: flex; align-items: center; gap: 13px; padding: 13px 16px; border-radius: 13px; cursor: pointer; font-size: 14.5px; font-weight: 600; color: var(--text-secondary); transition: all 0.2s ease; border: none; background: none; width: 100%; font-family: inherit; justify-content: ${collapsed ? 'center' : 'flex-start'}; position: relative; text-decoration: none; }
        .sidebar-item:hover { color: #3F8CFF; background: var(--bg-hover); }
        .sidebar-item.active { color: #3F8CFF; background: var(--blue-bg); font-weight: 700; }
        .sidebar-item.active::before { content: ''; position: absolute; left: 0; top: 25%; height: 50%; width: 4px; background: #3F8CFF; border-radius: 0 4px 4px 0; }
        .sidebar-item i { font-size: 20px; flex-shrink: 0; }
        .sidebar-item-label { white-space: nowrap; opacity: ${collapsed ? '0' : '1'}; width: ${collapsed ? '0' : 'auto'}; overflow: hidden; transition: opacity 0.2s ease; }
        .sidebar-badge { background: #3F8CFF; color: white; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 99px; margin-left: auto; flex-shrink: 0; opacity: ${collapsed ? '0' : '1'}; transition: opacity 0.2s ease; }
        .sidebar-footer { border-top: 1px solid var(--border); padding-top: 14px; transition: border-color 0.3s; }
        .sidebar-user { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 12px; justify-content: ${collapsed ? 'center' : 'flex-start'}; }
        .sidebar-avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--blue-light); border: 2px solid #3F8CFF; display: flex; align-items: center; justify-content: center; color: #3F8CFF; font-weight: 800; font-size: 12px; flex-shrink: 0; }
        .sidebar-user-info { overflow: hidden; opacity: ${collapsed ? '0' : '1'}; width: ${collapsed ? '0' : 'auto'}; transition: opacity 0.2s ease; }
        .sidebar-user-name { font-size: 13px; font-weight: 700; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 0.3s; }
        .sidebar-user-email { font-size: 10px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 0.3s; }
        .sidebar-logout { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 14px; border: none; background: none; border-radius: 10px; color: #FF5A5F; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s ease; font-family: inherit; margin-top: 8px; justify-content: ${collapsed ? 'center' : 'flex-start'}; }
        .sidebar-logout:hover { background: #FFEFEF; }
        .sidebar-logout i { font-size: 17px; flex-shrink: 0; }
        .sidebar-logout span { white-space: nowrap; opacity: ${collapsed ? '0' : '1'}; width: ${collapsed ? '0' : 'auto'}; overflow: hidden; transition: opacity 0.2s ease; }
      `}</style>
      <div className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-logo-icon"><i className="bx bx-water" /></div>
          <span className="sidebar-logo-text">Aqua<span>Flow</span></span>
        </div>

        <nav className="sidebar-nav">
          {items.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/dashboard' && item.path !== '/admin' && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.id}
                className={`sidebar-item${isActive ? ' active' : ''}`}
                onClick={() => navigate(item.path)}
                title={collapsed ? item.label : undefined}
              >
                <i className={item.icon} />
                <span className="sidebar-item-label">{item.label}</span>
                {item.badge > 0 && <span className="sidebar-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{fullName}</div>
              <div className="sidebar-user-email">{email}</div>
            </div>
          </div>
          <button className="sidebar-logout" onClick={handleLogout}>
            <i className="bx bx-log-out" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
