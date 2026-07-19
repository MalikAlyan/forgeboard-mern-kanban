import { useEffect, useState } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import './Admin.css';

export default function Admin() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    Promise.all([client.get('/users'), client.get('/projects')])
      .then(([u, p]) => {
        setUsers(u.data.users);
        setProjects(p.data.projects);
      })
      .catch(() => setError('Could not load admin data.'))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function toggleRole(u) {
    const nextRole = u.role === 'admin' ? 'member' : 'admin';
    if (!window.confirm(`Change ${u.name}'s role to ${nextRole}?`)) return;
    try {
      await client.patch(`/users/${u.id}/role`, { role: nextRole });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change role.');
    }
  }

  async function deleteUser(u) {
    if (!window.confirm(`Delete ${u.name}'s account? This cannot be undone.`)) return;
    try {
      await client.delete(`/users/${u.id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete that user.');
    }
  }

  return (
    <AppShell crumb="admin">
      <div className="admin-wrap">
        <h1>Workspace admin</h1>
        <p className="admin-sub">Manage member roles and get an overview of every project in Forgeboard.</p>
        {error && <div className="dash-error">{error}</div>}

        {loading ? (
          <div className="dash-loading mono">Loading…</div>
        ) : (
          <>
            <section className="admin-section">
              <h2>Members ({users.length})</h2>
              <div className="admin-table">
                <div className="admin-row admin-row-head">
                  <span>Name</span>
                  <span>Email</span>
                  <span>Role</span>
                  <span>Joined</span>
                  <span>Actions</span>
                </div>
                {users.map((u) => (
                  <div className="admin-row" key={u.id}>
                    <span className="admin-name">
                      <span className="admin-avatar" style={{ background: u.avatarColor }}>{u.name.slice(0, 1)}</span>
                      {u.name}
                    </span>
                    <span className="mono">{u.email}</span>
                    <span>
                      <span className={`admin-badge admin-badge-${u.role}`}>{u.role}</span>
                    </span>
                    <span className="mono">{new Date(u.createdAt).toLocaleDateString()}</span>
                    <span className="admin-actions">
                      <button className="btn-secondary" onClick={() => toggleRole(u)} disabled={u.id === me.id}>
                        Make {u.role === 'admin' ? 'member' : 'admin'}
                      </button>
                      <button className="btn-danger" onClick={() => deleteUser(u)} disabled={u.id === me.id}>
                        Delete
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="admin-section">
              <h2>All projects ({projects.length})</h2>
              <div className="admin-table">
                <div className="admin-row admin-row-head admin-row-projects">
                  <span>Project</span>
                  <span>Members</span>
                  <span>Tasks</span>
                  <span>Completion</span>
                </div>
                {projects.map((p) => {
                  const pct = p.taskCount ? Math.round((p.doneCount / p.taskCount) * 100) : 0;
                  return (
                    <div className="admin-row admin-row-projects" key={p.id}>
                      <span>
                        <span className="admin-pin" style={{ background: p.color }} />
                        {p.name}
                      </span>
                      <span className="mono">{p.memberIds.length}</span>
                      <span className="mono">{p.taskCount}</span>
                      <span className="mono">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
