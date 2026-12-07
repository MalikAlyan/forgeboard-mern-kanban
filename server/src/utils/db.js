// Lightweight JSON-file "database" engine.
// Each collection is a JSON array persisted to disk under /server/src/data.
// Writes are queued per-collection to avoid concurrent write corruption.
const fs = require('fs');
const path = require('path');

// On Vercel the deployed code is read-only, so the bundled JSON data is copied
// to the writable /tmp folder on first use. Demo data resets on each cold start.
const SEED_DIR = path.join(__dirname, '..', 'data');
const DATA_DIR = process.env.VERCEL ? path.join('/tmp', 'forgeboard-data') : SEED_DIR;
if (process.env.VERCEL && !fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(SEED_DIR)) {
    for (const f of fs.readdirSync(SEED_DIR)) {
      if (f.endsWith('.json')) fs.copyFileSync(path.join(SEED_DIR, f), path.join(DATA_DIR, f));
    }
  }
}

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const writeQueues = {};

function filePath(collection) {
  return path.join(DATA_DIR, `${collection}.json`);
}

function ensureFile(collection) {
  const fp = filePath(collection);
  if (!fs.existsSync(fp)) {
    fs.writeFileSync(fp, '[]', 'utf-8');
  }
  return fp;
}

function readAll(collection) {
  const fp = ensureFile(collection);
  const raw = fs.readFileSync(fp, 'utf-8');
  try {
    return JSON.parse(raw || '[]');
  } catch (err) {
    console.error(`Failed to parse ${collection}.json, resetting to []`, err);
    return [];
  }
}

function writeAll(collection, data) {
  // Queue writes per-collection so concurrent async calls don't clobber each other.
  const prev = writeQueues[collection] || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(() => {
      const fp = ensureFile(collection);
      const tmp = `${fp}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tmp, fp);
    });
  writeQueues[collection] = next;
  return next;
}

function findAll(collection, predicate) {
  const all = readAll(collection);
  return predicate ? all.filter(predicate) : all;
}

function findOne(collection, predicate) {
  return readAll(collection).find(predicate) || null;
}

function findById(collection, id) {
  return findOne(collection, (item) => item.id === id);
}

async function insert(collection, record) {
  const all = readAll(collection);
  all.push(record);
  await writeAll(collection, all);
  return record;
}

async function updateById(collection, id, updates) {
  const all = readAll(collection);
  const idx = all.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
  await writeAll(collection, all);
  return all[idx];
}

async function replaceCollection(collection, newArray) {
  await writeAll(collection, newArray);
  return newArray;
}

async function removeById(collection, id) {
  const all = readAll(collection);
  const next = all.filter((item) => item.id !== id);
  const removed = all.length !== next.length;
  if (removed) await writeAll(collection, next);
  return removed;
}

module.exports = {
  readAll,
  findAll,
  findOne,
  findById,
  insert,
  updateById,
  removeById,
  replaceCollection,
};
