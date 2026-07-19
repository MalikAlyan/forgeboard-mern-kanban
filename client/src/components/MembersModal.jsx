import { useState } from 'react';
import client from '../api/client';
import Modal from './Modal';
import './MembersModal.css';

export default function MembersModal({ project, members, onClose, onChanged }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await client.post(`/projects/${project.id}/members`, { email });
      setEmail('');
      onChanged();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add that member.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(userId) {
    if (!window.confirm('Remove this member from the project?')) return;
    await client.delete(`/projects/${project.id}/members/${userId}`);
    onChanged();
  }

  return (
    <Modal title={`Members · ${project.name}`} onClose={onClose} width={440}>
      {error && <div className="auth-error">{error}</div>}
      <form onSubmit={handleAdd} className="members-add-form">
        <input
          type="email"
          required
          placeholder="Add teammate by email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="btn-primary" type="submit" disabled={busy} style={{ width: 'auto', padding: '9px 16px' }}>
          Add
        </button>
      </form>
      <div className="members-list">
        {members.map((m) => (
          <div className="members-row" key={m.id}>
            <span className="members-avatar" style={{ background: m.avatarColor }}>
              {m.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="members-meta">
              <strong>{m.name}</strong>
              <span className="mono">{m.email}</span>
            </div>
            {m.id !== project.ownerId ? (
              <button className="members-remove" onClick={() => handleRemove(m.id)}>Remove</button>
            ) : (
              <span className="members-owner mono">Owner</span>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
