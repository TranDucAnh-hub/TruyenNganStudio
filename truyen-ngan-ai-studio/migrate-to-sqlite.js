const path = require('path');
const db = require('./db');

(async () => {
  await db.initDb();
  const imported = db.importFromJsonFile(path.join(__dirname, 'database.json'));
  if (imported) {
    console.log('✅ Đã migrate database.json → database.sqlite');
    const data = db.exportToJson();
    console.log(`📊 Stories: ${data.stories.length}, Published: ${data.publishedDatabase.length}`);
  } else {
    console.log('⚠️ Không có database.json để migrate hoặc đã migrate rồi.');
  }
  db.closeDb();
})();
