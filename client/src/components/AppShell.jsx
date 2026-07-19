import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AppShell.css';

export default function AppShell({ children, crumb }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const initials = user?.name
    ?.split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="shell">
      <header className="shell-nav">
        <Link to="/dashboard" className="brand">
          <span className="brand-mark">FB</span>
          <span className="brand-name">Forgeboard</span>
        </Link>
        {crumb && <span className="crumb mono">/ {crumb}</span>}
        <div className="shell-nav-spacer" />
        {user?.role === 'admin' && (
          <Link to="/admin" className="nav-link">
            Admin
          </Link>
        )}
        <div className="user-chip">
          <span className="avatar" style={{ background: user?.avatarColor || 'var(--amber)' }}>
            {initials}
          </span>
          <div className="user-meta">
            <span className="user-name">{user?.name}</span>
            <span className="user-role mono">{user?.role}</span>
          </div>
        </div>
        <button className="btn-ghost" onClick={handleLogout}>
          Log out
        </button>
      </header>
      <main className="shell-main">{children}</main>
    </div>
  );
}
