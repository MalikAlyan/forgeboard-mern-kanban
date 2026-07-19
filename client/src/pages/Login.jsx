import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not log in. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-brand">
          <span className="auth-hero-mark">FB</span>
          <span className="auth-hero-name">Forgeboard</span>
        </div>
        <div className="auth-hero-body">
          <h1>Where projects get forged into finished work.</h1>
          <p>
            A blueprint-driven board for planning sprints, assigning tasks, and dragging work
            from rough draft to done — built for teams that ship.
          </p>
          <div className="auth-hero-ticket">
            <span className="mono">Shop ticket · #A-104</span>
            <p>Build kanban drag-and-drop — urgent — due this sprint</p>
          </div>
        </div>
        <div className="auth-hero-foot">Forgeboard v1.0 — MERN stack demo project</div>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <h2>Welcome back</h2>
          <p className="auth-sub">Log in to reach your project boards.</p>
          {error && <div className="auth-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <button className="btn-primary" type="submit" disabled={busy}>
              {busy ? 'Logging in…' : 'Log in'}
            </button>
          </form>
          <p className="auth-switch">
            New to Forgeboard? <Link to="/register">Create an account</Link>
          </p>
          <div className="auth-demo">
            Demo admin: admin@forgeboard.dev / Admin123!<br />
            Demo member: sam@forgeboard.dev / Member123!
          </div>
        </div>
      </div>
    </div>
  );
}
