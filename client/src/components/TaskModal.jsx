import { useEffect, useState } from 'react';
import client from '../api/client';
import Modal from './Modal';
import './TaskModal.css';

const STATUS_LABEL = { todo: 'Todo', inprogress: 'In Progress', review: 'Review', done: 'Done' };

export default function TaskModal({ task, members, onClose, onSaved, onDeleted, initialStatus }) {
  const isNew = !task;
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId || '');
  const [dueDate, setDueDate] = useState(task?.dueDate ? task.dueDate.slice(0, 10) : '');
  const [status] = useState(task?.status || initialStatus || 'todo');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    if (task) {
      client.get(`/tasks/${task.id}/comments`).then(({ data }) => setComments(data.comments));
    }
  }, [task]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isNew) {
        await client.post('/tasks', {
          projectId: task?.projectId || initialStatus.projectId,
          title,
          description,
          priority,
          assigneeId: assigneeId || null,
          dueDate: dueDate || null,
          status,
        });
      } else {
        await client.patch(`/tasks/${task.id}`, {
          title,
          description,
          priority,
          assigneeId: assigneeId || null,
          dueDate: dueDate || null,
        });
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save this ticket.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this ticket? This cannot be undone.')) return;
    await client.delete(`/tasks/${task.id}`);
    onDeleted();
  }

  async function handlePostComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const { data } = await client.post(`/tasks/${task.id}/comments`, { text: commentText });
      setComments((prev) => [...prev, data.comment]);
      setCommentText('');
    } finally {
      setPostingComment(false);
    }
  }

  return (
    <Modal title={isNew ? 'New ticket' : 'Edit ticket'} onClose={onClose} width={560}>
      {!isNew && (
        <div className="task-modal-status mono">
          Column: {STATUS_LABEL[status]}
        </div>
      )}
      {error && <div className="auth-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Title</label>
          <input required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to get done?" />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add detail, links, acceptance criteria…" />
        </div>
        <div className="task-modal-row">
          <div className="field">
            <label>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div className="field">
            <label>Assignee</label>
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
        <div className="task-modal-actions">
          <button className="btn-primary" type="submit" disabled={saving} style={{ width: 'auto', padding: '10px 20px' }}>
            {saving ? 'Saving…' : isNew ? 'Create ticket' : 'Save changes'}
          </button>
          {!isNew && (
            <button type="button" className="btn-danger" onClick={handleDelete}>
              Delete
            </button>
          )}
        </div>
      </form>

      {!isNew && (
        <div className="task-comments">
          <h4>Comments</h4>
          {comments.length === 0 && <p className="task-comments-empty">No comments yet — be the first to weigh in.</p>}
          <div className="task-comments-list">
            {comments.map((c) => {
              const author = members.find((m) => m.id === c.userId);
              return (
                <div className="task-comment" key={c.id}>
                  <span className="task-comment-avatar" style={{ background: author?.avatarColor || 'var(--slate-soft)' }}>
                    {author?.name?.slice(0, 1) || '?'}
                  </span>
                  <div>
                    <div className="task-comment-meta">
                      <strong>{author?.name || 'Former member'}</strong>
                      <span className="mono">{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p>{c.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={handlePostComment} className="task-comment-form">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Leave a comment for the team…"
            />
            <button type="submit" disabled={postingComment} className="btn-primary" style={{ width: 'auto', padding: '9px 16px' }}>
              Post
            </button>
          </form>
        </div>
      )}
    </Modal>
  );
}
