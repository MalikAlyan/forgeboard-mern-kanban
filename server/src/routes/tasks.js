const express = require('express');
const { v4: uuid } = require('uuid');
const db = require('../utils/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const STATUSES = ['todo', 'inprogress', 'review', 'done'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

function canAccessProject(project, user) {
  if (!project) return false;
  if (user.role === 'admin') return true;
  return project.ownerId === user.id || project.memberIds.includes(user.id);
}

function requireProjectAccess(req, res, next) {
  const projectId = req.body.projectId || req.query.projectId;
  if (!projectId) return res.status(400).json({ message: 'projectId is required.' });
  const project = db.findById('projects', projectId);
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'You do not have access to this project.' });
  }
  req.project = project;
  next();
}

function withComments(task) {
  const comments = db
    .findAll('comments', (c) => c.taskId === task.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  return { ...task, commentCount: comments.length };
}

// GET /api/tasks?projectId=...&search=&status=&priority=&assigneeId=&sortBy=&sortDir=
router.get('/', requireAuth, requireProjectAccess, (req, res) => {
  let tasks = db.findAll('tasks', (t) => t.projectId === req.project.id);

  const { search, status, priority, assigneeId, sortBy, sortDir } = req.query;

  if (search) {
    const q = search.toLowerCase();
    tasks = tasks.filter(
      (t) => t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q)
    );
  }
  if (status && STATUSES.includes(status)) {
    tasks = tasks.filter((t) => t.status === status);
  }
  if (priority && PRIORITIES.includes(priority)) {
    tasks = tasks.filter((t) => t.priority === priority);
  }
  if (assigneeId) {
    tasks = tasks.filter((t) => t.assigneeId === assigneeId);
  }

  if (sortBy) {
    const dir = sortDir === 'desc' ? -1 : 1;
    const priorityRank = { low: 0, medium: 1, high: 2, urgent: 3 };
    tasks = [...tasks].sort((a, b) => {
      if (sortBy === 'priority') return (priorityRank[a.priority] - priorityRank[b.priority]) * dir;
      if (sortBy === 'dueDate') {
        return ((new Date(a.dueDate || 0)) - (new Date(b.dueDate || 0))) * dir;
      }
      if (sortBy === 'title') return a.title.localeCompare(b.title) * dir;
      if (sortBy === 'createdAt') return (new Date(a.createdAt) - new Date(b.createdAt)) * dir;
      return 0;
    });
  } else {
    tasks = [...tasks].sort((a, b) => a.position - b.position);
  }

  res.json({ tasks: tasks.map(withComments) });
});

// POST /api/tasks
router.post('/', requireAuth, requireProjectAccess, async (req, res) => {
  const { title, description, priority, assigneeId, dueDate, status } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Task title is required.' });
  }
  const initialStatus = STATUSES.includes(status) ? status : 'todo';
  const siblings = db.findAll('tasks', (t) => t.projectId === req.project.id && t.status === initialStatus);
  const task = {
    id: uuid(),
    projectId: req.project.id,
    title: title.trim(),
    description: (description || '').trim(),
    status: initialStatus,
    priority: PRIORITIES.includes(priority) ? priority : 'medium',
    assigneeId: assigneeId || null,
    dueDate: dueDate || null,
    position: siblings.length,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await db.insert('tasks', task);
  res.status(201).json({ task: withComments(task) });
});

// PATCH /api/tasks/:id - edit task fields
router.patch('/:id', requireAuth, async (req, res) => {
  const task = db.findById('tasks', req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  const project = db.findById('projects', task.projectId);
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'You do not have access to this task.' });
  }
  const { title, description, priority, assigneeId, dueDate } = req.body;
  const updates = {};
  if (title !== undefined) updates.title = title.trim();
  if (description !== undefined) updates.description = description.trim();
  if (priority !== undefined && PRIORITIES.includes(priority)) updates.priority = priority;
  if (assigneeId !== undefined) updates.assigneeId = assigneeId;
  if (dueDate !== undefined) updates.dueDate = dueDate;
  const updated = await db.updateById('tasks', req.params.id, updates);
  res.json({ task: withComments(updated) });
});

// PATCH /api/tasks/:id/move - drag-and-drop: change status/column and position
router.patch('/:id/move', requireAuth, async (req, res) => {
  const task = db.findById('tasks', req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  const project = db.findById('projects', task.projectId);
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'You do not have access to this task.' });
  }
  const { status, position } = req.body;
  if (!STATUSES.includes(status) || typeof position !== 'number') {
    return res.status(400).json({ message: 'A valid status and numeric position are required.' });
  }

  const all = db.findAll('tasks');
  const fromStatus = task.status;

  // Remove task from its old column ordering, then reinsert into new column at `position`.
  const oldColumnTasks = all
    .filter((t) => t.projectId === task.projectId && t.status === fromStatus && t.id !== task.id)
    .sort((a, b) => a.position - b.position);

  const newColumnTasks = (
    fromStatus === status
      ? oldColumnTasks
      : all
          .filter((t) => t.projectId === task.projectId && t.status === status && t.id !== task.id)
          .sort((a, b) => a.position - b.position)
  );

  newColumnTasks.splice(position, 0, { ...task, status });

  const updatedAt = new Date().toISOString();
  const reindexed = newColumnTasks.map((t, idx) => ({ ...t, position: idx, updatedAt }));

  const untouchedOldColumn =
    fromStatus === status
      ? []
      : oldColumnTasks.map((t, idx) => ({ ...t, position: idx }));

  const touchedIds = new Set([...reindexed, ...untouchedOldColumn].map((t) => t.id));
  const rest = all.filter((t) => !touchedIds.has(t.id) && t.projectId === task.projectId);
  const otherProjectsTasks = all.filter((t) => t.projectId !== task.projectId);

  const finalTasks = [...otherProjectsTasks, ...rest, ...reindexed, ...untouchedOldColumn];
  await db.replaceCollection('tasks', finalTasks);

  res.json({ task: withComments(finalTasks.find((t) => t.id === task.id)) });
});

// DELETE /api/tasks/:id
router.delete('/:id', requireAuth, async (req, res) => {
  const task = db.findById('tasks', req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  const project = db.findById('projects', task.projectId);
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'You do not have access to this task.' });
  }
  await db.removeById('tasks', req.params.id);
  const comments = db.findAll('comments', (c) => c.taskId !== req.params.id);
  await db.replaceCollection('comments', comments);
  res.json({ message: 'Task deleted.' });
});

// GET /api/tasks/:id/comments
router.get('/:id/comments', requireAuth, (req, res) => {
  const task = db.findById('tasks', req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  const project = db.findById('projects', task.projectId);
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'You do not have access to this task.' });
  }
  const comments = db
    .findAll('comments', (c) => c.taskId === req.params.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  res.json({ comments });
});

// POST /api/tasks/:id/comments
router.post('/:id/comments', requireAuth, async (req, res) => {
  const task = db.findById('tasks', req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  const project = db.findById('projects', task.projectId);
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'You do not have access to this task.' });
  }
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ message: 'Comment text is required.' });
  const comment = {
    id: uuid(),
    taskId: req.params.id,
    userId: req.user.id,
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  await db.insert('comments', comment);
  res.status(201).json({ comment });
});

module.exports = router;
