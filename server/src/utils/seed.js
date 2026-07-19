/* Seeds a demo admin, a demo member, a sample project and sample tasks.
   Run with: npm run seed
   Safe to re-run — it wipes existing data files first. */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuid } = require('uuid');
const db = require('./db');

async function seed() {
  const adminPass = await bcrypt.hash('Admin123!', 10);
  const memberPass = await bcrypt.hash('Member123!', 10);

  const admin = {
    id: uuid(),
    name: 'Alex Admin',
    email: 'admin@forgeboard.dev',
    passwordHash: adminPass,
    role: 'admin',
    avatarColor: '#F4A300',
    createdAt: new Date().toISOString(),
  };
  const member = {
    id: uuid(),
    name: 'Sam Member',
    email: 'sam@forgeboard.dev',
    passwordHash: memberPass,
    role: 'member',
    avatarColor: '#2B4570',
    createdAt: new Date().toISOString(),
  };

  await db.replaceCollection('users', [admin, member]);

  const project = {
    id: uuid(),
    name: 'Forgeboard Launch',
    description: 'Ship the v1 public launch of Forgeboard.',
    color: '#F4A300',
    ownerId: admin.id,
    memberIds: [admin.id, member.id],
    createdAt: new Date().toISOString(),
  };
  await db.replaceCollection('projects', [project]);

  const now = new Date().toISOString();
  const tasks = [
    {
      id: uuid(), projectId: project.id, title: 'Set up CI pipeline',
      description: 'Configure GitHub Actions for lint + test on every PR.',
      status: 'todo', priority: 'medium', assigneeId: member.id, dueDate: null,
      position: 0, createdBy: admin.id, createdAt: now, updatedAt: now,
    },
    {
      id: uuid(), projectId: project.id, title: 'Design the landing page hero',
      description: 'Blueprint-styled hero with animated pin markers.',
      status: 'todo', priority: 'high', assigneeId: admin.id, dueDate: null,
      position: 1, createdBy: admin.id, createdAt: now, updatedAt: now,
    },
    {
      id: uuid(), projectId: project.id, title: 'Build kanban drag-and-drop',
      description: 'Implement column reordering with persisted positions.',
      status: 'inprogress', priority: 'urgent', assigneeId: admin.id, dueDate: null,
      position: 0, createdBy: admin.id, createdAt: now, updatedAt: now,
    },
    {
      id: uuid(), projectId: project.id, title: 'Write API documentation',
      description: 'Document all REST endpoints in the README.',
      status: 'review', priority: 'low', assigneeId: member.id, dueDate: null,
      position: 0, createdBy: member.id, createdAt: now, updatedAt: now,
    },
    {
      id: uuid(), projectId: project.id, title: 'Project scaffolding',
      description: 'Initialize client + server workspaces.',
      status: 'done', priority: 'medium', assigneeId: admin.id, dueDate: null,
      position: 0, createdBy: admin.id, createdAt: now, updatedAt: now,
    },
  ];
  await db.replaceCollection('tasks', tasks);
  await db.replaceCollection('comments', []);

  console.log('Seed complete.');
  console.log('Admin login  -> admin@forgeboard.dev / Admin123!');
  console.log('Member login -> sam@forgeboard.dev / Member123!');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
