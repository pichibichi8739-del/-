import { request } from 'undici';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export async function summarizeNews(items) {
  if (!OPENAI_API_KEY) {
    const lines = items.map(i => `- ${i.title}（出典: ${i.source})\n${i.link}`).join('\n');
    return `【今日の主要経済ニュース（簡易版）】\n` + lines;
  }
  const prompt = [
    'あなたは経済ニュース要約AIです。以下の見出し/概要から重複を除き、日本語で5本の要点を1行ずつ簡潔にまとめてください。',
    '・難しい用語は括弧で短く補足。',
    '・各行末尾に（出典: 媒体名）。',
    '・為替/金利/株式/物価/実体経済のバランスと国内外の混在を意識。'
  ].join('\n');

  const context = items.map((it, idx) => `${idx+1}. [${it.source}] ${it.title}\n${it.contentSnippet || ''}\nURL: ${it.link}`).join('\n\n');

  const body = {
    model: OPENAI_MODEL,
    messages: [
      { role: 'system', content: 'You are a concise Japanese economic news summarizer.' },
      { role: 'user', content: prompt + '\n\n' + context }
    ],
    temperature: 0.2,
    max_tokens: 700
  };

  const { body: resBody } = await request('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const data = await resBody.json();
  const text = data?.choices?.[0]?.message?.content?.trim() || '';
  const sources = items.map(i => `・${i.source}: ${i.link}`).join('\n');
  return `${text}\n\n— Sources —\n${sources}`.slice(0, 4800);
}
