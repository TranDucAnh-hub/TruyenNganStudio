const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

test('API yêu cầu đăng nhập để lưu và không đăng bài thay người dùng', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-api-'));
  for (const file of ['server.js', 'db.js']) fs.copyFileSync(path.join(__dirname, '..', file), path.join(dir, file));
  const mockPath = path.join(dir, 'mock-zalo.cjs');
  const callsPath = path.join(dir, 'zalo-calls.jsonl');
  fs.writeFileSync(mockPath, `
    const https = require('https');
    const { EventEmitter } = require('events');
    const { Readable } = require('stream');
    const original = https.request;
    https.request = function(options, callback) {
      if (options.hostname !== 'bot-api.zaloplatforms.com') return original.apply(this, arguments);
      const req = new EventEmitter();
      let body = '';
      req.write = chunk => { body += chunk; };
      req.destroy = error => req.emit('error', error);
      req.end = () => queueMicrotask(() => {
        const method = options.path.split('/').at(-1);
        require('fs').appendFileSync(process.env.ZALO_CALLS_PATH, JSON.stringify({ host: options.hostname, method, body: JSON.parse(body) }) + '\\n');
        const data = method === 'getUpdates'
          ? { ok: true, result: { message: { chat: { id: 'zalo-chat-456' }, from: { display_name: 'Test' } } } }
          : { ok: true, result: { message_id: 'test' } };
        const res = Readable.from([Buffer.from(JSON.stringify(data))]);
        res.statusCode = 200;
        callback(res);
        res.on('end', () => req.emit('close'));
      });
      return req;
    };
  `);
  fs.mkdirSync(path.join(dir, 'public'));
  fs.writeFileSync(path.join(dir, 'public', 'index.html'), '<html></html>');
  const listener = net.createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const child = spawn(process.execPath, ['--require', mockPath, 'server.js'], {
    cwd: dir, windowsHide: true,
    env: { ...process.env, NODE_PATH: path.join(__dirname, '..', 'node_modules'),
      PORT: String(port), HOST: '127.0.0.1', CEO_PIN: 'test-pin',
      STUDIO_DB_PATH: path.join(dir, 'test.sqlite'), STUDIO_SKIP_LEGACY_IMPORT: '1',
      ZALO_CALLS_PATH: callsPath },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let startupErrors = '';
  child.stderr.on('data', chunk => { startupErrors += chunk; });
  const exited = once(child, 'exit');
  try {
    const base = 'http://127.0.0.1:' + port;
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try { ready = (await fetch(base + '/api/state')).ok; } catch {}
      if (ready || child.exitCode !== null) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready, 'Server khởi động: ' + startupErrors);
    const post = (url, body, cookie) => fetch(base + url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify(body)
    });
    assert.equal((await post('/api/stories/state', { stories: [] })).status, 401);
    assert.equal((await post('/api/agent/rebuild-video', { storyId: 'test' })).status, 401);
    const login = await post('/api/ceo/login', { pin: 'test-pin' });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/stories/state', { stories: [{ id: 'test', title: 'Truyện' }] }, cookie)).status, 200);
    assert.equal((await (await fetch(base + '/api/stories/state')).json()).stories[0].id, 'test');
    assert.equal((await post('/api/stories/publish', { id: 'test' }, cookie)).status, 410);
    const fakeToken = '123456:' + 'a'.repeat(30);
    assert.equal((await post('/api/reports/zalo-config', { botToken: fakeToken, tokenPin: '0000' }, cookie)).status, 403);
    assert.equal((await post('/api/reports/zalo-config', { botToken: fakeToken, tokenPin: '2681' }, cookie)).status, 200);
    assert.equal((await post('/api/reports/zalo-config', { chatId: '123' }, cookie)).status, 200);
    const config = await (await fetch(base + '/api/reports/zalo-config', { headers: { Cookie: cookie } })).json();
    assert.equal(config.hasToken, true);
    assert.equal(config.chatId, '123');
    assert.equal(config.botToken, undefined);
    const sent = await (await post('/api/reports/send-zalo', {}, cookie)).json();
    assert.equal(sent.ok, true);
    assert.equal(sent.sentTo, '123');
    const calls = fs.readFileSync(callsPath, 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(calls[0].host, 'bot-api.zaloplatforms.com');
    assert.equal(calls[0].method, 'sendMessage');
    assert.equal(calls[0].body.chat_id, '123');
    assert.equal((await post('/api/reports/zalo-get-chat-id', {}, cookie)).status, 200);
    let polled;
    for (let i = 0; i < 30; i++) {
      polled = await (await fetch(base + '/api/reports/zalo-config', { headers: { Cookie: cookie } })).json();
      if (!polled.polling) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.equal(polled.chatId, 'zalo-chat-456');
    assert.equal(polled.foundChatId, 'zalo-chat-456');
    const pdf = await post('/api/docs/export-pdf', { story: { id: 'pdf-test', title: 'Truyện 🌙', scenes: [{ title: 'Cảnh 1', narration: 'Xin chào 🌟' }] } }, cookie);
    assert.equal(pdf.status, 200);
    const pdfFile = await fetch(base + '/api/docs/pdf-test.pdf');
    assert.equal(Buffer.from(await pdfFile.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
    const { execFileSync } = require('node:child_process');
    const videoDir = path.join(dir, 'videos');
    fs.mkdirSync(videoDir, { recursive: true });
    execFileSync(require('ffmpeg-static'), ['-y', '-f', 'lavfi', '-i', 'color=c=blue:s=320x180:r=12:d=1',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-movflags', '+faststart', path.join(videoDir, 'clip-test.mp4')], { stdio: 'ignore' });
    const range = await fetch(base + '/videos/clip-test.mp4', { headers: { Range: 'bytes=0-1023' } });
    assert.equal(range.status, 206);
    assert.equal(range.headers.get('content-type'), 'video/mp4');
    assert.equal((await range.arrayBuffer()).byteLength, 1024);
    const saved = await post('/api/stories/state', { stories: [{ id: 'mapped-story',
      editedVideoReady: true, agentVideoPath: path.join(videoDir, 'clip-test.mp4') }] }, cookie);
    assert.equal(saved.status, 200);
    const mapped = await fetch(base + '/videos/mapped-story.mp4', { headers: { Range: 'bytes=0-1023' } });
    assert.equal(mapped.status, 206);
    assert.equal((await mapped.arrayBuffer()).byteLength, 1024);

  } catch (error) {
    error.message += '\nServer stderr: ' + startupErrors;
    throw error;
  } finally {
    child.kill();
    await exited;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
