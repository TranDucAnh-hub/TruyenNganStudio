const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const SQLITE_FILE = process.env.STUDIO_DB_PATH || path.join(ROOT, 'database.sqlite');
const JSON_BACKUP = path.join(ROOT, 'database.json');
let db;

async function initDb() {
  if (db) return db;
  const existed = fs.existsSync(SQLITE_FILE);
  db = new DatabaseSync(SQLITE_FILE);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    db.exec(`
      CREATE TABLE IF NOT EXISTS stories (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS published_database (id TEXT PRIMARY KEY, data TEXT NOT NULL, published_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
    if (!existed && process.env.STUDIO_SKIP_LEGACY_IMPORT !== '1' && fs.existsSync(JSON_BACKUP) && !importFromJsonFile(JSON_BACKUP)) {
      throw new Error('Không thể nhập database.json');
    }
    return db;
  } catch (error) {
    db.close();
    db = null;
    throw error;
  }
}

function getDb() {
  if (!db) throw new Error('Cần khởi tạo cơ sở dữ liệu trước.');
  return db;
}
function transaction(work) {
  const d = getDb();
  d.exec('BEGIN IMMEDIATE');
  try {
    const result = work(d);
    d.exec('COMMIT');
    return result;
  } catch (error) {
    d.exec('ROLLBACK');
    throw error;
  }
}
function parseRows(rows) {
  return rows.map(row => JSON.parse(row.data));
}
function getStories() {
  return parseRows(getDb().prepare('SELECT data FROM stories ORDER BY id DESC').all());
}
function getStory(id) {
  const row = getDb().prepare('SELECT data FROM stories WHERE id = ?').get(String(id));
  return row ? JSON.parse(row.data) : null;
}
function upsertStory(story) {
  if (!story || !story.id) throw new Error('Thiếu mã truyện');
  getDb().prepare('INSERT OR REPLACE INTO stories (id, data, updated_at) VALUES (?, ?, ?)')
    .run(String(story.id), JSON.stringify(story), new Date().toISOString());
}
function saveStories(stories) {
  return transaction(d => {
    // Giữ thông tin video do worker cập nhật trong lúc trình duyệt đang mở.
    const previous = new Map(getStories().map(s => [s.id, s]));
    d.exec('DELETE FROM stories');
    for (const story of stories) {
      const old = previous.get(story.id);
      const next = { ...story };
      if (old?.status === 'ready_manual' && next.status !== 'archived') {
        next.status = 'ready_manual';
        next.manualReadyAt = old.manualReadyAt;
      }
      // Không ghi đè bản dựng mới bằng dữ liệu cũ từ trình duyệt.
      if (old?.agentRenderedAt && (!next.agentRenderedAt || old.agentRenderedAt > next.agentRenderedAt)) {
        for (const key of ['editedVideoReady', 'agentVideoPath', 'agentDurationSec', 'agentRenderedAt', 'renderRebuildStatus']) {
          if (old[key] !== undefined) next[key] = old[key];
        }
      }
      if (old?.renderRebuildStatus === 'running' || old?.renderRebuildStatus === 'failed') {
        next.renderRebuildStatus = old.renderRebuildStatus;
      }
      if (old?.editedVideoReady && !next.editedVideoReady) {
        next.stage = 5;
        next.status = old.status;
        for (const key of ['editedVideoReady', 'agentVideoPath', 'agentDurationSec', 'agentRenderedAt']) {
          if (old[key] !== undefined) next[key] = old[key];
        }
      }
      upsertStory(next);
    }
    setMeta('storyCounter', stories.length);
    return stories;
  });
}
function updateStory(id, patch) {
  return transaction(() => {
    const existing = getStory(id);
    if (!existing) return false;
    const merged = { ...existing, ...patch, id: String(id) };
    upsertStory(merged);
    return merged;
  });
}
function markStoryRendered(id, videoPath, durationSec) {
  return updateStory(id, { editedVideoReady: true, agentVideoPath: videoPath,
    agentDurationSec: durationSec, agentRenderedAt: new Date().toISOString(), status: 'in_progress', stage: 5 });
}
function getPublished() {
  return parseRows(getDb().prepare('SELECT data FROM published_database ORDER BY published_at DESC').all());
}
function savePublished(records) {
  return transaction(d => {
    d.exec('DELETE FROM published_database');
    const stmt = d.prepare('INSERT INTO published_database (id, data, published_at) VALUES (?, ?, ?)');
    for (const r of records) stmt.run(String(r.id), JSON.stringify(r), new Date().toISOString());
  });
}
function getState(key) {
  const row = getDb().prepare('SELECT value FROM app_state WHERE key = ?').get(String(key));
  return row ? JSON.parse(row.value) : null;
}
function setState(key, value) {
  getDb().prepare('INSERT OR REPLACE INTO app_state (key, value, updated_at) VALUES (?, ?, ?)')
    .run(String(key), JSON.stringify(value), new Date().toISOString());
}
function removeState(key) { getDb().prepare('DELETE FROM app_state WHERE key = ?').run(String(key)); }
function getMeta(key, fallback) {
  return getDb().prepare('SELECT value FROM meta WHERE key = ?').get(String(key))?.value ?? fallback;
}
function setMeta(key, value) {
  getDb().prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(String(key), String(value));
}
function importFromJsonFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const stories = Array.isArray(parsed.stories) ? parsed.stories : [];
  const published = Array.isArray(parsed.publishedDatabase) ? parsed.publishedDatabase : (parsed.database || []);
  saveStories(stories);
  savePublished(published);
  setMeta('storyCounter', parsed.storyCounter ?? stories.length);
  return true;
}
function exportToJson() {
  return { storyCounter: Number(getMeta('storyCounter', 0)) || 0, stories: getStories(),
    publishedDatabase: getPublished(), updatedAt: new Date().toISOString() };
}
function closeDb() { if (db) { db.close(); db = null; } }
module.exports = { initDb, getDb, getStories, getStory, upsertStory, saveStories, updateStory,
  markStoryRendered, getPublished, savePublished, getState, setState, removeState, getMeta,
  setMeta, importFromJsonFile, exportToJson, closeDb };
