require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { execFile } = require('child_process');

const app = express();
app.disable('x-powered-by');
const PORT = Number(process.env.PORT) || 3000;
const CEO_SECRET = String(process.env.CEO_PIN || 'CEO2026').trim().toUpperCase();
const ZALO_CFG_FILE = path.join(__dirname, 'zalo_config.json');
const DATABASE_FILE = path.join(__dirname, 'database.json');
const ROOT_DOCS_DIR = path.join(__dirname, 'docs');
fs.mkdirSync(ROOT_DOCS_DIR, { recursive: true });

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(express.json({ limit: '15mb' }));
const ROOT_VIDEOS_DIR = path.join(__dirname, 'videos');
fs.mkdirSync(ROOT_VIDEOS_DIR, { recursive: true });
// Middleware kiểm tra tính hợp lệ trước khi static phục vụ /videos (không bao giờ trả về .mp4 rỗng 0 byte)
app.get('/videos/:filename', async (req, res, next) => {
  try {
    const rawName = path.basename(String(req.params.filename || ''));
    if (!rawName || rawName.includes('..')) return res.status(400).json({ ok: false, error: 'Tên tệp không hợp lệ' });

    if (/\.mp4$/i.test(rawName)) {
      const safeId = rawName.replace(/\.mp4$/i, '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (!safeId || `${safeId}.mp4`.toLowerCase() !== rawName.toLowerCase()) {
        return res.status(400).json({ ok: false, error: 'Mã video không hợp lệ' });
      }
      const ensured = await ensureValidMp4ForStory(safeId);
      if (!ensured.ok) {
        return res.status(ensured.statusCode || 404).json({ ok: false, error: ensured.error });
      }
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Story-Id', safeId);
      if (req.query.download === '1' || req.query.download === 'true') {
        res.setHeader('Content-Disposition', `attachment; filename="${safeId}.mp4"; filename*=UTF-8''${encodeURIComponent(safeId + '.mp4')}`);
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      } else {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      }
      return res.sendFile(ensured.mp4Path);
    }

    if (/\.webm$/i.test(rawName)) {
      const filePath = path.join(ROOT_VIDEOS_DIR, rawName);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 512) {
        return res.status(404).json({ ok: false, error: 'Không tìm thấy tệp WebM hợp lệ' });
      }
      res.setHeader('Content-Type', 'video/webm');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      return res.sendFile(filePath);
    }

    return next();
  } catch (err) {
    console.error('Lỗi phục vụ video:', err);
    return res.status(500).json({ ok: false, error: 'Lỗi đọc tệp video trên server' });
  }
});
app.use('/videos', express.static(ROOT_VIDEOS_DIR));
const PUBLIC_DIR = path.join(__dirname, 'public');
app.get('/', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});
app.use(express.static(PUBLIC_DIR));

const ROOT_AUDIO_DIR = path.join(__dirname, 'public', 'audio');
const BGM_FILE_PATH = path.join(ROOT_AUDIO_DIR, 'bgm.mp3');
const BGM_RECOMMENDED_GAIN = 0.14;

app.get('/api/audio/bgm/info', (req, res) => {
  const exists = fs.existsSync(BGM_FILE_PATH) && fs.statSync(BGM_FILE_PATH).size > 1024;
  res.json({
    ok: exists,
    url: '/audio/bgm.mp3',
    constantGainRecommended: BGM_RECOMMENDED_GAIN,
  });
});

app.get('/api/audio/bgm', (req, res) => {
  if (!fs.existsSync(BGM_FILE_PATH) || fs.statSync(BGM_FILE_PATH).size < 1024) {
    return res.status(404).json({ ok: false, error: 'Audio unavailable' });
  }
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.sendFile(BGM_FILE_PATH);
});

const db = require('./db');

function saveDB() {
  // SQLite tự lưu, không cần làm gì thêm
}

function getStateValue(key) {
  return db.getState(key);
}

function setStateValue(key, val) {
  db.setState(key, val);
}

const ALLOWED_TTS_HOSTS = new Set(['translate.googleapis.com', 'translate.google.com']);
const MAX_TTS_BYTES = 5 * 1024 * 1024;

function isAllowedTtsUrl(rawUrl, baseUrl) {
  try {
    const u = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
    if (u.protocol !== 'https:') return null;
    if (!ALLOWED_TTS_HOSTS.has(u.hostname.toLowerCase())) return null;
    return u;
  } catch {
    return null;
  }
}

function fetchHttpsBuffer(url, depth = 0) {
  return new Promise((resolve, reject) => {
    if (depth > 3) return reject(new Error('Too many redirects'));
    const parsedUrl = isAllowedTtsUrl(url);
    if (!parsedUrl) return reject(new Error('Disallowed TTS URL'));
    const req = https.get(
      parsedUrl.toString(),
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'audio/mpeg,audio/*;q=0.9,*/*;q=0.8',
        },
        timeout: 10000,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          const nextUrl = isAllowedTtsUrl(res.headers.location, parsedUrl);
          res.resume();
          if (!nextUrl) return reject(new Error('Disallowed TTS redirect target'));
          return resolve(fetchHttpsBuffer(nextUrl.toString(), depth + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`TTS HTTP ${res.statusCode}`));
        }
        const chunks = [];
        let totalBytes = 0;
        res.on('data', (c) => {
          totalBytes += c.length;
          if (totalBytes > MAX_TTS_BYTES) {
            res.destroy(new Error('TTS response too large'));
            return;
          }
          chunks.push(c);
        });
        res.on('end', () => resolve(Buffer.concat(chunks)));
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('TTS timeout'));
    });
  });
}

// Phiên đăng nhập CEO & chống brute-force
const CEO_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const ceoSessions = new Map();
const loginAttempts = new Map();
const MAX_LOGIN_FAILS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  String(cookieHeader).split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function timingSafeEqualPin(inputPin, expectedPin) {
  const h1 = crypto.createHash('sha256').update(String(inputPin || '')).digest();
  const h2 = crypto.createHash('sha256').update(String(expectedPin || '')).digest();
  return crypto.timingSafeEqual(h1, h2);
}

function requireCeoAuth(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = cookies.ceo_session || bearerToken;
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Chưa đăng nhập quyền Tổng Giám đốc.' });
  }
  const session = ceoSessions.get(token);
  if (!session || Date.now() > session.expiresAt) {
    ceoSessions.delete(token);
    return res.status(401).json({ ok: false, error: 'Phiên đăng nhập CEO đã hết hạn.' });
  }
  return next();
}

// 1. API xác thực CEO phía Server
app.post('/api/ceo/login', (req, res) => {
  const clientIp = String(req.ip || req.socket?.remoteAddress || 'unknown');
  const now = Date.now();
  const rec = loginAttempts.get(clientIp);
  if (rec && now < rec.resetAt && rec.count >= MAX_LOGIN_FAILS) {
    return res.status(429).json({ ok: false, message: 'Thử sai quá nhiều lần. Vui lòng thử lại sau 15 phút.' });
  }

  const pin = String(req.body?.pin || '').trim().toUpperCase();
  if (pin && timingSafeEqualPin(pin, CEO_SECRET)) {
    loginAttempts.delete(clientIp);
    const sessionToken = crypto.randomBytes(32).toString('hex');
    ceoSessions.set(sessionToken, { role: 'CEO', expiresAt: now + CEO_SESSION_TTL_MS });
    res.setHeader('Set-Cookie', `ceo_session=${sessionToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(CEO_SESSION_TTL_MS / 1000)}`);
    return res.json({ ok: true, role: 'CEO', name: 'Trần Đức Anh' });
  }

  if (!rec || now >= rec.resetAt) {
    loginAttempts.set(clientIp, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    rec.count += 1;
  }
  return res.status(401).json({ ok: false, message: 'Mã bảo mật không đúng!' });
});

// 2. API trạng thái phiên làm việc nhẹ (không lưu SQLite)
app.get('/api/state', (req, res) => {
  res.json({ ok: true, persistence: 'disabled' });
});

// 3. Hệ thống lưu trữ bền vững Bản nháp & Database Xuất bản chính thức (database.json)
const MAX_STORIES_STATE = 200;
const MAX_PUBLISHED_RECORDS = 500;

function formatVnDateTime(ms) {
  try {
    return new Date(ms).toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour12: false,
    });
  } catch {
    return new Date(ms).toISOString();
  }
}

function parseTimestampMs(val, fallbackMs) {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return Math.floor(val);
  }
  if (typeof val === 'string' && val.trim()) {
    const num = Number(val.trim());
    if (Number.isFinite(num) && num > 0) return Math.floor(num);
    const parsed = Date.parse(val.trim());
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return fallbackMs;
}

function formatDurationVi(ms) {
  const totalSec = Math.max(0, Math.floor(Number(ms || 0) / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const parts = [];
  if (hours > 0) parts.push(`${hours} giờ`);
  if (mins > 0) parts.push(`${mins} phút`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs} giây`);
  return parts.join(' ');
}

function sanitizeHistoryList(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(0, 100)
    .map((item) => {
      if (typeof item === 'string') return item.slice(0, 500);
      if (item && typeof item === 'object') {
        return JSON.stringify(item).slice(0, 500);
      }
      return '';
    })
    .filter(Boolean);
}

function sanitizeScenesList(scenes) {
  if (!Array.isArray(scenes)) return [];
  return scenes
    .slice(0, 30)
    .filter((sc) => sc && typeof sc === 'object')
    .map((sc, idx) => ({
      index: Number.isFinite(Number(sc.index)) ? Number(sc.index) : idx + 1,
      title: String(sc.title || `Cảnh ${idx + 1}`).slice(0, 200),
      narration: String(sc.narration || sc.text || sc.dialogue || '').slice(0, 4000),
      visualPrompt: String(sc.visualPrompt || sc.visual || '').slice(0, 1500),
      mood: String(sc.mood || '').slice(0, 80),
      cameraMove: String(sc.cameraMove || '').slice(0, 80),
      settingTheme: String(sc.settingTheme || '').slice(0, 120),
      palette: Array.isArray(sc.palette) ? sc.palette.slice(0, 10).map((c) => String(c).slice(0, 32)) : undefined,
      props: Array.isArray(sc.props) ? sc.props.slice(0, 15).map((p) => String(p).slice(0, 80)) : undefined,
    }));
}

function sanitizePlatformsList(platforms) {
  if (Array.isArray(platforms)) {
    return platforms.map((p) => String(p || '').trim().slice(0, 80)).filter(Boolean).slice(0, 20);
  }
  if (typeof platforms === 'string') {
    return platforms.split(',').map((p) => p.trim().slice(0, 80)).filter(Boolean).slice(0, 20);
  }
  return [];
}

function sanitizeStoryItem(story) {
  if (!story || typeof story !== 'object' || Array.isArray(story)) return null;
  const copy = { ...story };
  if (copy.id !== undefined) copy.id = String(copy.id).trim().slice(0, 64);
  if (copy.title !== undefined) copy.title = String(copy.title).slice(0, 300);
  if (copy.genre !== undefined) copy.genre = String(copy.genre).slice(0, 120);
  if (Array.isArray(copy.history)) copy.history = sanitizeHistoryList(copy.history);
  if (Array.isArray(copy.scenes)) copy.scenes = sanitizeScenesList(copy.scenes);
  if (copy.publishedPlatforms !== undefined) copy.publishedPlatforms = sanitizePlatformsList(copy.publishedPlatforms);
  return copy;
}

function sortPublishedNewestFirst(list) {
  return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
    const tB = Number(b?.publishedAtMs) || Date.parse(b?.publishedAt || '') || 0;
    const tA = Number(a?.publishedAtMs) || Date.parse(a?.publishedAt || '') || 0;
    return tB - tA;
  });
}

function readDatabaseFile() {
  try {
    const stories = db.getStories();
    const published = db.getPublished();
    const counter = Number(db.getMeta('storyCounter', stories.length)) || 0;
    return { storyCounter: counter, stories, publishedDatabase: published };
  } catch (err) {
    console.warn('[Database] Không đọc được database, dùng dữ liệu mặc định:', err?.message || err);
    return { storyCounter: 0, stories: [], publishedDatabase: [] };
  }
}

function writeDatabaseFile(payload) {
  try {
    if (Array.isArray(payload.stories)) {
      db.saveStories(payload.stories);
    }
    if (Array.isArray(payload.publishedDatabase)) {
      db.savePublished(payload.publishedDatabase);
    }
    if (payload.storyCounter !== undefined) {
      db.setMeta('storyCounter', payload.storyCounter);
    }
    const out = db.exportToJson();
    return out;
  } catch (err) {
    console.error('[Database] Lỗi ghi SQLite:', err?.message || err);
    throw err;
  }
}

app.get('/api/stories/state', (req, res) => {
  try {
    const db = readDatabaseFile();
    return res.json({
      ok: true,
      storyCounter: db.storyCounter,
      stories: db.stories,
      database: db.publishedDatabase,
    });
  } catch (err) {
    console.error('[Database] Lỗi đọc /api/stories/state:', err);
    return res.status(500).json({ ok: false, error: 'Không đọc được trạng thái truyện từ database.json' });
  }
});

app.post('/api/stories/state', requireCeoAuth, (req, res) => {
  try {
    const body = req.body || {};
    if (!Array.isArray(body.stories)) {
      return res.status(400).json({ ok: false, error: 'Trường stories phải là một mảng hợp lệ.' });
    }
    const current = readDatabaseFile();
    const nextCounter = body.storyCounter !== undefined && Number.isFinite(Number(body.storyCounter))
      ? Math.max(0, Math.floor(Number(body.storyCounter)))
      : current.storyCounter;
    const cleanStories = body.stories
      .slice(0, MAX_STORIES_STATE)
      .map(sanitizeStoryItem)
      .filter((s) => s && s.id);

    const saved = writeDatabaseFile({
      storyCounter: nextCounter,
      stories: [...cleanStories, ...current.stories.filter(old => !cleanStories.some(next => next.id === old.id))],
      publishedDatabase: current.publishedDatabase,
    });
    setStateValue('stories', saved.stories);
    return res.json({
      ok: true,
      storyCounter: saved.storyCounter,
      stories: saved.stories,
      database: saved.publishedDatabase,
    });
  } catch (err) {
    console.error('[Database] Lỗi lưu /api/stories/state:', err);
    return res.status(500).json({ ok: false, error: 'Không lưu được trạng thái truyện vào database.json' });
  }
});

// Xuất bản trên mạng xã hội do người dùng thực hiện sau khi tải video.
app.post('/api/stories/publish', requireCeoAuth, (req, res) => {
  return res.status(410).json({ ok: false, error: 'Vui lòng tải MP4 và đăng thủ công.' });
});

app.get('/api/database/stories', (req, res) => {
  try {
    const db = readDatabaseFile();
    return res.json({
      ok: true,
      database: sortPublishedNewestFirst(db.publishedDatabase),
    });
  } catch (err) {
    console.error('[Database] Lỗi đọc /api/database/stories:', err);
    return res.status(500).json({ ok: false, error: 'Không đọc được danh sách database xuất bản.' });
  }
});

// 4. Xuất và phục vụ tệp PDF thực tế trong thư mục /docs/<storyId>.pdf
let PDFDocumentClass = null;
try { PDFDocumentClass = require('pdfkit'); } catch {}

function resolvePdfUnicodeFonts() {
  const candidates = [
    {
      regular: 'C:/Windows/Fonts/segoeui.ttf',
      bold: 'C:/Windows/Fonts/segoeuib.ttf',
      italic: 'C:/Windows/Fonts/segoeuii.ttf',
    },
    {
      regular: 'C:/Windows/Fonts/arial.ttf',
      bold: 'C:/Windows/Fonts/arialbd.ttf',
      italic: 'C:/Windows/Fonts/ariali.ttf',
    },
    {
      regular: 'C:/Windows/Fonts/tahoma.ttf',
      bold: 'C:/Windows/Fonts/tahomabd.ttf',
      italic: 'C:/Windows/Fonts/tahoma.ttf',
    },
    {
      regular: '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
      bold: '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
      italic: '/usr/share/fonts/truetype/dejavu/DejaVuSans-Oblique.ttf',
    },
  ];
  for (const set of candidates) {
    if (fs.existsSync(set.regular)) {
      return {
        hasUnicode: true,
        regular: set.regular,
        bold: fs.existsSync(set.bold) ? set.bold : set.regular,
        italic: fs.existsSync(set.italic) ? set.italic : set.regular,
      };
    }
  }
  return { hasUnicode: false, regular: 'Helvetica', bold: 'Helvetica-Bold', italic: 'Helvetica-Oblique' };
}

function toAsciiFallbackText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^\x20-\x7E\n\r\t]/g, ' ');
}

function buildMinimalAsciiPdfBuffer(lines) {
  const cleanLines = lines
    .flatMap((line) => {
      const ascii = toAsciiFallbackText(line).replace(/\r?\n/g, ' ').trim();
      if (!ascii) return [''];
      const wrapped = [];
      for (let i = 0; i < ascii.length; i += 84) {
        wrapped.push(ascii.slice(i, i + 84));
      }
      return wrapped;
    })
    .slice(0, 52);

  const escapePdfStr = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const streamLines = ['BT', '/F1 11 Tf', '50 780 Td', '14 TL'];
  cleanLines.forEach((ln, idx) => {
    streamLines.push(idx === 0 ? `(${escapePdfStr(ln)}) Tj` : `T* (${escapePdfStr(ln)}) Tj`);
  });
  streamLines.push('ET');
  const streamBody = streamLines.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamBody, 'ascii')} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let out = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(out, 'ascii'));
    out += obj;
  }
  const xrefOffset = Buffer.byteLength(out, 'ascii');
  out += `xref\n0 ${objects.length + 1}\n`;
  out += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(out, 'ascii');
}

function buildStoryPdfLinesForFallback(story, safeId) {
  const createdDisplay = story.createdAtVN || (story.createdAt ? formatVnDateTime(parseTimestampMs(story.createdAt, Date.now())) : '');
  const lines = [
    'TRUYEN NGAN AI STUDIO - HO SO BAN THAO',
    `Ma truyen: ${safeId}`,
    `Tieu de: ${story.title || 'Chua dat ten'}`,
    `The loai: ${story.genre || 'Tong hop'} | Tac gia: ${story.authorName || story.author || 'To Sang Tac AI'}`,
  ];
  if (createdDisplay) lines.push(`Ngay tao: ${createdDisplay}`);
  if (story.hook) lines.push(`Hook mo dau: ${story.hook}`);
  if (story.mysteryQuestion) lines.push(`Cau hoi bi an: ${story.mysteryQuestion}`);
  if (story.cliffhanger) lines.push(`Cliffhanger: ${story.cliffhanger}`);
  if (Array.isArray(story.scenes)) {
    story.scenes.forEach((sc, idx) => {
      if (!sc || typeof sc !== 'object') return;
      lines.push(`Canh ${idx + 1}: ${sc.title || ''}`);
      if (sc.narration || sc.text) lines.push(String(sc.narration || sc.text));
    });
  }
  if (story.content) {
    if (typeof story.content === 'string') lines.push(story.content);
    else if (typeof story.content === 'object') {
      Object.entries(story.content).forEach(([k, v]) => {
        if (v) lines.push(`${k}: ${String(v)}`);
      });
    }
  }
  if (Array.isArray(story.history)) {
    lines.push('Nhat ky san xuat:');
    story.history.forEach((h) => lines.push(`- ${String(h)}`));
  }
  return lines;
}

function cleanPdfText(value) {
  return String(value ?? '').replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u200D\u20E3]/gu, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

function generateStoryPdfBuffer(story, safeId) {
  return new Promise((resolve) => {
    if (!PDFDocumentClass) {
      return resolve(buildMinimalAsciiPdfBuffer(buildStoryPdfLinesForFallback(story, safeId)));
    }
    try {
      const fonts = resolvePdfUnicodeFonts();
      const tx = (val) => (fonts.hasUnicode ? cleanPdfText(val) : toAsciiFallbackText(cleanPdfText(val)));
      const doc = new PDFDocumentClass({
        size: 'A4',
        margin: 50,
        info: {
          Title: tx(story.title || safeId),
          Author: tx(story.authorName || story.author || 'Truyen Ngan AI Studio'),
          Subject: tx(story.genre || 'Truyen ngan AI'),
          Creator: 'Truyen Ngan AI Studio',
        },
      });

      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', () => resolve(buildMinimalAsciiPdfBuffer(buildStoryPdfLinesForFallback(story, safeId))));

      if (fonts.hasUnicode) {
        doc.registerFont('Body', fonts.regular);
        doc.registerFont('Bold', fonts.bold);
        doc.registerFont('Italic', fonts.italic);
      }
      const fRegular = fonts.hasUnicode ? 'Body' : 'Helvetica';
      const fBold = fonts.hasUnicode ? 'Bold' : 'Helvetica-Bold';
      const fItalic = fonts.hasUnicode ? 'Italic' : 'Helvetica-Oblique';

      const createdStr = story.createdAtVN
        || (story.createdAt ? formatVnDateTime(parseTimestampMs(story.createdAt, Date.now())) : formatVnDateTime(Date.now()));
      const publishedStr = story.publishedAtVN
        || (story.publishedAt ? formatVnDateTime(parseTimestampMs(story.publishedAt, Date.now())) : '');

      // Tiêu đề chính
      doc.font(fBold).fontSize(10).fillColor('#64748b').text(tx('TRUYỆN NGẮN AI STUDIO — HỒ SƠ BẢN THẢO & SẢN XUẤT'));
      doc.moveDown(0.3);
      doc.font(fBold).fontSize(20).fillColor('#0f172a').text(tx(story.title || 'Truyện ngắn chưa đặt tên'));
      doc.moveDown(0.4);

      doc.font(fRegular).fontSize(10.5).fillColor('#334155');
      doc.text(tx(`Mã dự án: ${safeId}   |   Thể loại: ${story.genre || 'Tổng hợp'}`));
      doc.text(tx(`Tác giả / Nhóm phụ trách: ${story.authorName || story.author || story.writer || 'Tổ Sáng Tác AI'}`));
      doc.text(tx(`Ngày khởi tạo: ${createdStr}${story.qaScore ? `   |   Điểm QA: ${story.qaScore}/10` : ''}`));
      if (publishedStr) {
        doc.text(tx(`Ngày xuất bản: ${publishedStr}${story.productionDurationText ? `   |   Thời gian sản xuất: ${story.productionDurationText}` : ''}`));
      }
      if (Array.isArray(story.publishedPlatforms) && story.publishedPlatforms.length > 0) {
        doc.text(tx(`Nền tảng phát hành: ${story.publishedPlatforms.join(', ')}`));
      }

      doc.moveDown(0.6);
      doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cbd5e1').lineWidth(1).stroke();
      doc.moveDown(0.7);

      const writeSection = (heading, bodyText, accentColor = '#1e293b') => {
        if (!bodyText || !String(bodyText).trim()) return;
        doc.font(fBold).fontSize(12).fillColor(accentColor).text(tx(heading));
        doc.moveDown(0.2);
        doc.font(fRegular).fontSize(10.5).fillColor('#1e293b').text(tx(String(bodyText).trim()), {
          lineGap: 3,
          align: 'left',
        });
        doc.moveDown(0.6);
      };

      writeSection('1. Hook mở đầu (3 giây giữ chân người xem)', story.hook, '#b45309');
      writeSection('2. Câu hỏi bí ẩn xuyên suốt', story.mysteryQuestion, '#1d4ed8');
      writeSection('3. Cao trào & Cliffhanger cuối tập', story.cliffhanger, '#be123c');

      if (Array.isArray(story.scenes) && story.scenes.length > 0) {
        doc.font(fBold).fontSize(13).fillColor('#0f172a').text(tx('4. Kịch bản phân cảnh chi tiết'));
        doc.moveDown(0.4);
        story.scenes.slice(0, 30).forEach((sc, idx) => {
          if (!sc || typeof sc !== 'object') return;
          const sceneTitle = sc.title ? `Cảnh ${idx + 1}: ${sc.title}` : `Cảnh ${idx + 1}`;
          const metaParts = [];
          if (sc.settingTheme) metaParts.push(`Bối cảnh: ${sc.settingTheme}`);
          if (sc.mood) metaParts.push(`Tâm trạng: ${sc.mood}`);
          if (sc.cameraMove) metaParts.push(`Góc máy: ${sc.cameraMove}`);
          doc.font(fBold).fontSize(11).fillColor('#0f766e').text(tx(sceneTitle));
          if (metaParts.length > 0) {
            doc.font(fItalic).fontSize(9.5).fillColor('#64748b').text(tx(metaParts.join(' • ')));
          }
          const narration = sc.narration || sc.text || sc.dialogue || '';
          if (narration) {
            doc.font(fRegular).fontSize(10.5).fillColor('#1e293b').text(tx(narration), { lineGap: 3 });
          }
          if (sc.visualPrompt) {
            doc.font(fItalic).fontSize(9.5).fillColor('#475569').text(tx(`Gợi ý hình ảnh 2D: ${sc.visualPrompt}`), { lineGap: 2 });
          }
          doc.moveDown(0.45);
        });
      }

      if (story.content) {
        if (typeof story.content === 'string' && story.content.trim()) {
          writeSection('5. Nội dung bản thảo', story.content);
        } else if (typeof story.content === 'object' && !Array.isArray(story.content)) {
          const entries = Object.entries(story.content).filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '');
          if (entries.length > 0) {
            doc.font(fBold).fontSize(13).fillColor('#0f172a').text(tx('5. Tài liệu & Nội dung bản thảo'));
            doc.moveDown(0.3);
            const labelMap = {
              outline: 'Đề cương',
              draft: 'Bản thảo thô',
              script: 'Kịch bản hoàn chỉnh',
              summary: 'Tóm tắt',
              moral: 'Thông điệp',
              narration: 'Lời bình',
            };
            entries.forEach(([key, val]) => {
              const label = labelMap[key] || key;
              doc.font(fBold).fontSize(10.5).fillColor('#334155').text(tx(`• ${label}:`));
              const textVal = typeof val === 'string' ? val : JSON.stringify(val, null, 2);
              doc.font(fRegular).fontSize(10).fillColor('#1e293b').text(tx(textVal), { lineGap: 2 });
              doc.moveDown(0.3);
            });
          }
        }
      }

      if (Array.isArray(story.history) && story.history.length > 0) {
        doc.moveDown(0.3);
        doc.font(fBold).fontSize(12).fillColor('#0f172a').text(tx('6. Nhật ký quy trình sản xuất'));
        doc.moveDown(0.3);
        story.history.slice(0, 100).forEach((entry) => {
          const line = typeof entry === 'string' ? entry : JSON.stringify(entry);
          if (line.trim()) {
            doc.font(fRegular).fontSize(9.5).fillColor('#334155').text(tx(`• ${line}`), { lineGap: 2 });
          }
        });
      }

      doc.moveDown(0.8);
      doc.font(fItalic).fontSize(8.5).fillColor('#94a3b8').text(
        tx(`Xuất tự động từ Truyện Ngắn AI Studio lúc ${formatVnDateTime(Date.now())}`),
        { align: 'right' }
      );

      doc.end();
    } catch {
      resolve(buildMinimalAsciiPdfBuffer(buildStoryPdfLinesForFallback(story, safeId)));
    }
  });
}

app.post('/api/docs/export-pdf', requireCeoAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const story = (body.story && typeof body.story === 'object' && !Array.isArray(body.story))
      ? body.story
      : (body.id || body.title ? body : null);
    if (!story) {
      return res.status(400).json({ ok: false, error: 'Thiếu dữ liệu story để xuất PDF.' });
    }

    const rawId = String(story.id || `story_${Date.now()}`);
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `story_${Date.now()}`;
    fs.mkdirSync(ROOT_DOCS_DIR, { recursive: true });

    const pdfBuffer = await generateStoryPdfBuffer(story, safeId);
    if (!pdfBuffer || pdfBuffer.length < 100 || !pdfBuffer.slice(0, 5).toString('ascii').startsWith('%PDF-')) {
      return res.status(500).json({ ok: false, error: 'Không tạo được tệp PDF hợp lệ.' });
    }

    const fileName = `${safeId}.pdf`;
    const pdfPath = path.join(ROOT_DOCS_DIR, fileName);
    const tmpPath = `${pdfPath}.tmp_${process.pid}_${Date.now()}`;
    try {
      fs.writeFileSync(tmpPath, pdfBuffer);
      fs.renameSync(tmpPath, pdfPath);
    } catch {
      try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch {}
      fs.writeFileSync(pdfPath, pdfBuffer);
    }

    return res.json({
      ok: true,
      storyId: safeId,
      fileName,
      url: `/api/docs/${fileName}`,
      downloadUrl: `/api/docs/${fileName}?download=1`,
      savedPath: pdfPath,
      size: pdfBuffer.length,
    });
  } catch (err) {
    console.error('[PDF] Lỗi xuất PDF:', err);
    return res.status(500).json({ ok: false, error: 'Lỗi máy chủ khi xuất tệp PDF.' });
  }
});

app.get('/api/docs/:filename', (req, res) => {
  try {
    const rawName = path.basename(String(req.params.filename || ''));
    if (!/^[a-zA-Z0-9_-]{1,64}\.pdf$/i.test(rawName)) {
      return res.status(400).json({ ok: false, error: 'Tên tệp PDF không hợp lệ.' });
    }
    const resolvedDocsDir = path.resolve(ROOT_DOCS_DIR);
    const filePath = path.resolve(ROOT_DOCS_DIR, rawName);
    if (!filePath.startsWith(resolvedDocsDir + path.sep)) {
      return res.status(400).json({ ok: false, error: 'Đường dẫn tệp không hợp lệ.' });
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      return res.status(404).json({ ok: false, error: 'Không tìm thấy tệp PDF.' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    if (req.query.download === '1' || req.query.download === 'true') {
      res.setHeader('Content-Disposition', `attachment; filename="${rawName}"; filename*=UTF-8''${encodeURIComponent(rawName)}`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${rawName}"`);
    }
    return res.sendFile(filePath);
  } catch (err) {
    console.error('[PDF] Lỗi phục vụ tệp PDF:', err);
    return res.status(500).json({ ok: false, error: 'Lỗi đọc tệp PDF trên server.' });
  }
});

// 5. API lưu video thật (.mp4 chuẩn H.264/AAC phát được mọi trình duyệt & Windows Media Player)
let ffmpegStaticPath = null;
try { ffmpegStaticPath = require('ffmpeg-static'); } catch {}

function isUsableFfmpegBinary(binPath) {
  try {
    if (!binPath || !fs.existsSync(binPath)) return false;
    const st = fs.statSync(binPath);
    if (!st.isFile() || st.size < 1024 * 1024) return false;
    if (process.platform === 'win32') {
      const fd = fs.openSync(binPath, 'r');
      try {
        const hdr = Buffer.alloc(2);
        fs.readSync(fd, hdr, 0, 2, 0);
        if (hdr[0] !== 0x4d || hdr[1] !== 0x5a) return false; // Không phải tệp PE .exe hợp lệ ('MZ')
      } finally {
        fs.closeSync(fd);
      }
    }
    return true;
  } catch {
    return false;
  }
}

let resolvedFfmpegBin = null;
function getFfmpegBin() {
  if (resolvedFfmpegBin) return resolvedFfmpegBin;
  if (isUsableFfmpegBinary(ffmpegStaticPath)) return ffmpegStaticPath;
  return 'ffmpeg';
}

function safeExecFfmpeg(args, opts, cb) {
  const bin = getFfmpegBin();
  let settled = false;
  const done = (err, stdout = '', stderr = '') => {
    if (settled) return;
    settled = true;
    cb(err, stdout, stderr);
  };
  try {
    const child = execFile(bin, args, opts, (err, stdout, stderr) => {
      done(err, stdout, stderr);
    });
    if (child && typeof child.on === 'function') {
      child.on('error', (err) => done(err, '', err?.message || ''));
    }
  } catch (syncErr) {
    done(syncErr, '', syncErr?.message || '');
  }
}

let cachedHasFfmpeg = null;
function checkFfmpegAvailable() {
  if (cachedHasFfmpeg === true) return Promise.resolve(true);
  const candidates = [];
  if (isUsableFfmpegBinary(ffmpegStaticPath)) {
    candidates.push(ffmpegStaticPath);
  } else if (ffmpegStaticPath && fs.existsSync(ffmpegStaticPath)) {
    console.warn('[FFmpeg] Tệp ffmpeg-static bị lỗi định dạng hoặc tải thiếu (EFTYPE). Đang thử ffmpeg hệ thống...');
  }
  candidates.push('ffmpeg');

  return new Promise((resolve) => {
    const tryNext = (idx) => {
      if (idx >= candidates.length) {
        cachedHasFfmpeg = false;
        return resolve(false);
      }
      const bin = candidates[idx];
      let settled = false;
      const onDone = (err) => {
        if (settled) return;
        settled = true;
        if (!err) {
          resolvedFfmpegBin = bin;
          cachedHasFfmpeg = true;
          return resolve(true);
        }
        tryNext(idx + 1);
      };
      try {
        const child = execFile(bin, ['-version'], { timeout: 5000 }, (err) => onDone(err));
        if (child && typeof child.on === 'function') {
          child.on('error', (err) => onDone(err));
        }
      } catch (syncErr) {
        onDone(syncErr);
      }
    };
    tryNext(0);
  });
}

function inspectMp4Container(filePath) {
  const result = {
    ok: false,
    size: 0,
    hasFtyp: false,
    hasMoov: false,
    hasMdat: false,
    hasFaststart: false,
    hasAvc: false,
    hasMp4a: false,
    boxes: []
  };
  try {
    if (!filePath || !fs.existsSync(filePath)) return result;
    const stat = fs.statSync(filePath);
    result.size = stat.size;
    if (!stat.isFile() || stat.size < 2048) return result;

    const fd = fs.openSync(filePath, 'r');
    try {
      const hdrBuf = Buffer.alloc(16);
      let pos = 0;
      let moovOffset = -1;
      let mdatOffset = -1;
      let moovSize = 0;

      while (pos + 8 <= stat.size) {
        const readBytes = fs.readSync(fd, hdrBuf, 0, Math.min(16, stat.size - pos), pos);
        if (readBytes < 8) break;
        let boxSize = hdrBuf.readUInt32BE(0);
        const boxType = hdrBuf.slice(4, 8).toString('ascii');
        if (boxSize === 1) {
          if (readBytes < 16) break;
          boxSize = Number(hdrBuf.readBigUInt64BE(8));
        } else if (boxSize === 0) {
          boxSize = stat.size - pos;
        }
        if (!Number.isFinite(boxSize) || boxSize < 8 || pos + boxSize > stat.size) {
          return result;
        }
        result.boxes.push(boxType);
        if (pos === 0 && boxType === 'ftyp' && boxSize >= 16) {
          result.hasFtyp = true;
        } else if (boxType === 'moov') {
          result.hasMoov = true;
          moovOffset = pos;
          moovSize = boxSize;
        } else if (boxType === 'mdat') {
          result.hasMdat = true;
          mdatOffset = pos;
        }
        pos += boxSize;
      }

      if (moovOffset >= 0 && moovSize > 8 && moovSize <= 20 * 1024 * 1024) {
        const moovBuf = Buffer.alloc(moovSize);
        fs.readSync(fd, moovBuf, 0, moovSize, moovOffset);
        result.hasAvc = moovBuf.includes(Buffer.from('avc1')) || moovBuf.includes(Buffer.from('avc3')) || moovBuf.includes(Buffer.from('hvc1'));
        result.hasMp4a = moovBuf.includes(Buffer.from('mp4a'));
      }

      result.hasFaststart = result.hasMoov && result.hasMdat && moovOffset < mdatOffset;
      result.ok = result.hasFtyp && result.hasMoov && result.hasMdat;
      return result;
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return result;
  }
}

function isValidMp4File(filePath) {
  return inspectMp4Container(filePath).ok;
}

function probeMediaStreams(filePath) {
  return new Promise((resolve) => {
    if (!filePath || !fs.existsSync(filePath)) {
      return resolve({ ok: false, hasVideo: false, hasAudio: false, error: 'Tệp không tồn tại' });
    }
    safeExecFfmpeg(['-hide_banner', '-i', filePath], { timeout: 15000 }, (err, stdout, stderr) => {
      const info = String(stderr || '');
      const videoMatch = info.match(/Stream\s+#\d+:\d+[^:]*:\s*Video:\s*([^\r\n]+)/i);
      const audioMatch = info.match(/Stream\s+#\d+:\d+[^:]*:\s*Audio:\s*([^\r\n]+)/i);
      const durMatch = info.match(/Duration:\s*(\d+:\d+:\d+(?:\.\d+)?)/i);
      const dimMatch = videoMatch?.[1]?.match(/(\d{2,5})x(\d{2,5})/);
      const hasVideo = Boolean(videoMatch);
      const hasAudio = Boolean(audioMatch);
      resolve({
        ok: hasVideo,
        hasVideo,
        hasAudio,
        videoInfo: videoMatch ? videoMatch[1].trim() : '',
        audioInfo: audioMatch ? audioMatch[1].trim() : '',
        width: dimMatch ? Number(dimMatch[1]) : 0,
        height: dimMatch ? Number(dimMatch[2]) : 0,
        duration: durMatch ? durMatch[1] : '',
        raw: info
      });
    });
  });
}

function verifyMediaDecodable(filePath) {
  return new Promise((resolve) => {
    safeExecFfmpeg(
      ['-v', 'error', '-t', '2', '-i', filePath, '-f', 'null', '-'],
      { timeout: 12000 },
      (err, stdout, stderr) => {
        const errText = String(stderr || '').trim();
        resolve({
          ok: !err && errText.length === 0,
          error: errText || (err ? err.message : '')
        });
      }
    );
  });
}

async function transcodeToStandardMp4(inputPath, mp4Path) {
  const probe = await probeMediaStreams(inputPath);
  if (!probe.hasVideo) {
    return { ok: false, error: 'Tệp video nguồn không có luồng hình ảnh hợp lệ.' };
  }

  const tmpMp4Path = `${mp4Path}.tmp_${process.pid}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.mp4`;
  const cleanupTmp = () => {
    try { if (fs.existsSync(tmpMp4Path)) fs.unlinkSync(tmpMp4Path); } catch {}
  };
  const cleanupBadFinal = () => {
    try {
      if (fs.existsSync(mp4Path) && !isValidMp4File(mp4Path)) {
        fs.unlinkSync(mp4Path);
      }
    } catch {}
  };

  // Đảm bảo kích thước chẵn cho libx264 (yuv420p yêu cầu width & height chia hết cho 2; vd 405x720 -> 406x720)
  const vfChain = 'pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:color=black,setsar=1,setpts=PTS-STARTPTS';
  const args = [
    '-y',
    '-fflags', '+genpts',
    '-i', inputPath
  ];

  if (probe.hasAudio) {
    args.push(
      '-map', '0:v:0',
      '-map', '0:a:0',
      '-vf', vfChain,
      '-af', 'aresample=async=1:first_pts=0,asetpts=PTS-STARTPTS'
    );
  } else {
    // Nếu MediaRecorder chỉ quay canvas chưa có audio track -> tạo luồng AAC im lặng chuẩn 44.1kHz stereo
    args.push(
      '-f', 'lavfi',
      '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
      '-map', '0:v:0',
      '-map', '1:a:0',
      '-vf', vfChain,
      '-shortest'
    );
  }

  args.push(
    '-c:v', 'libx264',
    '-profile:v', 'baseline',
    '-level', '3.1',
    '-preset', 'superfast',
    '-crf', '24',
    '-threads', '0',
    '-pix_fmt', 'yuv420p',
    '-r', '24',
    '-fps_mode', 'cfr',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '44100',
    '-ac', '2',
    '-avoid_negative_ts', 'make_zero',
    '-movflags', '+faststart',
    tmpMp4Path
  );

  const runResult = await new Promise((resolve) => {
    safeExecFfmpeg(args, { timeout: 180000 }, (err, stdout, stderr) => {
      resolve({ err, stderr: String(stderr || '') });
    });
  });

  if (runResult.err) {
    console.error('FFmpeg transcode failed:', runResult.err?.message, runResult.stderr.slice(-500));
    cleanupTmp();
    cleanupBadFinal();
    return { ok: false, error: 'FFmpeg chuyển đổi MP4 thất bại' };
  }

  const info = inspectMp4Container(tmpMp4Path);
  if (!info.ok || !info.hasAvc || !info.hasMp4a) {
    console.error('MP4 container invalid after transcode:', info);
    cleanupTmp();
    cleanupBadFinal();
    return { ok: false, error: 'Tệp MP4 sau chuyển đổi không đạt chuẩn H.264/AAC' };
  }

  const decCheck = await verifyMediaDecodable(tmpMp4Path);
  if (!decCheck.ok) {
    console.error('MP4 decode verification failed:', decCheck.error);
    cleanupTmp();
    cleanupBadFinal();
    return { ok: false, error: 'Tệp MP4 sau chuyển đổi bị lỗi luồng dữ liệu' };
  }

  try {
    try { if (fs.existsSync(mp4Path)) fs.unlinkSync(mp4Path); } catch {}
    fs.renameSync(tmpMp4Path, mp4Path);
    return { ok: true, mp4Path, size: info.size, container: info };
  } catch (err) {
    cleanupTmp();
    cleanupBadFinal();
    return { ok: false, error: err?.message || 'Không thể lưu tệp MP4 hoàn chỉnh' };
  }
}

const inflightMp4Repairs = new Map();
function ensureValidMp4ForStory(safeId) {
  if (!safeId) {
    return Promise.resolve({ ok: false, statusCode: 400, error: 'Thiếu mã truyện' });
  }
  if (inflightMp4Repairs.has(safeId)) {
    return inflightMp4Repairs.get(safeId);
  }

  const job = (async () => {
    fs.mkdirSync(ROOT_VIDEOS_DIR, { recursive: true });
    const story = db.getStory(safeId);
    const storedName = story?.agentVideoPath ? path.basename(story.agentVideoPath) : '';
    const selectedName = /^[a-zA-Z0-9_-]+[.]mp4$/i.test(storedName) ? storedName : safeId + '.mp4';
    const mp4Path = path.join(ROOT_VIDEOS_DIR, selectedName);
    const webmPath = path.join(ROOT_VIDEOS_DIR, `${safeId}.webm`);

    if (fs.existsSync(mp4Path)) {
      if (isValidMp4File(mp4Path)) {
        return { ok: true, mp4Path, size: fs.statSync(mp4Path).size };
      }
      // Xóa ngay tệp .mp4 rỗng 0 byte hoặc bị hỏng để không bao giờ phục vụ nhầm
      try { fs.unlinkSync(mp4Path); } catch {}
    }

    const legacyMp4 = path.join(__dirname, 'public', 'videos', `${safeId}.mp4`);
    if (fs.existsSync(legacyMp4) && isValidMp4File(legacyMp4)) {
      try {
        fs.copyFileSync(legacyMp4, mp4Path);
        if (isValidMp4File(mp4Path)) {
          return { ok: true, mp4Path, size: fs.statSync(mp4Path).size };
        }
      } catch {}
    }

    if (fs.existsSync(webmPath) && fs.statSync(webmPath).size >= 512) {
      const hasFfmpeg = await checkFfmpegAvailable();
      if (!hasFfmpeg) {
        return {
          ok: false,
          statusCode: 503,
          error: 'Server thiếu FFmpeg để chuyển đổi tệp WebM sang MP4 chuẩn H.264/AAC.'
        };
      }
      const transRes = await transcodeToStandardMp4(webmPath, mp4Path);
      if (transRes.ok) {
        return { ok: true, mp4Path, size: transRes.size, repaired: true };
      }
      return {
        ok: false,
        statusCode: 422,
        error: transRes.error || 'Không thể phục hồi MP4 từ tệp WebM.'
      };
    }

    return {
      ok: false,
      statusCode: 404,
      error: 'Không tìm thấy tệp video MP4 hợp lệ.'
    };
  })().finally(() => {
    inflightMp4Repairs.delete(safeId);
  });

  inflightMp4Repairs.set(safeId, job);
  return job;
}

async function repairVideosDirectoryOnStartup() {
  try {
    if (!fs.existsSync(ROOT_VIDEOS_DIR)) return;
    const entries = fs.readdirSync(ROOT_VIDEOS_DIR);
    for (const name of entries) {
      const fullPath = path.join(ROOT_VIDEOS_DIR, name);
      if (/\.tmp_.*\.mp4$/i.test(name)) {
        try { fs.unlinkSync(fullPath); } catch {}
        continue;
      }
      if (/\.mp4$/i.test(name) && !isValidMp4File(fullPath)) {
        console.warn(`[Videos] Phát hiện tệp MP4 rỗng/hỏng, đang dọn dẹp & kiểm tra phục hồi: ${name}`);
        try { fs.unlinkSync(fullPath); } catch {}
      }
    }
    const refreshed = fs.readdirSync(ROOT_VIDEOS_DIR);
    for (const name of refreshed) {
      if (!/\.webm$/i.test(name)) continue;
      const safeId = name.replace(/\.webm$/i, '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (!safeId) continue;
      const mp4Path = path.join(ROOT_VIDEOS_DIR, `${safeId}.mp4`);
      if (!fs.existsSync(mp4Path) || !isValidMp4File(mp4Path)) {
        const res = await ensureValidMp4ForStory(safeId);
        if (res.ok) {
          console.log(`✅ [Videos] Đã phục hồi ${safeId}.mp4 (${res.size} bytes) từ ${name}`);
        } else {
          console.warn(`⚠️ [Videos] Không thể phục hồi ${safeId}.mp4:`, res.error);
        }
      }
    }
  } catch (err) {
    console.warn('[Videos] Lỗi kiểm tra thư mục videos khi khởi động:', err?.message || err);
  }
}

app.get('/api/videos/capabilities', async (req, res) => {
  const hasFfmpeg = await checkFfmpegAvailable();
  res.json({ ok: true, hasFfmpeg, supportsMp4: hasFfmpeg });
});

app.post('/api/videos/save', requireCeoAuth, express.json({ limit: '200mb' }), async (req, res) => {
  let rawPath = '';
  try {
    const { storyId, base64, ext } = req.body || {};
    if (!storyId || !base64) {
      return res.status(400).json({ ok: false, error: 'Thiếu storyId hoặc dữ liệu video' });
    }
    const safeId = String(storyId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `video_${Date.now()}`;
    const videosDir = ROOT_VIDEOS_DIR;
    fs.mkdirSync(videosDir, { recursive: true });

    const cleanB64 = String(base64).includes(',') ? String(base64).split(',').pop() : String(base64);
    const buf = Buffer.from(cleanB64, 'base64');
    if (buf.length < 512) {
      return res.status(400).json({ ok: false, error: 'Dữ liệu video quá nhỏ hoặc bị rỗng' });
    }

    // Kiểm tra magic bytes thực tế để KHÔNG BAO GIỜ gán nhầm đuôi .mp4 cho file WebM (gây lỗi hỏng file)
    const isRealMp4 = buf.length > 12 && buf.slice(4, 8).toString('ascii') === 'ftyp';
    const isRealWebm = buf.length > 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    const rawExt = isRealMp4 ? 'mp4' : (isRealWebm ? 'webm' : (String(ext || '').toLowerCase() === 'mp4' ? 'mp4' : 'webm'));

    rawPath = path.join(videosDir, `${safeId}_raw_${Date.now()}.tmp.${rawExt}`);
    const mp4Path = path.join(videosDir, `${safeId}.mp4`);
    const webmPath = path.join(videosDir, `${safeId}.webm`);
    fs.writeFileSync(rawPath, buf);

    const hasFfmpeg = await checkFfmpegAvailable();
    if (hasFfmpeg) {
      const transRes = await transcodeToStandardMp4(rawPath, mp4Path);
      if (rawExt === 'webm') {
        try {
          if (fs.existsSync(webmPath)) fs.unlinkSync(webmPath);
          fs.renameSync(rawPath, webmPath);
        } catch {
          try { fs.unlinkSync(rawPath); } catch {}
        }
      } else {
        try { fs.unlinkSync(rawPath); } catch {}
      }
      rawPath = '';

      if (transRes.ok && isValidMp4File(mp4Path)) {
        return res.json({
          ok: true,
          storyId: safeId,
          url: `/videos/${safeId}.mp4`,
          downloadUrl: `/api/videos/download/${safeId}`,
          savedPath: mp4Path,
          previewUrl: `/videos/${safeId}.mp4`,
          format: 'mp4',
          transcoded: true,
          size: transRes.size
        });
      }

      // Không bao giờ trả về fake ok/mp4 hoặc giữ lại tệp .mp4 rỗng 0 byte
      try { if (fs.existsSync(mp4Path) && !isValidMp4File(mp4Path)) fs.unlinkSync(mp4Path); } catch {}
      return res.status(422).json({
        ok: false,
        error: transRes.error || 'Chuyển đổi MP4 thất bại, không thể tạo tệp MP4 hợp lệ.',
        format: fs.existsSync(webmPath) ? 'webm' : null,
        previewUrl: fs.existsSync(webmPath) ? `/videos/${safeId}.webm` : null
      });
    }

    // Không có ffmpeg: chỉ chấp nhận lưu .mp4 nếu dữ liệu đầu vào thực sự là MP4 hợp lệ
    if (rawExt === 'mp4' && isValidMp4File(rawPath)) {
      try { if (fs.existsSync(mp4Path)) fs.unlinkSync(mp4Path); } catch {}
      fs.renameSync(rawPath, mp4Path);
      rawPath = '';
      return res.json({
        ok: true,
        storyId: safeId,
        url: `/videos/${safeId}.mp4`,
        downloadUrl: `/api/videos/download/${safeId}`,
        savedPath: mp4Path,
        previewUrl: `/videos/${safeId}.mp4`,
        format: 'mp4',
        transcoded: false,
        size: fs.statSync(mp4Path).size
      });
    }

    if (rawExt === 'webm') {
      try { if (fs.existsSync(webmPath)) fs.unlinkSync(webmPath); } catch {}
      fs.renameSync(rawPath, webmPath);
      rawPath = '';
    } else {
      try { fs.unlinkSync(rawPath); } catch {}
      rawPath = '';
    }
    try { if (fs.existsSync(mp4Path) && !isValidMp4File(mp4Path)) fs.unlinkSync(mp4Path); } catch {}

    return res.status(503).json({
      ok: false,
      error: 'Server thiếu FFmpeg nên chưa thể chuyển đổi sang MP4 chuẩn H.264/AAC.',
      format: fs.existsSync(webmPath) ? 'webm' : null,
      previewUrl: fs.existsSync(webmPath) ? `/videos/${safeId}.webm` : null,
      needsFfmpeg: true
    });
  } catch (err) {
    if (rawPath) { try { fs.unlinkSync(rawPath); } catch {} }
    console.error('Lỗi lưu video:', err);
    res.status(500).json({ ok: false, error: 'Không thể lưu video lên server' });
  }
});

app.post('/api/videos/save-to-folder', async (req, res) => {
  try {
    const { storyId } = req.body || {};
    const safeId = String(storyId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const ensured = await ensureValidMp4ForStory(safeId);
    if (!ensured.ok) {
      return res.status(ensured.statusCode || 404).json({ ok: false, error: ensured.error });
    }
    return res.json({
      ok: true,
      storyId: safeId,
      url: `/videos/${safeId}.mp4`,
      downloadUrl: `/api/videos/download/${safeId}`,
      format: 'mp4',
      savedPath: ensured.mp4Path,
      size: ensured.size
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/videos/download/:storyId', async (req, res) => {
  try {
    const safeId = String(req.params.storyId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const ensured = await ensureValidMp4ForStory(safeId);
    if (!ensured.ok) {
      return res.status(ensured.statusCode || 404).json({ ok: false, error: ensured.error });
    }
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Disposition', `attachment; filename="${safeId}.mp4"; filename*=UTF-8''${encodeURIComponent(safeId + '.mp4')}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Story-Id', safeId);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    return res.sendFile(ensured.mp4Path);
  } catch (err) {
    console.error('Lỗi tải xuống MP4:', err);
    return res.status(500).json({ ok: false, error: 'Không thể tải tệp MP4' });
  }
});

const os = require('os');
let MsEdgeTTS = null;
let EDGE_OUTPUT_FORMAT = null;
try {
  const edgePkg = require('msedge-tts');
  MsEdgeTTS = edgePkg.MsEdgeTTS;
  EDGE_OUTPUT_FORMAT = edgePkg.OUTPUT_FORMAT;
} catch {}

const VOICE_PROFILES = {
  female: {
    key: 'female',
    label: 'Nữ trưởng thành',
    gender: 'Nữ',
    ageGroup: 'Người lớn',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitchHz: 4,
    ratePct: 2,
    af: 'equalizer=f=240:t=q:w=1.2:g=1.4,equalizer=f=3600:t=q:w=1.4:g=1.0',
    fallbackAf: 'equalizer=f=240:t=q:w=1.2:g=1.6,equalizer=f=3600:t=q:w=1.4:g=1.4'
  },
  adult_female: {
    key: 'adult_female',
    label: 'Nữ trưởng thành (Điềm tĩnh)',
    gender: 'Nữ',
    ageGroup: 'Người lớn',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitchHz: -6,
    ratePct: -4,
    af: 'equalizer=f=220:t=q:w=1.2:g=2.0,equalizer=f=4200:t=q:w=1.4:g=-0.8',
    fallbackAf: 'asetrate=24000*0.97,aresample=24000,atempo=1.01,equalizer=f=220:t=q:w=1.2:g=2.0'
  },
  narrator_female: {
    key: 'narrator_female',
    label: 'Người dẫn chuyện Nữ',
    gender: 'Nữ',
    ageGroup: 'Người lớn',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitchHz: -8,
    ratePct: -6,
    af: 'equalizer=f=200:t=q:w=1.2:g=2.2,equalizer=f=3400:t=q:w=1.4:g=-0.8',
    fallbackAf: 'asetrate=24000*0.95,aresample=24000,atempo=1.0,equalizer=f=200:t=q:w=1.2:g=2.4,equalizer=f=3400:t=q:w=1.4:g=-1.2'
  },
  male: {
    key: 'male',
    label: 'Nam trưởng thành',
    gender: 'Nam',
    ageGroup: 'Người lớn',
    edgeVoice: 'vi-VN-NamMinhNeural',
    pitchHz: -4,
    ratePct: 0,
    af: 'equalizer=f=175:t=q:w=1.2:g=2.2,equalizer=f=3200:t=q:w=1.4:g=-0.8',
    fallbackAf: 'asetrate=24000*0.80,aresample=24000,atempo=1.22,equalizer=f=175:t=q:w=1.2:g=4.5,equalizer=f=3200:t=q:w=1.4:g=-2.6'
  },
  adult_male: {
    key: 'adult_male',
    label: 'Nam trưởng thành (Trầm)',
    gender: 'Nam',
    ageGroup: 'Người lớn',
    edgeVoice: 'vi-VN-NamMinhNeural',
    pitchHz: -10,
    ratePct: -2,
    af: 'equalizer=f=160:t=q:w=1.2:g=2.8,equalizer=f=3100:t=q:w=1.4:g=-1.2',
    fallbackAf: 'asetrate=24000*0.79,aresample=24000,atempo=1.24,equalizer=f=170:t=q:w=1.2:g=4.8,equalizer=f=3200:t=q:w=1.4:g=-2.8'
  },
  narrator: {
    key: 'narrator',
    label: 'Người dẫn chuyện Nam',
    gender: 'Nam',
    ageGroup: 'Người lớn',
    edgeVoice: 'vi-VN-NamMinhNeural',
    pitchHz: -6,
    ratePct: -6,
    af: 'equalizer=f=180:t=q:w=1.2:g=2.6,equalizer=f=3000:t=q:w=1.4:g=-1.0',
    fallbackAf: 'asetrate=24000*0.82,aresample=24000,atempo=1.18,equalizer=f=180:t=q:w=1.2:g=4.0,equalizer=f=3000:t=q:w=1.4:g=-2.0'
  },
  child: {
    key: 'child',
    label: 'Trẻ em',
    gender: 'Trẻ em',
    ageGroup: 'Trẻ em',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitchHz: 32,
    ratePct: 10,
    af: 'asetrate=24000*1.08,aresample=24000,atempo=0.94,equalizer=f=320:t=q:w=1.2:g=-2.0,equalizer=f=2800:t=q:w=1.2:g=2.0',
    fallbackAf: 'asetrate=24000*1.27,aresample=24000,atempo=0.84,equalizer=f=320:t=q:w=1.2:g=-3.0,equalizer=f=2800:t=q:w=1.2:g=3.6'
  },
  young_female: {
    key: 'young_female',
    label: 'Nữ trẻ trung',
    gender: 'Nữ',
    ageGroup: 'Thanh niên',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitchHz: 18,
    ratePct: 6,
    af: 'equalizer=f=2600:t=q:w=1.2:g=1.6,equalizer=f=220:t=q:w=1.2:g=-0.8',
    fallbackAf: 'asetrate=24000*1.11,aresample=24000,atempo=0.93,equalizer=f=2600:t=q:w=1.2:g=2.4'
  },
  young_male: {
    key: 'young_male',
    label: 'Nam thanh niên',
    gender: 'Nam',
    ageGroup: 'Thanh niên',
    edgeVoice: 'vi-VN-NamMinhNeural',
    pitchHz: 12,
    ratePct: 6,
    af: 'equalizer=f=210:t=q:w=1.2:g=1.2,equalizer=f=2800:t=q:w=1.2:g=1.2',
    fallbackAf: 'asetrate=24000*0.91,aresample=24000,atempo=1.10,equalizer=f=210:t=q:w=1.2:g=2.6'
  },
  elder_male: {
    key: 'elder_male',
    label: 'Người già Nam',
    gender: 'Nam',
    ageGroup: 'Người già',
    edgeVoice: 'vi-VN-NamMinhNeural',
    pitchHz: -24,
    ratePct: -14,
    af: 'asetrate=24000*0.92,aresample=24000,atempo=1.05,lowpass=f=3400,equalizer=f=135:t=q:w=1.1:g=3.2',
    fallbackAf: 'asetrate=24000*0.72,aresample=24000,atempo=1.18,lowpass=f=3100,equalizer=f=135:t=q:w=1.1:g=5.5'
  },
  elder_female: {
    key: 'elder_female',
    label: 'Người già Nữ',
    gender: 'Nữ',
    ageGroup: 'Người già',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitchHz: -18,
    ratePct: -12,
    af: 'asetrate=24000*0.94,aresample=24000,atempo=1.02,lowpass=f=3600,equalizer=f=185:t=q:w=1.2:g=2.6',
    fallbackAf: 'asetrate=24000*0.88,aresample=24000,atempo=0.95,lowpass=f=3300,equalizer=f=185:t=q:w=1.2:g=3.4'
  }
};

function resolveVoiceProfile(voiceKey = 'female') {
  const k = String(voiceKey || 'female').toLowerCase().trim();
  if (VOICE_PROFILES[k]) return VOICE_PROFILES[k];
  if (k === 'child_female' || k === 'child_male') return VOICE_PROFILES.child;
  return VOICE_PROFILES.female;
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getEmotionProsody(emotion) {
  const e = String(emotion || '').toLowerCase().trim();
  if (e === 'happy' || e === 'smile') return { rateDelta: 5, pitchDelta: 6, tempo: 1.04 };
  if (e === 'intense' || e === 'shock' || e === 'run') return { rateDelta: 9, pitchDelta: 5, tempo: 1.07 };
  if (e === 'sad' || e === 'cry') return { rateDelta: -9, pitchDelta: -5, tempo: 0.94 };
  if (e === 'bittersweet' || e === 'tender') return { rateDelta: -6, pitchDelta: -2, tempo: 0.96 };
  if (e === 'wonder') return { rateDelta: -3, pitchDelta: 4, tempo: 0.98 };
  return { rateDelta: 0, pitchDelta: 0, tempo: 1.0 };
}

function formatSigned(val, unit) {
  const n = Math.round(Number(val) || 0);
  return `${n >= 0 ? '+' : ''}${n}${unit}`;
}

async function synthesizeWithEdgeTtsOnce(text, voiceName, pitchHz, ratePct, timeoutMs = 14000) {
  if (!MsEdgeTTS || !EDGE_OUTPUT_FORMAT) return null;
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 7000, synthesisTimeoutMs: 11000 });
  let timer = null;
  try {
    const work = (async () => {
      await tts.setMetadata(voiceName, EDGE_OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(escapeXml(text), {
        pitch: formatSigned(pitchHz, 'Hz'),
        rate: formatSigned(ratePct, '%'),
      });
      const chunks = [];
      for await (const chunk of audioStream) {
        if (chunk && chunk.length) chunks.push(chunk);
      }
      const buf = Buffer.concat(chunks);
      return buf.length > 512 ? buf : null;
    })();
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('TTS synthesis timeout')), timeoutMs);
    });
    return await Promise.race([work, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
    try { tts.close(); } catch {}
  }
}

async function synthesizeWithEdgeTts(text, profile, emotion) {
  if (!MsEdgeTTS || !EDGE_OUTPUT_FORMAT) return null;
  const emo = getEmotionProsody(emotion);
  const pitchHz = (profile.pitchHz || 0) + emo.pitchDelta;
  const ratePct = (profile.ratePct || 0) + emo.rateDelta;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const buf = await synthesizeWithEdgeTtsOnce(text, profile.edgeVoice, pitchHz, ratePct);
      if (buf && buf.length > 512) return buf;
    } catch {}
  }
  return null;
}

function splitTtsChunks(text, maxLen = 175) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 900);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const chunks = [];
  let remaining = clean;
  while (remaining.length > maxLen) {
    let splitIdx = -1;
    const windowStr = remaining.slice(0, maxLen + 1);
    for (const sep of ['. ', '! ', '? ', '; ', ', ', ' ']) {
      const idx = windowStr.lastIndexOf(sep);
      if (idx >= Math.floor(maxLen * 0.45)) {
        splitIdx = idx + (sep === ' ' ? 0 : 1);
        break;
      }
    }
    if (splitIdx <= 0) splitIdx = maxLen;
    chunks.push(remaining.slice(0, splitIdx).trim());
    remaining = remaining.slice(splitIdx).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks.filter(Boolean);
}

async function fetchRawTtsChunk(chunkText, lang = 'vi') {
  const urls = [
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunkText)}`,
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunkText)}`,
  ];
  for (const u of urls) {
    try {
      const buf = await fetchHttpsBuffer(u);
      const head = buf.slice(0, 32).toString('utf-8').toLowerCase();
      if (buf && buf.length > 400 && !head.includes('<html') && !head.includes('<!doctype')) {
        return buf;
      }
    } catch {}
  }
  return null;
}

function renderTtsChunksWithFfmpeg(mp3Buffers, afFilter) {
  return new Promise((resolve) => {
    const tmpId = `tts_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const tmpFiles = [];
    const listPath = path.join(os.tmpdir(), `${tmpId}_list.txt`);
    const outPath = path.join(os.tmpdir(), `${tmpId}_out.mp3`);
    const cleanup = () => {
      for (const p of tmpFiles) { try { fs.unlinkSync(p); } catch {} }
      try { fs.unlinkSync(listPath); } catch {}
      try { fs.unlinkSync(outPath); } catch {}
    };
    try {
      let args = [];
      if (mp3Buffers.length === 1) {
        const inPath = path.join(os.tmpdir(), `${tmpId}_0.mp3`);
        fs.writeFileSync(inPath, mp3Buffers[0]);
        tmpFiles.push(inPath);
        args = ['-y', '-i', inPath];
      } else {
        const lines = [];
        mp3Buffers.forEach((b, idx) => {
          const p = path.join(os.tmpdir(), `${tmpId}_${idx}.mp3`);
          fs.writeFileSync(p, b);
          tmpFiles.push(p);
          lines.push(`file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`);
        });
        fs.writeFileSync(listPath, lines.join('\n'), 'utf8');
        args = ['-y', '-f', 'concat', '-safe', '0', '-i', listPath];
      }
      if (afFilter) {
        args.push('-af', afFilter);
      }
      args.push('-c:a', 'libmp3lame', '-b:a', '128k', outPath);

      execFile(getFfmpegBin(), args, { timeout: 22000 }, (err) => {
        let result = Buffer.concat(mp3Buffers);
        if (!err && fs.existsSync(outPath) && fs.statSync(outPath).size > 400) {
          result = fs.readFileSync(outPath);
        }
        cleanup();
        resolve(result);
      });
    } catch {
      cleanup();
      resolve(Buffer.concat(mp3Buffers));
    }
  });
}

const ttsCache = new Map();
function setTtsCache(key, buf) {
  if (ttsCache.has(key)) ttsCache.delete(key);
  ttsCache.set(key, buf);
  if (ttsCache.size > 150) {
    const oldestKey = ttsCache.keys().next().value;
    ttsCache.delete(oldestKey);
  }
}

app.get('/api/tts/profiles', (req, res) => {
  const introAssetPath = path.join(__dirname, 'public', 'audio', 'intro_studio.mp3');
  res.json({
    ok: true,
    hasIntroAudio: fs.existsSync(introAssetPath),
    introAudioUrl: '/audio/intro_studio.mp3',
    profiles: Object.values(VOICE_PROFILES).map(({ key, label, gender, ageGroup }) => ({ key, label, gender, ageGroup })),
  });
});

app.get('/api/tts', async (req, res) => {
  try {
    const rawText = String(req.query.text || '')
      .replace(/[—–]/g, ', ')
      .replace(/\.\.\./g, ', ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 900);
    const lang = String(req.query.lang || 'vi').replace(/[^a-zA-Z-]/g, '') || 'vi';
    const emotion = String(req.query.emotion || 'neutral').trim().toLowerCase();
    const baseProfile = resolveVoiceProfile(req.query.voice);
    if (!rawText) {
      return res.status(400).json({ ok: false, error: 'Thiếu nội dung text' });
    }

    const cacheKey = `${lang}:${baseProfile.key}:${emotion}:${rawText}`;
    if (ttsCache.has(cacheKey)) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(ttsCache.get(cacheKey));
    }

    let finalBuf = null;
    if (lang.toLowerCase().startsWith('vi')) {
      const neuralBuf = await synthesizeWithEdgeTts(rawText, baseProfile, emotion);
      if (neuralBuf) {
        if (baseProfile.af && (await checkFfmpegAvailable())) {
          finalBuf = await renderTtsChunksWithFfmpeg([neuralBuf], baseProfile.af);
        } else {
          finalBuf = neuralBuf;
        }
      }
    }

    if (!finalBuf) {
      const chunks = splitTtsChunks(rawText, 175);
      const rawBuffers = [];
      for (const chunk of chunks) {
        const buf = await fetchRawTtsChunk(chunk, lang);
        if (buf) rawBuffers.push(buf);
      }
      if (rawBuffers.length === 0) {
        return res.status(502).json({ ok: false, error: 'Không tạo được âm thanh TTS' });
      }
      const emo = getEmotionProsody(emotion);
      const af = emo.tempo === 1.0 ? baseProfile.fallbackAf : `${baseProfile.fallbackAf},atempo=${emo.tempo}`;
      if (await checkFfmpegAvailable()) {
        finalBuf = await renderTtsChunksWithFfmpeg(rawBuffers, af);
      } else {
        finalBuf = Buffer.concat(rawBuffers);
      }
    }

    setTtsCache(cacheKey, finalBuf);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(finalBuf);
  } catch (err) {
    console.error('Lỗi TTS:', err.message);
    res.status(502).json({ ok: false, error: 'Không tạo được âm thanh TTS' });
  }
});


// 7. Lưu snapshot trạng thái công ty phục vụ báo cáo Zalo tự động 17:30 thực tế
app.post('/api/reports/live-snapshot', requireCeoAuth, (req, res) => {
  const body = req.body || {};
  if (Array.isArray(body.stories)) setStateValue('stories', body.stories.slice(0, 200));
  if (Array.isArray(body.employees)) setStateValue('employees', body.employees.slice(0, 200));
  if (Array.isArray(body.reportsLog)) setStateValue('reportsLog', body.reportsLog.slice(0, 200));
  if (Array.isArray(body.penaltiesLog)) setStateValue('penaltiesLog', body.penaltiesLog.slice(0, 200));
  if (body.financeStats && typeof body.financeStats === 'object' && !Array.isArray(body.financeStats)) {
    setStateValue('financeStats', body.financeStats);
  }
  res.json({ ok: true });
});


function postHttpsJson(url, payload, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const bodyStr = JSON.stringify(payload);
    const u = new URL(url);
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr),
          ...extraHeaders,
        },
        timeout: 12000,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8');
          try {
            resolve({ status: res.statusCode, data: JSON.parse(text) });
          } catch {
            resolve({ status: res.statusCode, data: { raw: text } });
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Zalo API timeout')));
    req.write(bodyStr);
    req.end();
  });
}

const ALLOWED_ZALO_HOSTS = new Set(['bot-api.zaloplatforms.com']);
const ALLOWED_ZALO_METHODS = new Set(['sendMessage', 'getUpdates', 'deleteWebhook']);

// 8. API Zalo Bot Manager (bot-api.zaloplatforms.com - miễn phí, không cần GPKD)
function postZaloBotApi(botToken, method, payload = {}, host = 'bot-api.zaloplatforms.com', socketTimeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const cleanToken = String(botToken || '').replace(/\s+/g, '');
    if (!/^[a-zA-Z0-9:_-]{10,128}$/.test(cleanToken)) {
      return reject(new Error('Bot Token không hợp lệ'));
    }
    if (!ALLOWED_ZALO_HOSTS.has(host)) {
      return reject(new Error('Zalo API host không hợp lệ'));
    }
    if (!ALLOWED_ZALO_METHODS.has(method)) {
      return reject(new Error('Zalo API method không hợp lệ'));
    }
    const bodyStr = JSON.stringify(payload);
    const req = https.request(
      {
        hostname: host,
        path: `/bot${cleanToken}/${method}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr),
        },
        timeout: socketTimeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8');
          try {
            resolve({ status: res.statusCode, data: JSON.parse(text) });
          } catch {
            resolve({ status: res.statusCode, data: { raw: text } });
          }
        });
      }
    );
    const deadline = setTimeout(() => req.destroy(new Error('Zalo Bot API quá thời gian chờ')), socketTimeoutMs);
    req.on('close', () => clearTimeout(deadline));
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Zalo Bot API timeout')));
    req.write(bodyStr);
    req.end();
  });
}

function formatZaloReportText(body) {
  const stories = body.stories || getStateValue('stories') || [];
  const employees = body.employees || getStateValue('employees') || [];
  const reportsLog = body.reportsLog || getStateValue('reportsLog') || [];
  const penaltiesLog = body.penaltiesLog || getStateValue('penaltiesLog') || [];
  const financeStats = body.financeStats || getStateValue('financeStats') || {};

  const published = stories.filter(s => String(s.status).toLowerCase() === 'published');
  const waitingCeo = stories.filter(s => String(s.status).toLowerCase() === 'in_progress' && Number(s.stage) === 5);
  const inProd = stories.filter(s => String(s.status).toLowerCase() === 'in_progress' && Number(s.stage) < 5);
  const revNum = Number(financeStats.totalRevenue ?? financeStats.revenue ?? 0);
  const royaltyNum = Number(financeStats.totalRoyalties ?? 0);
  const viewsNum = Number(financeStats.totalViews ?? 0);
  const profitNum = Number(financeStats.netProfit ?? Math.max(0, revNum - royaltyNum));
  const topStaff = [...employees]
    .sort((a, b) => (b.kpiScore ?? b.kpi ?? 0) - (a.kpiScore ?? a.kpi ?? 0))
    .slice(0, 5);

  const dateStr = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const logLines = reportsLog.slice(0, 5).map((r) => {
    if (typeof r === 'string') return `- ${r.replace(/<[^>]+>/g, '')}`;
    if (r && typeof r === 'object') {
      return `- [${r.time || ''}] ${r.from || 'Agent'}: ${String(r.text || '').replace(/<[^>]+>/g, '')}`;
    }
    return '';
  }).filter(Boolean).join('\n');

  const text = [
    `📊 BÁO CÁO CUỐI NGÀY – TRUYỆN NGẮN AI STUDIO`,
    `🕒 ${dateStr} | Kính gửi TGĐ Trần Đức Anh`,
    ``,
    `📖 Sản xuất: ${published.length} đã đăng | ${inProd.length} đang làm | ${waitingCeo.length} chờ TGĐ duyệt`,
    `💰 Doanh thu: ${revNum.toLocaleString('vi-VN')} đ (${viewsNum.toLocaleString('vi-VN')} lượt xem)`,
    `💎 Lợi nhuận ròng: ${profitNum.toLocaleString('vi-VN')} đ | Vi phạm: ${penaltiesLog.length}`,
    ``,
    `🏆 Top 5 KPI:`,
    ...topStaff.map((e, i) => `${i + 1}. ${e.name} (${e.kpiScore ?? e.kpi ?? 0}đ)`),
    ``,
    `📨 Báo cáo mới nhất:`,
    logLines || '- Chưa có báo cáo mới.',
  ].join('\n').slice(0, 1950);

  return { text, dateStr };
}

let zaloChatPollState = { active: false, chatId: '', senderName: '', error: '' };

async function startBackgroundChatIdPoll(token) {
  if (zaloChatPollState.active) return;
  zaloChatPollState = { active: true, chatId: '', senderName: '', error: '' };
  try {

    const deadline = Date.now() + 60000;
    while (Date.now() < deadline && zaloChatPollState.active) {
      for (const host of ['bot-api.zaloplatforms.com']) {
        try {
          const remaining = deadline - Date.now();
          if (remaining <= 0) break;
          const seconds = Math.min(8, Math.max(1, Math.floor(remaining / 1000) - 1));
          const { data } = await postZaloBotApi(token, 'getUpdates', { timeout: String(seconds) }, host, Math.min(remaining, 14000));
          if (data && data.ok && data.result) {
            const list = Array.isArray(data.result) ? data.result : [data.result];
            for (let i = list.length - 1; i >= 0; i--) {
              const item = list[i];
              const msg = item?.message || item?.body?.message || item;
              const cid = msg?.chat?.id || item?.chat?.id || msg?.from?.id;
              if (cid) {
                const foundId = String(cid);
                const sName = msg?.from?.display_name || msg?.from?.name || msg?.chat?.title || '';
                const cfg = getStateValue('zaloBotConfig') || {};
                if (configuredBotToken(cfg) !== token) {
                  zaloChatPollState = { active: false, chatId: '', senderName: '', error: 'Cấu hình Bot đã thay đổi.' };
                  return;
                }
                setStateValue('zaloBotConfig', { ...cfg, provider: 'zalo', botToken: token, chatId: foundId });
                saveDB();
                zaloChatPollState = { active: false, chatId: foundId, senderName: sName, error: '' };
                return;
              }
            }
          } else if (data && !data.ok && data.error_code === 401) {
            zaloChatPollState = { active: false, chatId: '', senderName: '', error: 'Bot Token không hợp lệ (401).' };
            return;
          }
        } catch {}
      }
      await new Promise(r => setTimeout(r, 400));
    }
    if (zaloChatPollState.active) {
      zaloChatPollState = {
        active: false,
        chatId: '',
        senderName: '',
        error: 'Hết 60s chưa nhận được tin nhắn mới gửi tới Bot.',
      };
    }
  } catch (err) {
    zaloChatPollState = { active: false, chatId: '', senderName: '', error: err?.message || 'Lỗi polling Zalo Bot' };
  }
}

app.get('/api/reports/zalo-config', requireCeoAuth, (req, res) => {
  const cfg = getStateValue('zaloBotConfig') || {};
  res.json({
    ok: true,
    chatId: (cfg.provider === 'zalo' ? cfg.chatId : '') || process.env.ZALO_BOT_CHAT_ID || '',
    autoSend: cfg.provider === 'zalo' && Boolean(cfg.autoSend),
    hasToken: Boolean(configuredBotToken(cfg)),
    polling: zaloChatPollState.active,
    foundChatId: zaloChatPollState.chatId || '',
    senderName: zaloChatPollState.senderName || '',
    pollError: zaloChatPollState.error || '',
  });
});

const TOKEN_PIN_HASH = '45614290270f9909ee6ffe6f52ae5f8360be81fec6d3868d8022e2d200be3de4';
function validZaloToken(value) {
  return /^[a-zA-Z0-9:_-]{10,128}$/.test(String(value || '').trim());
}
function configuredBotToken(cfg = {}) {
  if (cfg.provider === 'zalo' && validZaloToken(cfg.botToken)) return cfg.botToken;
  return validZaloToken(process.env.ZALO_BOT_TOKEN) ? process.env.ZALO_BOT_TOKEN.trim() : '';
}
function verifyTokenPin(pin) {
  const digest = crypto.createHash('sha256').update(String(pin || '')).digest();
  return crypto.timingSafeEqual(digest, Buffer.from(TOKEN_PIN_HASH, 'hex'));
}
app.post('/api/reports/zalo-config', requireCeoAuth, (req, res) => {
  const { botToken, chatId, autoSend, tokenPin } = req.body || {};
  const stored = getStateValue('zaloBotConfig') || {};
  const prev = stored.provider === 'zalo' ? stored : {};
  if (botToken && (!verifyTokenPin(tokenPin) || !validZaloToken(botToken))) {
    return res.status(403).json({ ok: false, error: 'Token hoặc mã xác thực không hợp lệ.' });
  }
  const next = {
    botToken: botToken ? String(botToken).trim() : (prev.botToken || ''),
    chatId: String(chatId ?? prev.chatId ?? '').trim(),
    provider: 'zalo',
    autoSend: typeof autoSend === 'boolean' ? autoSend : Boolean(prev.autoSend),
  };
  setStateValue('zaloBotConfig', next);
  saveDB();
  res.json({ ok: true, hasToken: Boolean(next.botToken) });
});

app.post('/api/reports/zalo-get-chat-id', requireCeoAuth, async (req, res) => {
  const cfg = getStateValue('zaloBotConfig') || {};
  const token = String(configuredBotToken(cfg)).trim();
  if (!token) {
    return res.status(400).json({ ok: false, error: 'Vui lòng nhập Bot Token trước.' });
  }
  const next = { ...(cfg.provider === 'zalo' ? cfg : {}), provider: 'zalo', botToken: token };
  setStateValue('zaloBotConfig', next);
  saveDB();

  startBackgroundChatIdPoll(token);
  res.json({ ok: true, polling: true });
});

app.post('/api/reports/send-zalo', requireCeoAuth, async (req, res) => {
  try {
    const cfg = getStateValue('zaloBotConfig') || {};
    const body = req.body || {};
    const token = String(configuredBotToken(cfg)).trim();
    const chatId = String(body.chatId || (cfg.provider === 'zalo' ? cfg.chatId : '') || process.env.ZALO_BOT_CHAT_ID || '').trim();

    if (!token || !chatId) {
      return res.status(400).json({
        ok: false,
        error: 'Thiếu Bot Token hoặc Chat ID. Hãy nhập Bot Token và bấm "Tự lấy Chat ID".',
      });
    }

    const { text, dateStr } = formatZaloReportText(body);
    const { status, data } = await postZaloBotApi(token, 'sendMessage', {
      chat_id: chatId,
      text,
    });

    if (status >= 200 && status < 300 && data && data.ok) {
      return res.json({ ok: true, sentTo: chatId, sentAt: dateStr });
    }
    return res.status(400).json({
      ok: false,
      error: data?.description || data?.message || `Zalo Bot API trả về lỗi (HTTP ${status})`,
    });
  } catch (err) {
    console.error('Lỗi gửi Zalo Bot:', err);
    res.status(500).json({ ok: false, error: err?.message || 'Không gửi được tin nhắn qua Zalo Bot.' });
  }
});

// Gửi từ máy chủ, kể cả khi bảng CEO đã đóng.
let zaloAutoInFlight = false;
let zaloAutoRetryAfter = 0;
async function checkZaloAutoReport() {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).map(p => [p.type, p.value]));
    const todayKey = `${parts.year}-${parts.month}-${parts.day}`;
    if (parts.hour === '17' && Number(parts.minute) >= 30 && !zaloAutoInFlight &&
        Date.now() >= zaloAutoRetryAfter && getStateValue('zaloAutoLastDate') !== todayKey) {
      const cfg = getStateValue('zaloBotConfig') || {};
      const token = String(configuredBotToken(cfg)).trim();
      const chatId = String((cfg.provider === 'zalo' ? cfg.chatId : '') || process.env.ZALO_BOT_CHAT_ID || '').trim();
      if (cfg.provider === 'zalo' && cfg.autoSend && token && chatId) {
        zaloAutoInFlight = true;
        try {
          const { text } = formatZaloReportText({});
          const { status, data } = await postZaloBotApi(token, 'sendMessage', { chat_id: chatId, text });
          if (status < 200 || status >= 300 || !data?.ok) throw new Error('Zalo từ chối gửi báo cáo.');
          setStateValue('zaloAutoLastDate', todayKey);
          saveDB();
          console.log('[Zalo] Đã gửi báo cáo tự động.');
        } finally {
          zaloAutoInFlight = false;
          zaloAutoRetryAfter = Date.now() + 60000;
        }
      }
    }
  } catch (err) {
    console.error('[Zalo 17:30] Lỗi gửi tự động:', err?.message || err);
  }
}
setInterval(checkZaloAutoReport, 15000).unref();

// ========================================================================
// AGENT API — Điều khiển & theo dõi Agent tự động
// ========================================================================
app.get('/api/agent/status', (req, res) => {
  try {
    const state = db.getState('agent-state') || { running: false, history: [], lastStoryId: null };
    const videosDir = ROOT_VIDEOS_DIR;
    const availableVideos = fs.existsSync(videosDir)
      ? fs.readdirSync(videosDir)
          .filter(f => f.endsWith('.mp4'))
          .map(f => {
            const full = path.join(videosDir, f);
            return {
              name: f,
              id: f.replace(/\.mp4$/i, ''),
              url: `/videos/${f}`,
              downloadUrl: `/api/agent/download/${f}`,
              size: fs.statSync(full).size,
              createdAt: fs.statSync(full).birthtimeMs,
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt)
      : [];
    return res.json({ ok: true, ...state, videos: availableVideos });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

let activeVideoRebuild = null;
app.post('/api/agent/rebuild-video', requireCeoAuth, (req, res) => {
  const id = String(req.body?.storyId || '');
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ ok: false, error: 'Mã truyện không hợp lệ' });
  const story = db.getStory(id);
  if (!story?.editedVideoReady || !Array.isArray(story.scenes) || !story.scenes.length)
    return res.status(400).json({ ok: false, error: 'Truyện chưa có video và cảnh hợp lệ' });
  if (activeVideoRebuild) return res.status(409).json({ ok: false, error: 'Một video khác đang được dựng lại' });
  activeVideoRebuild = id;
  db.updateStory(id, { renderRebuildStatus: 'running' });
  execFile(process.execPath, [path.join(__dirname, 'tools', 'video', 'rebuild-video.js'), id],
    { cwd: __dirname, windowsHide: true, timeout: 6 * 60 * 60 * 1000, maxBuffer: 1024 * 1024 },
    (error) => {
      activeVideoRebuild = null;
      if (error) {
        console.error('Dựng lại video thất bại', id, error.message);
        db.updateStory(id, { renderRebuildStatus: 'failed' });
      }
    });
  return res.status(202).json({ ok: true });
});

app.post('/api/agent/process-story', requireCeoAuth, express.json({ limit: '50kb' }), async (req, res) => {
  try {
    const { storyId } = req.body || {};
    if (!storyId) return res.status(400).json({ ok: false, error: 'Thiếu storyId' });

    const story = db.getStory(String(storyId));
    if (!story) return res.status(404).json({ ok: false, error: 'Không tìm thấy truyện' });

    const { processStory } = require('./agent-pipeline');
    const result = await processStory(story);
    return res.json({ ok: result.ok, data: result });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/agent/download/:fileName', (req, res) => {
  try {
    const name = path.basename(String(req.params.fileName || ''));
    if (!/\.mp4$/i.test(name)) return res.status(400).json({ ok: false, error: 'Sai định dạng' });
    const filePath = path.join(ROOT_VIDEOS_DIR, name);
    if (!fs.existsSync(filePath)) return res.status(404).json({ ok: false, error: 'Không tìm thấy video' });
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.setHeader('Accept-Ranges', 'bytes');
    return res.sendFile(filePath);
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

// Trang dashboard Agent
app.get('/agent-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'agent-dashboard.html'));
});
// ========================================================================

async function start() {
  await db.initDb();
  if (!getStateValue('zaloBotConfig') && fs.existsSync(ZALO_CFG_FILE)) {
    try {
      const legacy = JSON.parse(fs.readFileSync(ZALO_CFG_FILE, 'utf8'));
      setStateValue('zaloBotConfig', { ...legacy, autoSend: false });
    } catch {}
  }
  fs.mkdirSync(ROOT_DOCS_DIR, { recursive: true });
  const initialDb = readDatabaseFile();
  if (initialDb.stories.length > 0) {
    setStateValue('stories', initialDb.stories);
  }
  const server = app.listen(PORT, process.env.HOST || '127.0.0.1', () => {
    console.log(`Server dang chay tai: http://localhost:${PORT}`);
    checkFfmpegAvailable().then((ok) => {
      console.log(ok ? 'FFmpeg: OK' : 'FFmpeg: unavailable');
      if (ok) repairVideosDirectoryOnStartup();
    });
  });
  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`[LOI] Cong ${PORT} dang duoc su dung boi mot cua so Server khac.`);
      console.error('Hay dong cua so CMD/Node cu dang chay cong 3000 roi mo lai TruyenNganStudio.bat.');
    } else {
      console.error('[LOI] Khong the khoi dong server:', err?.message || err);
    }
    process.exitCode = 1;
  });
}

start().catch((err) => {
  console.error('[LOI] Khong the khoi dong website:', err?.stack || err?.message || err);
  process.exitCode = 1;
});
