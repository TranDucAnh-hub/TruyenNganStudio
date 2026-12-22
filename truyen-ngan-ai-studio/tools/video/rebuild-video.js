const fs = require('fs');
const os = require('os');
const path = require('path');
const db = require('../../db');
const { ffmpeg, getAudioDuration, renderClip, isValidMp4, writeSRT } = require('../../agent-pipeline');

async function main() {
  const id = String(process.argv[2] || '');
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('Cần mã truyện hợp lệ');
  await db.initDb();
  let work;
  try {
    const story = db.getStory(id);
    if (!story?.scenes?.length) throw new Error('Không tìm thấy cảnh');
    const videos = path.resolve(__dirname, '..', '..', 'videos');
    const original = path.join(videos, id + '.mp4');
    const name = fs.existsSync(original) ? id + '.mp4' : path.basename(story.agentVideoPath || (id + '.mp4'));
    if (!/^[a-zA-Z0-9_-]+[.]mp4$/i.test(name)) throw new Error('Tên video nguồn không hợp lệ');
    const source = path.join(videos, name);
    if (!isValidMp4(source)) throw new Error('Video nguồn không hợp lệ');
    const duration = getAudioDuration(source);
    const weights = story.scenes.map(s => Math.max(10, String(s.narration || s.text || '').replace(/\[.*?\]/g, '').trim().length));
    const sum = weights.reduce((a,b) => a+b, 0);
    work = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-rebuild-'));
    const clips = [], segments = [];
    let cursor = 0;
    for (let i = 0; i < story.scenes.length; i++) {
      const scene = story.scenes[i];
      const end = i === story.scenes.length - 1 ? duration : cursor + duration * weights[i] / sum;
      const audio = path.join(work, 'audio-' + i + '.m4a');
      const clip = path.join(work, 'clip-' + i + '.mp4');
      ffmpeg(['-y', '-ss', String(cursor), '-t', String(end-cursor), '-i', source,
        '-vn', '-c:a', 'aac', '-b:a', '128k', audio], 120000);
      await renderClip({ ...scene, index: i + 1 }, audio, clip);
      clips.push(clip);
      segments.push({ start: cursor, end, text: String(scene.narration || scene.text || '').replace(/\[.*?\]/g, '').trim() });
      cursor = end;
      console.log('Đã dựng cảnh ' + (i+1) + '/' + story.scenes.length);
    }
    const list = path.join(work, 'clips.txt');
    fs.writeFileSync(list, clips.map(c => "file '" + c.replace(/\\/g, '/').replace(/'/g, "'\\''") + "'").join('\n'));
    const output = path.join(videos, id + '_v2_' + Date.now() + '.mp4');
    ffmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', output], 180000);
    if (!isValidMp4(output)) throw new Error('Video mới không hợp lệ');
    writeSRT(segments, output.replace(/[.]mp4$/i, '.srt'));
    db.markStoryRendered(id, output, getAudioDuration(output));
    db.updateStory(id, { renderRebuildStatus: 'completed', renderVersion: 2 });
    console.log('Hoàn tất ' + output);
  } catch (e) {
    db.updateStory(id, { renderRebuildStatus: 'failed' });
    throw e;
  } finally {
    if (work) fs.rmSync(work, { recursive: true, force: true });
    db.closeDb();
  }
}
main().catch(e => { console.error(String(e.stderr || e.message).slice(-3000)); process.exitCode = 1; });
