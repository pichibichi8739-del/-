import { kv } from '@vercel/kv';
import { fetchTopNews } from '../lib/news.js';
import { summarizeNews } from '../lib/summarize.js';

const CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN;

async function push(userId, text) {
  await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CHANNEL_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({ to: userId, messages: [{ type: 'text', text }] }),
  });
}

export default async function handler(req, res) {
  try {
    const items = await fetchTopNews();
    const summary = await summarizeNews(items);
    const users = await kv.smembers('subscribers');
    if (users && users.length) {
      await Promise.all(users.map(uid => push(uid, summary.slice(0, 4800))));
    }
    res.status(200).json({ ok: true, sent: users?.length || 0 });
  } catch (e) {
    console.error('Cron error', e);
    res.status(500).json({ ok: false, error: e.message });
  }
}
