import { NavLink } from 'react-router-dom';
import { NAV, canAccess } from '../../lib/permissions.js';
import { useAuth } from '../../auth/AuthContext.jsx';

export default function Sidebar() {
  const { user } = useAuth();
  const items = NAV.filter((n) => canAccess(user.role, n.feature));

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="brand">Smart Business</div>
      <nav>
        <ul className="nav-list">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
