// Cho phép chạy `node server.js` ngay tại thư mục TruyenNganStudio.
// Server và toàn bộ tài nguyên web nằm trong truyen-ngan-ai-studio/.
const path = require('path');
const appDir = path.join(__dirname, 'truyen-ngan-ai-studio');

process.chdir(appDir);
require(path.join(appDir, 'server.js'));
