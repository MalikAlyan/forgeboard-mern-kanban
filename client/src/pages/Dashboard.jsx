import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import AppShell from '../components/AppShell';
import Modal from '../components/Modal';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  function loadProjects() {
    setLoading(true);
    client
      .get('/projects')
      .then(({ data }) => setProjects(data.projects))
      .catch(() => setError('Could not load projects.'))
      .finally(() => setLoading(false));
  }

  useEffect(loadProjects, []);

  async function handleCreate(e) {
    e.preventDefault();
    setCreating(true);
    try {
      await client.post('/projects', { name, description });
      setShowCreate(false);
      setName('');
      setDescription('');
      loadProjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create project.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <AppShell crumb="workspace">
      <div className="dash-wrap">
        <div className="dash-head">
          <div>
            <h1>Your workbench</h1>
            <p className="dash-sub">Every project you own or belong to, in one place.</p>
          </div>
          <button className="btn-primary dash-new" onClick={() => setShowCreate(true)}>
            + New project
          </button>
        </div>

        {error && <div className="dash-error">{error}</div>}

        {loading ? (
          <div className="dash-loading mono">Loading projects…</div>
        ) : projects.length === 0 ? (
          <div className="dash-empty">
            <h3>No projects yet</h3>
            <p>Start your first project to open a board and begin assigning tasks.</p>
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              + Create your first project
            </button>
          </div>
        ) : (
          <div className="project-grid">
            {projects.map((p) => {
              const pct = p.taskCount ? Math.round((p.doneCount / p.taskCount) * 100) : 0;
              return (
                <button
                  key={p.id}
                  className="project-card"
                  onClick={() => navigate(`/projects/${p.id}`)}
                  style={{ '--accent': p.color }}
                >
                  <div className="project-card-top">
                    <span className="project-pin" style={{ background: p.color }} />
                    <span className="project-count mono">{p.taskCount} tasks</span>
                  </div>
                  <h3>{p.name}</h3>
                  <p className="project-desc">{p.description || 'No description yet.'}</p>
                  <div className="project-progress-track">
                    <div className="project-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="project-progress-label mono">{pct}% complete</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {showCreate && (
        <Modal title="New project" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate}>
            <div className="field">
              <label htmlFor="pname">Project name</label>
              <input
                id="pname"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q3 Marketing Launch"
              />
            </div>
            <div className="field">
              <label htmlFor="pdesc">Description</label>
              <textarea
                id="pdesc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this project about?"
              />
            </div>
            <button className="btn-primary" type="submit" disabled={creating}>
              {creating ? 'Creating…' : 'Create project'}
            </button>
          </form>
        </Modal>
      )}
    </AppShell>
  );
}
