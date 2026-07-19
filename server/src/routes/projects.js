const express = require('express');
const { v4: uuid } = require('uuid');
const db = require('../utils/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const PALETTE = ['#F4A300', '#2B4570', '#E63946', '#3C9D6C', '#8E5EC4', '#0F7A82', '#C9482B'];

function canAccessProject(project, user) {
  if (!project) return false;
  if (user.role === 'admin') return true;
  return project.ownerId === user.id || project.memberIds.includes(user.id);
}

function projectWithMeta(project) {
  const tasks = db.findAll('tasks', (t) => t.projectId === project.id);
  return {
    ...project,
    taskCount: tasks.length,
    doneCount: tasks.filter((t) => t.status === 'done').length,
  };
}

// GET /api/projects - projects the user owns/belongs to (admins see all)
router.get('/', requireAuth, (req, res) => {
  const all = db.findAll('projects');
  const visible =
    req.user.role === 'admin'
      ? all
      : all.filter((p) => p.ownerId === req.user.id || p.memberIds.includes(req.user.id));
  res.json({ projects: visible.map(projectWithMeta) });
});

// POST /api/projects
router.post('/', requireAuth, async (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Project name is required.' });
  }
  const project = {
    id: uuid(),
    name: name.trim(),
    description: (description || '').trim(),
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    ownerId: req.user.id,
    memberIds: [req.user.id],
    createdAt: new Date().toISOString(),
  };
  await db.insert('projects', project);
  res.status(201).json({ project: projectWithMeta(project) });
});

// GET /api/projects/:id
router.get('/:id', requireAuth, (req, res) => {
  const project = db.findById('projects', req.params.id);
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'You do not have access to this project.' });
  }
  res.json({ project: projectWithMeta(project) });
});

// PATCH /api/projects/:id - owner or admin
router.patch('/:id', requireAuth, async (req, res) => {
  const project = db.findById('projects', req.params.id);
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (project.ownerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the project owner or an admin can edit this project.' });
  }
  const { name, description } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name.trim();
  if (description !== undefined) updates.description = description.trim();
  const updated = await db.updateById('projects', req.params.id, updates);
  res.json({ project: projectWithMeta(updated) });
});

// DELETE /api/projects/:id - owner or admin
router.delete('/:id', requireAuth, async (req, res) => {
  const project = db.findById('projects', req.params.id);
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (project.ownerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the project owner or an admin can delete this project.' });
  }
  await db.removeById('projects', req.params.id);
  const remainingTasks = db.findAll('tasks', (t) => t.projectId !== req.params.id);
  await db.replaceCollection('tasks', remainingTasks);
  res.json({ message: 'Project deleted.' });
});

// POST /api/projects/:id/members - add a member by email (owner/admin)
router.post('/:id/members', requireAuth, async (req, res) => {
  const project = db.findById('projects', req.params.id);
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (project.ownerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the project owner or an admin can add members.' });
  }
  const { email } = req.body;
  const member = db.findOne('users', (u) => u.email.toLowerCase() === (email || '').toLowerCase());
  if (!member) return res.status(404).json({ message: 'No user found with that email.' });
  if (project.memberIds.includes(member.id)) {
    return res.status(409).json({ message: 'User is already a member of this project.' });
  }
  const updated = await db.updateById('projects', req.params.id, {
    memberIds: [...project.memberIds, member.id],
  });
  res.json({ project: projectWithMeta(updated) });
});

// DELETE /api/projects/:id/members/:userId - remove a member (owner/admin)
router.delete('/:id/members/:userId', requireAuth, async (req, res) => {
  const project = db.findById('projects', req.params.id);
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (project.ownerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the project owner or an admin can remove members.' });
  }
  if (req.params.userId === project.ownerId) {
    return res.status(400).json({ message: 'Cannot remove the project owner.' });
  }
  const updated = await db.updateById('projects', req.params.id, {
    memberIds: project.memberIds.filter((id) => id !== req.params.userId),
  });
  res.json({ project: projectWithMeta(updated) });
});

module.exports = router;
