const express = require('express');
const db = require('../utils/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function sanitize(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

// GET /api/users - any authenticated user can see a lightweight member directory
// (needed to populate "assignee" dropdowns, avatars, etc.)
router.get('/', requireAuth, (req, res) => {
  const users = db.findAll('users').map(sanitize);
  res.json({ users });
});

// PATCH /api/users/:id/role - admin only
router.patch('/:id/role', requireAuth, requireAdmin, async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'member'].includes(role)) {
    return res.status(400).json({ message: 'Role must be "admin" or "member".' });
  }
  if (req.params.id === req.user.id && role !== 'admin') {
    return res.status(400).json({ message: 'You cannot demote yourself.' });
  }
  const updated = await db.updateById('users', req.params.id, { role });
  if (!updated) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: sanitize(updated) });
});

// DELETE /api/users/:id - admin only
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own account.' });
  }
  const removed = await db.removeById('users', req.params.id);
  if (!removed) return res.status(404).json({ message: 'User not found.' });
  res.json({ message: 'User deleted.' });
});

module.exports = router;
