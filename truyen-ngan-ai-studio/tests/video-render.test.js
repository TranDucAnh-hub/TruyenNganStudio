const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

test('Dựng cảnh có hình chuyển động và âm thanh MP4', async () => {
  process.env.DEFAULT_WIDTH = '640';
  process.env.DEFAULT_HEIGHT = '360';
  process.env.DEFAULT_FPS = '12';
  const { renderClip, isValidMp4 } = require('../agent-pipeline');
  const ffmpeg = require('ffmpeg-static');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-render-test-'));
  try {
    const audio = path.join(dir, 'voice.mp3');
    const video = path.join(dir, 'scene.mp4');
    execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', audio], { stdio: 'ignore' });
    await renderClip({ index: 1, settingTheme: 'golden_school_sunset',
      narration: '[NỮ_TRẺ]: Xin chào', mood: 'warm', props: ['paper_plane'] }, audio, video);
    assert.ok(isValidMp4(video));
    const info = spawnSync(ffmpeg, ['-hide_banner', '-i', video], { encoding: 'utf8' }).stderr;
    assert.match(info, /Video: h264/);
    assert.match(info, /Audio: aac/);
    const hashes = execFileSync(ffmpeg, ['-v', 'error', '-i', video, '-map', '0:v:0', '-f', 'framemd5', '-'], { encoding: 'utf8' })
      .split('\n').filter(line => !line.startsWith('#') && line.includes(','));
    assert.ok(hashes.length > 15);
    assert.notEqual(hashes[3].split(',').pop().trim(), hashes[15].split(',').pop().trim());
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
