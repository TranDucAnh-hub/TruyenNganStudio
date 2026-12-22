const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
process.env.STUDIO_DB_PATH = path.join(dir, 'test.sqlite');
process.env.STUDIO_SKIP_LEGACY_IMPORT = '1';
const db = require('../db');

test('SQLite lưu được giữa hai tiến trình và xử lý mã truyện có dấu nháy', async () => {
  await db.initDb();
  db.upsertStory({ id: "test'1", title: 'Truyện thử' });
  const child = spawnSync(process.execPath, ['-e', `
    const db = require('./db');
    (async () => { await db.initDb(); db.updateStory("test'1", { title: 'Đã sửa' }); db.closeDb(); })()
      .catch(() => process.exit(1));
  `], { cwd: path.join(__dirname, '..'), env: process.env, encoding: 'utf8' });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(db.getStory("test'1").title, 'Đã sửa');
  assert.equal(db.getStory("' OR 1=1 --"), null);
});

test('Lưu danh sách lỗi sẽ hoàn tác', () => {
  assert.throws(() => db.saveStories([{ id: 'valid' }, { title: 'Thiếu mã' }]), /./);
});

test.after(() => { db.closeDb(); fs.rmSync(dir, { recursive: true, force: true }); });
