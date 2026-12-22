const { chooseStory } = require('./story-library');
const enabled = () => process.env.STUDIO_AI_ENABLED === 'true';

async function createProductionStory(base, db) {
  base = chooseStory(base, db.getStories());
  if (!enabled()) return { ...base, stage: 3, generationMode: 'illustrated-library' };
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.STUDIO_AI_MODEL;
  const limit = Number(process.env.STUDIO_AI_DAILY_LIMIT || 3);
  if (!key || !model || !Number.isSafeInteger(limit) || limit < 1) {
    throw new Error('Cần cấu hình API key, model và giới hạn gọi AI.');
  }
  const counterKey = 'ai-attempts-' + new Date().toISOString().slice(0, 10);
  const count = Number(db.getMeta(counterKey, 0));
  if (count >= limit) throw new Error('Đã đạt giới hạn gọi AI trong ngày UTC.');
  db.setMeta(counterKey, count + 1);
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(120000),
    body: JSON.stringify({
      model, max_output_tokens: 5000,
      input: 'Viết truyện ngắn tiếng Việt nguyên bản cho video manga. Trả về JSON duy nhất gồm title, genre, hook và scenes (6 đến 8 cảnh). Mỗi cảnh có title, narration (lời kể hoặc thoại tiếng Việt), visualPrompt, mood. Giữ nhân vật và cốt truyện nhất quán. Ý tưởng gợi mở: ' + base.hook
    })
  });
  if (!response.ok) throw new Error('OpenAI HTTP ' + response.status);
  const data = await response.json();
  const text = (data.output || []).flatMap(item => item.content || [])
    .filter(item => item.type === 'output_text').map(item => item.text).join('');
  const draft = JSON.parse(text);
  if (!draft.title || !Array.isArray(draft.scenes) || draft.scenes.length < 6 || draft.scenes.length > 8 ||
      draft.scenes.some(scene => typeof scene.narration !== 'string' || !scene.narration.trim())) {
    throw new Error('Kịch bản AI không đúng định dạng.');
  }
  return { ...base, stage: 3, title: String(draft.title).slice(0, 200), genre: String(draft.genre || base.genre).slice(0, 100),
    hook: String(draft.hook || '').slice(0, 1000), generationMode: 'openai',
    scenes: draft.scenes.map((scene, i) => ({ index: i + 1, title: String(scene.title || 'Cảnh ' + (i + 1)).slice(0, 200),
      narration: scene.narration.slice(0, 4000), visualPrompt: String(scene.visualPrompt || '').slice(0, 1500),
      mood: String(scene.mood || 'mysterious').slice(0, 80), settingTheme: base.settingTheme })) };
}
module.exports = { createProductionStory };
