import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function onSignOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <div className="topbar-business">{user.businessName}</div>
      <div className="topbar-user">
        <span className="role-pill">{user.role}</span>
        <span>{user.name}</span>
        <button className="btn ghost" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
  );
}
