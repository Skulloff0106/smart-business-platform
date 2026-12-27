import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isOwner = String(user?.role || '').toLowerCase() === 'owner';

  function onSignOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <div className="topbar-business">{user.businessName}</div>
      <div className="topbar-user">
        {isOwner && (
          <button
            type="button"
            className={`btn ${location.pathname.startsWith('/employees') ? 'primary' : ''}`}
            onClick={() => navigate('/employees')}
            aria-current={location.pathname.startsWith('/employees') ? 'page' : undefined}
          >
            Employees
          </button>
        )}
        <button type="button" className="btn ghost" onClick={() => navigate('/account/password')}>Change password</button>
        <span className="role-pill">{user.role}</span>
        <span>{user.name}</span>
        <button className="btn ghost" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
  );
}
