// ========================================================================
// TRUYỆN NGẮN AI STUDIO — AGENT PIPELINE (Tự động chạy nền, độc lập)
// Luồng: soạn kịch bản → TTS ttsforfree → render cảnh minh họa → lưu phụ đề riêng
//        → mix nhạc nền → ghép MP4 → lưu SQLite → lặp vô hạn
// ========================================================================
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const crypto = require('crypto');
const db = require('./db');

const ROOT = __dirname;
const VIDEOS_DIR = path.join(ROOT, 'videos');
const ASSETS_DIR = path.join(ROOT, 'assets');
const TEMP_DIR = path.join(ROOT, 'temp');

const FFMPEG = (() => {
  try { return require('ffmpeg-static') || 'ffmpeg'; } catch { return 'ffmpeg'; }
})();

const WIDTH = Number(process.env.DEFAULT_WIDTH) || 1920;
const HEIGHT = Number(process.env.DEFAULT_HEIGHT) || 1080;
const FPS = Number(process.env.DEFAULT_FPS) || 24;
const TARGET_SEC = Math.max(180, Number(process.env.TARGET_DURATION_SEC) || 180);
const BGM_VOLUME = Number(process.env.BGM_VOLUME) || 0.12;
const POLL_MS = Math.max(5, Number(process.env.AGENT_POLL_INTERVAL_SEC) || 30) * 1000;

fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

function log(msg)  { console.log(`[${new Date().toISOString()}] [Agent] ${msg}`); }
function err(msg)  { console.error(`[${new Date().toISOString()}] [Agent][ERROR] ${msg}`); }
function warn(msg) { console.warn(`[${new Date().toISOString()}] [Agent][WARN] ${msg}`); }

function readDB() {
  try {
    const stories = db.getStories();
    return { stories, storyCounter: Number(db.getMeta('storyCounter', stories.length)) || 0 };
  } catch {
    return { stories: [], storyCounter: 0 };
  }
}

function writeDB(payload) {
  try {
    if (Array.isArray(payload.stories)) db.saveStories(payload.stories);
    if (payload.storyCounter !== undefined) db.setMeta('storyCounter', payload.storyCounter);
  } catch (e) {
    console.error('[Agent] Lỗi ghi SQLite:', e.message);
  }
}

function markStoryReady(storyId, outputPath, durationSec) {
  try {
    db.markStoryRendered(storyId, outputPath, durationSec);
    db.updateStory(storyId, { renderVersion: 2 });
  } catch (e) {
    console.error('[Agent] Lỗi cập nhật story đã render:', e.message);
  }
}

// ---------- FFmpeg ----------
function ffmpeg(args, timeoutMs = 300000) {
  return execFileSync(FFMPEG, args, { timeout: timeoutMs, stdio: ['pipe', 'pipe', 'pipe'] });
}

function checkFfmpeg() {
  try { ffmpeg(['-version'], 10000); return true; } catch { return false; }
}

// ---------- Nhân vật 3D cách điệu, chiếu thành ảnh trong suốt ----------
const ART_DIR = path.join(ASSETS_DIR, 'illustrated');
function ensureCharacterAssets() {
  if (fs.existsSync(path.join(ART_DIR, 'complete-3d-v4.txt')) &&
      fs.existsSync(path.join(ART_DIR, 'complete-v2.txt')) &&
      fs.existsSync(path.join(ART_DIR, 'lake-night.png')) && fs.existsSync(path.join(ART_DIR, 'hall-night.png'))) return;
  const python = process.env.STUDIO_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const tools = path.join(ROOT, 'tools', 'illustration');
  for (const script of ['illustrate.py', 'illustrate_scenes.py', 'render_character_3d.py']) {
    execFileSync(python, [path.join(tools, script), ART_DIR],
      { timeout: 300000, stdio: 'pipe', windowsHide: true });
  }
}
function pickCharacterAsset(tag, mood = '') {
  ensureCharacterAssets();
  const t = String(tag || '').toUpperCase();
  const name = /ÔNG|BÀ|LÃO/.test(t) ? 'old' : /TRẺ_EM|BÉ/.test(t) ? 'child'
    : /NỮ|CHỊ|CÔ/.test(t) ? 'female' : /TRẺ/.test(t) ? 'young' : 'male';
  const expression = /tense|fear|climactic|mysterious|lo|sợ/i.test(String(mood)) ? 'tense'
    : /warm|wonder|happy|vui|bittersweet/i.test(String(mood)) ? 'warm' : 'neutral';
  return path.join(ART_DIR, name + '-' + expression + '.png');
}

// ---------- TTS: ttsforfree ưu tiên → edge-tts fallback → im lặng ----------
async function ttsSynthesize(text, outPath) {
  const rawKey = String(process.env.TTSFORFREE_API_KEY || '').trim();
  const API_KEY = (!rawKey || /^YOUR_|PLACEHOLDER/i.test(rawKey)) ? '' : rawKey;
  const BASE = (process.env.TTSFORFREE_BASE_URL || 'https://api.ttsforfree.com/api').replace(/\/+$/, '');

  const tagMatch = text.match(/\[(.*?)\]/);
  const tag = tagMatch ? tagMatch[1] : '';
  const clean = text.replace(/\[.*?\]/g, '').trim() || 'Không có nội dung.';
  const upperTag = tag.toUpperCase();

  let voiceId = 'v1:VI_FEMALE_NARRATOR';
  if (upperTag.includes('NAM_LỚN') || upperTag.includes('NAM')) voiceId = 'v1:VI_MALE_NARRATOR';
  if (upperTag.includes('NỮ') || upperTag.includes('PHỤ NỮ')) voiceId = 'v1:VI_FEMALE_NARRATOR';
  if (upperTag.includes('ÔNG') || upperTag.includes('LÃO')) voiceId = 'v1:VI_ELDER_MALE';
  if (upperTag.includes('TRẺ') || upperTag.includes('EM')) voiceId = 'v1:VI_CHILD';

  // Giọng Edge-TTS theo nhân vật (fallback miễn phí)
  let edgeVoice = 'vi-VN-HoaiMyNeural';
  if (/NAM|ÔNG|LÃO|CHÚ|ANH/.test(upperTag) && !/NỮ/.test(upperTag)) edgeVoice = 'vi-VN-NamMinhNeural';

  const checkAudio = (p) => {
    try { return fs.existsSync(p) && fs.statSync(p).size > 2048; } catch { return false; }
  };

  // 1. Thử ttsforfree (chỉ khi có API key thật)
  if (API_KEY) {
    try {
      const resp = await fetch(`${BASE}/TTS/Synthesize`, {
        method: 'POST',
        headers: {
          'X-API-Key': API_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ text: clean, voice: voiceId, lang: 'vi', format: 'mp3', speed: 1.0 }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const url = data.audioUrl || data.url || data;
        if (typeof url === 'string' && url.startsWith('http')) {
          const r2 = await fetch(url);
          if (r2.ok) {
            const buf = Buffer.from(await r2.arrayBuffer());
            fs.writeFileSync(outPath, buf);
            if (checkAudio(outPath)) {
              return { ok: true, path: outPath, provider: 'ttsforfree', voice: voiceId };
            }
          }
        }
      }
    } catch (e) { warn('TTSForFree lỗi, chuyển fallback: ' + e.message); }
  }

  // 2. Fallback ưu tiên: edge-tts CLI Python (ổn định hơn WebSocket Node trên Windows)
  try {
    const possiblePy = [
      'C:\\Users\\TranDucAnh\\AppData\\Local\\Programs\\Python\\Python311\\python.exe',
      'python',
    ].filter((p, i, a) => a.indexOf(p) === i);
    for (const py of possiblePy) {
      try {
        const tmpOut = outPath;
        fs.mkdirSync(path.dirname(tmpOut), { recursive: true });
        execFileSync(py, ['-m', 'edge_tts', '--voice', edgeVoice, '--text', clean, '--write-media', tmpOut], {
          timeout: 45000,
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        });
        if (checkAudio(tmpOut)) {
          return { ok: true, path: tmpOut, provider: 'edge-tts-python', voice: edgeVoice };
        }
      } catch (e) {
        warn(`Edge-TTS Python (${py}) lỗi: ` + (e.stderr ? String(e.stderr).trim().slice(0, 180) : e.message));
        try { fs.unlinkSync(outPath); } catch {}
      }
    }
  } catch (e) { warn('Edge-TTS Python không khả dụng: ' + e.message); }

  // 3. Fallback Google Translate TTS (giọng thật, không cần API key)
  try {
    const esc = encodeURIComponent(clean.slice(0, 900));
    const urls = [
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=vi&q=${esc}`,
      `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=vi&q=${esc}`,
    ];
    for (const url of urls) {
      try {
        const resp = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!resp.ok) continue;
        const buf = Buffer.from(await resp.arrayBuffer());
        if (buf.length > 400) {
          fs.writeFileSync(outPath, buf);
          if (checkAudio(outPath)) {
            return { ok: true, path: outPath, provider: 'google-tts', voice: 'vi-google' };
          }
        }
      } catch {}
    }
  } catch (e) { warn('Google TTS lỗi: ' + e.message); }

  // 4. Fallback Edge-TTS WebSocket Node
  try {
    const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
    const voicesToTry = [edgeVoice, 'vi-VN-HoaiMyNeural'].filter((v, i, a) => a.indexOf(v) === i);
    for (const voiceName of voicesToTry) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        const tts = new MsEdgeTTS();
        try {
          await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
          const { audioStream } = tts.toStream(clean);
          await new Promise((resolve, reject) => {
            let done = false;
            const ws = fs.createWriteStream(outPath);
            const timer = setTimeout(() => { if (!done) { done = true; reject(new Error('Edge-TTS timeout')); } }, 30000);
            const finish = (err) => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              if (err) reject(err); else resolve();
            };
            audioStream.on('error', (err) => finish(err));
            ws.on('error', (err) => finish(err));
            ws.on('finish', () => finish());
            audioStream.pipe(ws);
          });
          if (checkAudio(outPath)) {
            return { ok: true, path: outPath, provider: 'edge-tts', voice: voiceName };
          }
        } catch (e) {
          warn(`Edge-TTS (${voiceName}) lần ${attempt} lỗi: ` + e.message);
          try { fs.unlinkSync(outPath); } catch {}
          await new Promise(r => setTimeout(r, 600 * attempt));
        } finally {
          try { tts.close(); } catch {}
        }
      }
    }
  } catch (e) { warn('Edge-TTS lỗi: ' + e.message); }

  throw new Error('Không tạo được giọng đọc. Kiểm tra kết nối dịch vụ TTS.');
}

// ---------- Thời lượng media (đọc từ stderr của ffmpeg) ----------
function getAudioDuration(audioPath) {
  try {
    const res = spawnSync(FFMPEG, ['-hide_banner', '-i', audioPath], { encoding: 'utf8', timeout: 15000 });
    const txt = String(res.stderr || res.stdout || '');
    const m = txt.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (m) {
      const d = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
      if (isFinite(d) && d > 0.05) return d;
    }
  } catch {}
  // Dự phòng: ước lượng theo dung lượng (MP3 48kbps ≈ 6000 bytes/giây)
  try {
    const est = fs.statSync(audioPath).size / 6000;
    if (est > 0.5) return Math.min(est, 180);
  } catch {}
  return 5;
}

// ---------- Dựng cảnh minh họa và lưu phụ đề riêng ----------
async function renderClip(scene, audioPath, outMp4) {
  const art = path.join(path.dirname(outMp4), 'art-' + String(scene.index));
  fs.mkdirSync(art, { recursive: true });
  const python = process.env.STUDIO_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  execFileSync(python, [path.join(ROOT, 'tools', 'illustration', 'render_scene_backdrops.py'),
    art, String(scene.settingTheme || 'city'), String(scene.index || 1), (scene.props || []).join(','), String(scene.visualPrompt || '')],
    { timeout: 120000, stdio: 'pipe', windowsHide: true });
  const bg = path.join(art, 'background.png');
  const atmosphere = path.join(art, 'atmosphere.png');
  const rain = fs.readFileSync(path.join(art, 'effect.txt'), 'utf8').trim() === 'rain';
  const propKind = fs.readFileSync(path.join(art, 'prop.txt'), 'utf8').trim();
  const tag = String(scene.narration || '').match(/\[(.*?)\]/)?.[1] || '';
  const hasCharacter = Boolean(tag && !/^(KỂ|NARRATOR|NGƯỜI KỂ)$/i.test(tag));
  const dur = Math.max(1, getAudioDuration(audioPath));
  const frames = Math.max(1, Math.ceil(dur * FPS));
  const fade = Math.min(0.2, dur / 4);
  const move = String(scene.cameraMove || '');
  const zoom = /out/i.test(move) ? `1.10-0.07*on/${frames}` : `1.02+0.07*on/${frames}`;
  const pan = /left/i.test(move) ? `0.8-0.6*on/${frames}` :
    /right/i.test(move) ? `0.2+0.6*on/${frames}` : '0.5';
  const inputs = ['-i', bg];
  let vf = `[0:v]scale=${WIDTH}:${HEIGHT},zoompan=z='${zoom}':x='(iw-iw/zoom)*(${pan})':y='ih/2-ih/zoom/2':d=${frames}:s=${WIDTH}x${HEIGHT}:fps=${FPS}[bg];`;
  let atmIndex = 1;
  if (hasCharacter) {
    const char = pickCharacterAsset(tag, scene.mood);
    inputs.push('-loop', '1', '-framerate', String(FPS), '-i', char);
    const charH = Math.round(HEIGHT * 0.72 / 2) * 2;
    const charW = Math.round(charH * 450 / 700 / 2) * 2;
    const pos = Number(scene.index) % 2 ? 'main_w*0.62-overlay_w/2' : 'main_w*0.36-overlay_w/2';
    vf += `[1:v]scale=${charW}:${charH},format=rgba,rotate=angle='0.018*sin(t*1.7)':ow=iw+50:oh=ih+50:fillcolor=none[char];`
      + `[bg][char]overlay=x='${pos}+5*sin(t*1.3)':y='main_h-overlay_h-12+3*sin(t*2.4)':shortest=1[scene];`;
    atmIndex = 2;
  } else {
    vf += '[bg]null[scene];';
  }
  if (propKind) {
    inputs.push('-loop', '1', '-framerate', String(FPS), '-i', path.join(art, 'prop.png'));
    const propW = Math.round(WIDTH * 0.26 / 2) * 2;
    const propH = Math.round(propW * 260 / 400 / 2) * 2;
    const opposite = hasCharacter && Number(scene.index) % 2 === 0;
    const px = propKind === 'train' ? 'main_w*0.15+main_w*0.22*sin(t*0.13)' : propKind === 'paper_plane'
      ? (opposite ? 'main_w*0.62+main_w*0.05*sin(t*0.8)' : 'main_w*0.08+main_w*0.05*sin(t*0.8)')
      : (opposite ? 'main_w*0.67' : 'main_w*0.08');
    const py = propKind === 'train' ? 'main_h*0.49' : propKind === 'paper_plane' ? 'main_h*0.22+main_h*0.08*sin(t*1.4)' : 'main_h*0.53+3*sin(t*1.4)';
    const rotation = propKind === 'gear' || propKind === 'hologram'
      ? ",rotate=angle='t*0.6':ow=iw+100:oh=ih+100:fillcolor=none" : '';
    vf += `[${atmIndex}:v]scale=${propW}:${propH},format=rgba${rotation}[prop];`
      + `[scene][prop]overlay=x='${px}':y='${py}':shortest=1[withprop];`;
    atmIndex++;
  } else {
    vf += '[scene]null[withprop];';
  }
  inputs.push('-loop', '1', '-framerate', String(FPS), '-i', atmosphere, '-i', audioPath);
  const scroll = rain ? 'vertical=0.55' : 'horizontal=0.035';
  vf += `[${atmIndex}:v]format=rgba,scroll=${scroll}[air];`
    + `[withprop][air]overlay=0:0:shortest=1,fade=t=in:st=0:d=${fade},fade=t=out:st=${Math.max(0,dur-fade)}:d=${fade},format=yuv420p[v]`;
  ffmpeg(['-y', ...inputs, '-filter_complex_threads', '2', '-filter_complex', vf,
    '-map', '[v]', '-map', `${atmIndex+1}:a:0`,
    '-c:v', 'libx264', '-preset', process.env.VIDEO_PRESET || 'superfast', '-crf', '22',
    '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '128k',
    '-ar', '44100', '-ac', '2', '-shortest', '-t', String(dur), outMp4], 600000);
  return dur;
}

// ---------- Phụ đề .srt lưu riêng ----------
function writeSRT(segments, outPath) {
  const fmt = s => {
    const ms = Math.max(0, Math.round(s * 1000));
    return String(Math.floor(ms / 3600000)).padStart(2,'0') + ':' +
      String(Math.floor(ms / 60000) % 60).padStart(2,'0') + ':' +
      String(Math.floor(ms / 1000) % 60).padStart(2,'0') + ',' + String(ms % 1000).padStart(3,'0');
  };
  const clean = text => String(text || '').replace(/^\s*[:：]\s*/, '').trim();
  fs.writeFileSync(outPath, segments.map((c,i) => `${i+1}\n${fmt(c.start)} --> ${fmt(c.end)}\n${clean(c.text)}\n\n`).join(''), 'utf8');
}

// ---------- Đeo phụ đề vào video (không nền, chữ trắng viền đen, dưới màn hình) ----------
function escapeFilterPath(p) {
  return String(p).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function burnSubtitle(clipMp4, srtPath, outMp4) {
  const style = 'FontName=Arial,FontSize=40,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H00000000,BorderStyle=1,Outline=2.5,Shadow=0,Alignment=2,MarginV=70,MarginL=60,MarginR=60';
  const safeSrt = escapeFilterPath(srtPath);
  ffmpeg([
    '-y', '-i', clipMp4,
    '-vf', `subtitles='${safeSrt}':force_style='${style}'`,
    '-c:v', 'libx264', '-preset', 'superfast', '-crf', '22',
    '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
    '-shortest', outMp4
  ], 240000);
}

// ---------- Tạo nhạc nền ambient nhẹ nếu thiếu ----------
function ensureBgmAsset() {
  const bgmPath = path.join(ASSETS_DIR, 'bgm.mp3');
  try {
    if (fs.existsSync(bgmPath) && fs.statSync(bgmPath).size > 2048) return bgmPath;
  } catch {}
  try {
    ffmpeg([
      '-y',
      '-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=44100:duration=60',
      '-f', 'lavfi', '-i', 'sine=frequency=277.18:sample_rate=44100:duration=60',
      '-f', 'lavfi', '-i', 'sine=frequency=329.63:sample_rate=44100:duration=60',
      '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100:duration=60',
      '-filter_complex',
      '[0:a]volume=0.30[a0];[1:a]volume=0.22[a1];[2:a]volume=0.18[a2];[3:a]volume=0.08[a3];'
      + '[a0][a1][a2][a3]amix=inputs=4:duration=longest:normalize=0,lowpass=f=1800,'
      + 'afade=t=in:st=0:d=3,afade=t=out:st=56:d=4,volume=0.6[a]',
      '-map', '[a]', '-c:a', 'libmp3lame', '-b:a', '128k', bgmPath
    ], 60000);
    if (fs.existsSync(bgmPath) && fs.statSync(bgmPath).size > 2048) {
      log('Đã tạo nhạc nền ambient nhẹ: assets/bgm.mp3');
      return bgmPath;
    }
  } catch (e) { warn('Không tạo được nhạc nền: ' + e.message); }
  return null;
}

// ---------- Mix nhạc nền nhẹ (không lấn áp giọng đọc) ----------
function mixBGM(videoMp4, outMp4) {
  const bgmPath = ensureBgmAsset();
  if (!bgmPath) {
    try {
      ffmpeg(['-y', '-i', videoMp4, '-c', 'copy', '-movflags', '+faststart', outMp4], 120000);
    } catch { fs.copyFileSync(videoMp4, outMp4); }
    return;
  }
  try {
    ffmpeg([
      '-y', '-i', videoMp4, '-stream_loop', '-1', '-i', bgmPath,
      '-filter_complex',
      `[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.0[a0];`
      + `[1:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${BGM_VOLUME}[a1];`
      + `[a0][a1]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[a]`,
      '-map', '0:v', '-map', '[a]',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
      '-shortest', '-movflags', '+faststart', outMp4
    ], 240000);
  } catch (e) {
    warn('Mix BGM lỗi, giữ nguyên video: ' + e.message);
    try {
      ffmpeg(['-y', '-i', videoMp4, '-c', 'copy', '-movflags', '+faststart', outMp4], 120000);
    } catch { fs.copyFileSync(videoMp4, outMp4); }
  }
}

// ---------- Ghép tất cả clip ----------
function concatClips(clips, outMp4) {
  const validClips = clips.filter(c => {
    try { return c && fs.existsSync(c) && fs.statSync(c).size > 2048; } catch { return false; }
  });
  if (validClips.length === 0) throw new Error('Không có clip MP4 hợp lệ để ghép');
  const listFile = path.join(TEMP_DIR, `concat_${Date.now()}.txt`);
  fs.writeFileSync(listFile, validClips.map(c => `file '${c.replace(/'/g, "\\'")}'`).join('\n'));
  try {
    ffmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', listFile,
      '-c:v', 'libx264', '-preset', 'superfast', '-crf', '22',
      '-pix_fmt', 'yuv420p', '-r', String(FPS),
      '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
      '-movflags', '+faststart', outMp4], 400000);
  } catch (e) {
    warn('Concat re-encode lỗi: ' + e.message);
    throw e;
  } finally {
    try { fs.unlinkSync(listFile); } catch {}
  }
}

// ---------- Kiểm tra MP4 hợp lệ (H.264/AAC, có moov+mdat) ----------
function isValidMp4(filePath) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < 2048) return false;
    const fd = fs.openSync(filePath, 'r');
    try {
      const buf = Buffer.alloc(16);
      let pos = 0, hasFtyp = false, hasMoov = false, hasMdat = false;
      while (pos + 8 <= stat.size) {
        fs.readSync(fd, buf, 0, Math.min(16, stat.size - pos), pos);
        let boxSize = buf.readUInt32BE(0);
        const boxType = buf.slice(4, 8).toString('ascii');
        if (boxSize === 1) {
          if (pos + 16 > stat.size) break;
          boxSize = Number(buf.readBigUInt64BE(8));
        } else if (boxSize === 0) boxSize = stat.size - pos;
        if (!Number.isFinite(boxSize) || boxSize < 8 || pos + boxSize > stat.size) break;
        if (pos === 0 && boxType === 'ftyp') hasFtyp = true;
        if (boxType === 'moov') hasMoov = true;
        if (boxType === 'mdat') hasMdat = true;
        pos += boxSize;
      }
      return hasFtyp && hasMoov && hasMdat;
    } finally { fs.closeSync(fd); }
  } catch { return false; }
}

// ---------- Cập nhật SQLite ----------
function markStoryReadySql(storyId, outputPath, durationSec) {
  try {
    db.markStoryRendered(storyId, outputPath, durationSec);
    db.updateStory(storyId, { renderVersion: 2 });
  } catch (e) {
    console.error('[Agent] Lỗi cập nhật story đã render:', e.message);
  }
}

// ---------- Tự soạn kịch bản mới khi hàng trống ----------
let generatedAutoSequence = 0;
const generatedAutoTitles = new Set();
function generateRandomStory() {
  const themes = [
    { key: 'mountain_railway', title: 'Tàu xuyên mây', genre: 'Tâm lý – Giả tưởng' },
    { key: 'hanoi_midnight', title: 'Gọi điện nửa đêm', genre: 'Trinh thám – Bí ẩn' },
    { key: 'bamboo_mist_temple', title: 'Kiếm hiệp trúc nguyên', genre: 'Cổ trang – Kiếm hiệp' },
    { key: 'midnight_cafe', title: 'Quán cà phê 0 giờ', genre: 'Chữa lành – Gia đình' },
    { key: 'coastal_lighthouse', title: 'Hải đăng biển bão', genre: 'Phiêu lưu – Sinh tồn' },
  ];
  const places = ['ga cáp treo bỏ hoang', 'xưởng rối nước ven sông', 'đài khí tượng trên đỉnh núi', 'khu tập thể cũ', 'bến phà cuối nguồn', 'nhà kính giữa rừng', 'rạp chiếu phim lưu động', 'ngọn hải đăng ngoài khơi', 'trạm thư tín miền biên giới', 'kho lưu trữ dưới lòng đất'];
  const artifacts = ['chiếc la bàn luôn chỉ về phía người mất tích', 'cuộn băng ghi âm cuộc trò chuyện ngày mai', 'tấm vé có dấu mộc của một chuyến tàu chưa chạy', 'chiếc chuông chỉ ngân khi có người nói thật', 'bức ảnh thừa thêm một bóng người', 'mảnh bản đồ đổi hình sau mỗi cơn mưa', 'hộp nhạc giấu một thông điệp bị mã hóa', 'bông hoa nở bên trong chiếc đồng hồ vỡ'];
  const incidents = ['mọi chiếc đèn cùng chớp theo nhịp cầu cứu', 'một cánh cửa khóa kín bỗng mở ra từ phía bên trong', 'những dấu chân ướt dừng giữa bức tường nguyên vẹn', 'bản tin phát thanh gọi tên người đang nghe', 'cả khu phố nhận cùng một lá thư không đề người gửi', 'một chuyến xe quay lại bến dù không có tài xế'];
  const motives = ['đang tìm cách minh oan cho người bị quên lãng', 'muốn giữ lời hứa với một người chưa kịp trở về', 'đang bảo vệ bí mật có thể cứu cả khu dân cư', 'đã nhận lỗi thay cho người thân suốt nhiều năm', 'muốn ngăn một quyết định khiến gia đình chia lìa', 'đang tìm chủ nhân thật sự của món đồ thất lạc'];
  const reveals = ['người để lại dấu vết là người đồng hành tưởng như xa lạ', 'manh mối được gửi từ chính nhân vật chính trong tương lai', 'người bị nghi ngờ đã âm thầm che chở cho tất cả', 'bí mật nằm trong một lời hứa mà cả hai phía đều nhớ sai', 'địa điểm này được dựng lên để bảo vệ ký ức của một cộng đồng', 'vật chứng không tiên đoán sự việc mà phản chiếu lựa chọn của người cầm nó'];
  const endings = ['bến phà sáng đèn trở lại dù con sông đã cạn từ lâu', 'hộp thư nhận thêm một phong bì đề ngày của tuần tới', 'cả nhóm rời đi, còn chiếc bóng trong ảnh vẫn đứng chờ', 'tiếng chuông cuối cùng vang lên từ căn phòng không có cửa', 'ngọn đèn tắt, để lộ một hàng chữ mới trên mặt kính', 'người trở về nhận ra chiếc ghế bên cạnh vẫn còn ấm'];

  const { stories, storyCounter } = readDB();
  const now = Date.now();
  const localSequence = ++generatedAutoSequence;
  const pick = (list) => list[crypto.randomInt(list.length)];
  const theme = pick(themes);
  const place = pick(places, 3);
  const artifact = pick(artifacts, 7);
  const incident = pick(incidents, 13);
  const motive = pick(motives, 19);
  const reveal = pick(reveals, 29);
  const ending = pick(endings, 37);
  const baseTitle = `${theme.title}: ${artifact.charAt(0).toUpperCase()}${artifact.slice(1)} ở ${place}`;
  const titleKey = baseTitle.trim().toLowerCase();
  const titleExists = stories.some(s => String(s.title || '').trim().toLowerCase() === titleKey)
    || generatedAutoTitles.has(titleKey);
  const title = titleExists ? `${baseTitle} — hồ sơ ${storyCounter + localSequence}` : baseTitle;
  generatedAutoTitles.add(title.trim().toLowerCase());
  const id = `TN-AUTO-${now}-${storyCounter + localSequence}`;
  const mainName = pick(['An', 'Minh Khang', 'Tuệ Lâm', 'Bảo Long', 'Khánh An', 'Hải Đăng'], 41);
  const partnerName = pick(['Ngọc Hà', 'Mai Phương', 'Gia Linh', 'Thảo Chi', 'Minh Châu', 'Diệp Anh'], 47);
  const elderName = pick(['Bác Tư', 'Cô Lành', 'Ông Phúc', 'Bà Nguyệt', 'Chú Vĩnh', 'Cụ Hòa'], 53);
  const childName = pick(['Bé Mít', 'Bé Nâu', 'Tí', 'Bông', 'Sóc', 'Na'], 59);
  const hook = `"${title}": Tại ${place}, ${incident}; chỉ ${artifact} có thể giúp ${mainName} hiểu vì sao ${motive}.`;
  const mysteryQuestion = `Ai đã để ${artifact} ở ${place}, họ đang che giấu điều gì, và liệu ${mainName} có kịp tìm ra sự thật trước khi cơ hội cuối cùng biến mất?`;
  const cliffhanger = `${ending.charAt(0).toUpperCase()}${ending.slice(1)} — ${partnerName} nhận ra ${reveal}.`;
  const beatList = [
    { title: `Dấu hiệu lạ tại ${place}`, narration: `[KỂ]: Hồ sơ "${title}" bắt đầu vào đêm tại ${place}, khi ${incident}. ${mainName} nhìn thấy ${artifact} nằm giữa lối đi, bên cạnh một dấu vết vừa bị xóa vội.`, mood: 'wonder' },
    { title: 'Manh mối không khớp', narration: `[NAM_LỚN]: Tôi đã kiểm tra mọi lối vào. Không ai có thể mang ${artifact} tới đây mà không để lại dấu chân — trừ khi người đó đã ở đây từ trước.`, mood: 'tense' },
    { title: 'Lời nhắn của người đồng hành', narration: `[NỮ_TRẺ]: ${mainName}, ký hiệu ở mặt sau chỉ về căn phòng bị niêm phong. Có người ${motive}, nhưng họ không muốn chúng ta tìm thấy hồ sơ này.`, mood: 'mysterious' },
    { title: 'Nhân chứng kể phần còn thiếu', narration: `[ÔNG_LÃO]: Ta từng nghĩ im lặng là cách duy nhất để bảo vệ mọi người. Nhưng ${reveal}; các cháu phải tự chọn điều nên làm tiếp theo.`, mood: 'melancholic' },
    { title: 'Quyết định trong phút cuối', narration: `[NAM_LỚN]: Dù phải đánh đổi cơ hội của mình, tôi vẫn sẽ nói ra sự thật. ${partnerName}, đưa mọi người ra ngoài — tôi sẽ giữ cánh cửa này mở!`, mood: 'climactic' },
    { title: 'Dư âm sau bí mật', narration: `[TRẺ_EM]: Anh chị nhìn kìa, dấu sáng trên ${artifact} đang biến mất! ${childName} vừa nhặt được mảnh giấy cuối cùng ở dưới chân cửa.`, mood: 'wonder' },
    { title: 'Một câu hỏi mới', narration: `[KỂ]: Khi mọi người rời ${place}, ${cliffhanger} Hành trình tưởng đã khép lại bỗng mở ra một bí mật khác.`, mood: 'bittersweet' },
  ];
  const scenes = beatList.map((beat, idx) => ({
    index: idx + 1,
    title: `Cảnh ${idx + 1}: ${beat.title}`,
    narration: beat.narration,
    visualPrompt: `Anime manga 2D, ${theme.key}, ${place}, scene ${idx + 1}: ${beat.title}`,
    mood: beat.mood,
    cameraMove: ['dolly_push', 'pan_right', 'zoom_in', 'pan_left', 'handheld_shake', 'tilt_up', 'zoom_out'][idx],
    settingTheme: theme.key,
    props: [artifact, theme.key],
  }));

  return {
    id, title, genre: theme.genre,
    status: 'in_progress', settingTheme: theme.key, sceneKey: theme.key,
    hook, mysteryQuestion, cliffhanger,
    characters: [
      { name: mainName, role: 'Nhân vật trung tâm', tag: '[NAM_LỚN]' },
      { name: partnerName, role: 'Người đồng hành', tag: '[NỮ_TRẺ]' },
      { name: elderName, role: 'Nhân chứng', tag: '[ÔNG_LÃO]' },
      { name: childName, role: 'Người phát hiện manh mối', tag: '[TRẺ_EM]' },
    ],
    scenes, authorName: 'Agent AI Tự động', createdAt: now, stageStartedAt: now,
    history: [`${new Date().toISOString()} – Agent tự động tạo kịch bản độc bản ${id}`],
    content: {}, qaScore: 9.0, editedVideoReady: false,
  };
}

const { createProductionStory } = require('./story-provider');

// ---------- Xử lý 1 truyện từ đầu đến cuối ----------
async function processStory(story) {
  const storyId = story.id || 'story_' + Date.now();
  log(`Bắt đầu xử lý: ${storyId} | ${story.title}`);

  const workDir = path.join(TEMP_DIR, storyId);
  fs.mkdirSync(workDir, { recursive: true });

  const scenes = Array.isArray(story.scenes) ? story.scenes : [];
  if (scenes.length === 0) throw new Error('Không có cảnh để render');

  const clips = [];
  const clipDurs = [];
  let totalSec = 0;
  let cursor = 0;
  const srtSegments = [];

  for (const scene of scenes) {
    const narration = scene.narration || scene.text || scene.dialogue || `Cảnh ${scene.index}`;
    const tagMatch = narration.match(/\[(.*?)\]/);
    const tag = tagMatch ? tagMatch[1] : '';
    const cleanText = narration.replace(/\[.*?\]/g, '').trim() || 'Không có nội dung.';
    const sceneDir = path.join(workDir, `scene_${scene.index}`);
    fs.mkdirSync(sceneDir, { recursive: true });

    const audioPath = path.join(sceneDir, 'voice.mp3');
    const rawClip = path.join(sceneDir, 'raw.mp4');

    // 1. TTS
    let ttsResult;
    let audioDur = 5;
    try {
      ttsResult = await ttsSynthesize(narration, audioPath);
      audioDur = getAudioDuration(audioPath);
    } catch (e) {
      err('TTS thất bại cảnh ' + scene.index + ': ' + e.message);
      throw new Error('Không tạo được giọng đọc cảnh ' + scene.index);
    }

    // 2. Render clip ảnh + âm thanh
    try {
      const dur = await renderClip(scene, audioPath, rawClip);

      // Phụ đề lưu riêng để người dựng phim có thể bật hoặc chỉnh sửa.
      clips.push(rawClip);
      clipDurs.push(dur);
      srtSegments.push({ start: cursor, end: cursor + dur, text: cleanText });
      cursor += dur;
      totalSec += dur;
    } catch (e) {
      err('Render cảnh ' + scene.index + ' thất bại: ' + e.message);
      throw new Error('Không dựng được cảnh ' + scene.index + ': ' + e.message);
    }
  }

  // 5. Ghép toàn bộ
  const rawFinal = path.join(workDir, 'raw_final.mp4');
  concatClips(clips, rawFinal);

  // 6. Mix BGM
  const finalPath = path.join(VIDEOS_DIR, storyId + '_v2_' + Date.now() + '.mp4');
  mixBGM(rawFinal, finalPath);

  // Đọc thời lượng thực tế của video đầu ra
  const actualSec = getAudioDuration(finalPath);
  if (actualSec > totalSec) totalSec = actualSec;

  // 7. Validate đầu ra (có faststart: moov đứng trước mdat để phát ngay)
  if (!isValidMp4(finalPath)) {
    throw new Error('File MP4 đầu ra không đạt chuẩn (thiếu ftyp/moov/mdat).');
  }

  writeSRT(srtSegments, finalPath.replace(/\.mp4$/i, ".srt"));

  // 8. Cập nhật SQLite
  markStoryReadySql(storyId, finalPath, totalSec);

  // 9. Dọn temp ngay sau khi render xong
  cleanupTempDir(storyId);

  log(`HOÀN TẤT: ${storyId} | ${Math.round(totalSec)}s | ${finalPath}`);
  return { ok: true, storyId, output: finalPath, duration: totalSec };
}

// ---------- Vòng lặp Agent chính ----------
async function agentLoop() {
  let state = db.getState('agent-state') || { running: false, history: [], lastStoryId: null };
  state.running = true;
  db.setState('agent-state', state);
  log('Agent Worker đã khởi động. Chờ nghiệp vụ từ SQLite...');

  const ffmpegOk = checkFfmpeg();
  if (!ffmpegOk) {
    err('CẢNH BÁO: FFmpeg không tìm thấy. Video sẽ không thể render.');
  } else {
    try { ensureCharacterAssets(); } catch (e) { warn('Lỗi tạo ảnh nhân vật: ' + e.message); }
    try { ensureBgmAsset(); } catch (e) { warn('Lỗi tạo nhạc nền: ' + e.message); }
    log('FFmpeg OK — sẵn sàng render video Full HD.');
  }

  let lastCleanup = Date.now();
  const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 tiếng

  while (true) {
    try {
      const { stories } = readDB();
      const pending = stories.filter(s => {
        if (!s?.id || ['published', 'archived', 'ready_manual', 'render_failed'].includes(s.status) || (s.nextRetryAt || 0) > Date.now() || !Array.isArray(s.scenes) || !s.scenes.length) return false;
        const p = s.agentVideoPath;
        if (typeof p === 'string' && p.trim()) {
          try { if (fs.existsSync(p) && fs.statSync(p).size > 2048) return false; } catch {}
        }
        return s.editedVideoReady !== true || s.status !== 'rendered';
      });

      if (pending.length > 0) {
        const story = pending[0];
        try {
          const result = await processStory(story).catch(e => ({ ok: false, storyId: story.id, error: e.message }));
          if (!result.ok) {
            const attempts = (story.renderAttempts || 0) + 1;
            db.updateStory(story.id, {
              renderAttempts: attempts,
              status: attempts >= 3 ? 'render_failed' : 'in_progress',
              nextRetryAt: Date.now() + Math.min(300000, 30000 * 2 ** (attempts - 1)),
              renderError: String(result.error || 'Lỗi dựng video').slice(0, 500)
            });
          }
          const newState = db.getState('agent-state') || { running: false, history: [], lastStoryId: null };
          newState.history.push({ ...result, at: new Date().toISOString() });
          newState.lastStoryId = story.id;
          db.setState('agent-state', newState);
        } catch (e) {
          err('Lỗi xử lý story: ' + e.message);
          const newState = db.getState('agent-state') || { running: false, history: [], lastStoryId: null };
          newState.history.push({ ok: false, storyId: story.id, error: e.message, at: new Date().toISOString() });
          db.setState('agent-state', newState);
        }
      } else {
        // Tự soạn truyện mới nếu hàng chờ trống
        const backlog = stories.filter(s => s.generationMode && !['archived', 'published', 'render_failed'].includes(s.status)).length;
        const maxBacklog = Number(process.env.STUDIO_MAX_BACKLOG || 5);
        if (backlog >= Math.max(1, maxBacklog || 5)) {
          await new Promise(r => setTimeout(r, POLL_MS));
          continue;
        }
        const newStory = await createProductionStory(generateRandomStory(), db);
        const { stories: allStories, storyCounter } = readDB();
        allStories.push(newStory);
        db.upsertStory(newStory);
        db.setMeta('storyCounter', (storyCounter || 0) + 1);
        log('Tự tạo kịch bản mới: ' + newStory.id);
      }
    } catch (e) {
      err('Lỗi vòng lặp chính: ' + e.message);
    }

    // Dọn temp định kỳ mỗi 1 tiếng
    if (Date.now() - lastCleanup >= CLEANUP_INTERVAL_MS) {
      cleanupAllTemp();
      lastCleanup = Date.now();
    }

    await new Promise(r => setTimeout(r, POLL_MS));
  }
}

// ---------- Dọn thư mục temp sau mỗi render ----------
function cleanupTempDir(storyId) {
  try {
    const workDir = path.join(TEMP_DIR, storyId);
    if (fs.existsSync(workDir)) {
      const entries = fs.readdirSync(workDir);
      for (const entry of entries) {
        const full = path.join(workDir, entry);
        try {
          if (fs.statSync(full).isDirectory()) {
            fs.rmSync(full, { recursive: true, force: true });
          } else {
            fs.unlinkSync(full);
          }
        } catch {}
      }
      try { fs.rmdirSync(workDir); } catch {}
      log(`Đã dọn temp: ${storyId}`);
    }
  } catch (e) {
    warn('Lỗi dọn temp ' + storyId + ': ' + e.message);
  }
}

// ---------- Dọn toàn bộ temp định kỳ ----------
function cleanupAllTemp() {
  try {
    if (!fs.existsSync(TEMP_DIR)) return;
    const entries = fs.readdirSync(TEMP_DIR);
    let removed = 0;
    for (const entry of entries) {
      const full = path.join(TEMP_DIR, entry);
      try {
        if (fs.statSync(full).isDirectory()) {
          fs.rmSync(full, { recursive: true, force: true });
        } else {
          fs.unlinkSync(full);
        }
        removed++;
      } catch {}
    }
    if (removed > 0) log(`Đã dọn toàn bộ temp: ${removed} mục`);
  } catch (e) {
    warn('Lỗi dọn toàn bộ temp: ' + e.message);
  }
}

// ---------- Khóa 1 tiến trình Agent duy nhất (tránh chạy trùng) ----------
const AGENT_LOCK_FILE = path.join(ROOT, '.agent.pid');

function acquireSingleInstanceLock() {
  try {
    if (fs.existsSync(AGENT_LOCK_FILE)) {
      const pid = Number(String(fs.readFileSync(AGENT_LOCK_FILE, 'utf8')).trim());
      if (pid && pid !== process.pid) {
        try { process.kill(pid, 0); return false; } catch {}
      }
    }
  } catch {}
  try { fs.writeFileSync(AGENT_LOCK_FILE, String(process.pid)); } catch {}
  const release = () => {
    try {
      if (fs.existsSync(AGENT_LOCK_FILE) && String(fs.readFileSync(AGENT_LOCK_FILE, 'utf8')).trim() === String(process.pid)) {
        fs.unlinkSync(AGENT_LOCK_FILE);
      }
    } catch {}
  };
  process.on('exit', release);
  process.on('SIGINT', () => { release(); process.exit(0); });
  process.on('SIGTERM', () => { release(); process.exit(0); });
  return true;
}

if (require.main === module) {
  (async () => {
    if (!acquireSingleInstanceLock()) {
      warn('Agent đang chạy ở tiến trình khác — bỏ qua khởi động trùng.');
      process.exit(0);
    }
    await db.initDb();
    log('Đã kết nối SQLite. Bắt đầu vòng lặp tự động...');
    while (true) {
      try {
        await agentLoop();
      } catch (e) {
        err('Fatal crash: ' + e.message);
        await new Promise(r => setTimeout(r, 5000));
      }
    }
  })();
}

module.exports = {
  processStory, agentLoop, generateRandomStory, renderClip,
  ttsSynthesize, getAudioDuration,
  ensureCharacterAssets, ensureBgmAsset,
  renderClip, burnSubtitle, mixBGM, isValidMp4, concatClips, ffmpeg, writeSRT,
  cleanupTempDir, cleanupAllTemp,
};
