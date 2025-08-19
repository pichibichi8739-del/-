import crypto from 'crypto';
import { kv } from '@vercel/kv';
import { fetchTopNews } from '../lib/news.js';
import { summarizeNews } from '../lib/summarize.js';

export const config = {
  api: { bodyParser: false },
};

const CHANNEL_SECRET = process.env.LINE_CHANNEL_SECRET;
const CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN;

function verifyLineSignature(signature, body) {
  const hmac = crypto.createHmac('sha256', CHANNEL_SECRET);
  hmac.update(body);
  const expected = hmac.digest('base64');
  return signature && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

async function readRawBody(req) {
  return await new Promise((resolve, reject) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', chunk => data += chunk);
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function reply(replyToken, messages) {
  await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CHANNEL_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({ replyToken, messages }),
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const rawBody = await readRawBody(req);
  const signature = req.headers['x-line-signature'];
  if (!verifyLineSignature(signature, rawBody)) {
    return res.status(401).send('Invalid signature');
  }

  const body = JSON.parse(rawBody || '{}');
  const events = body.events || [];

  for (const event of events) {
    try {
      if (event.type === 'message' && event.message?.type === 'text') {
        const text = (event.message.text || '').trim();
        const userId = event.source?.userId;

        if (/^(購読|subscribe)$/i.test(text)) {
          if (userId) await kv.sadd('subscribers', userId);
          await reply(event.replyToken, [{ type: 'text', text: '購読登録しました。毎朝7:00に配信します。解除は「解除」。' }]);
          continue;
        }
        if (/^(解除|停止|unsubscribe|stop)$/i.test(text)) {
          if (userId) await kv.srem('subscribers', userId);
          await reply(event.replyToken, [{ type: 'text', text: '購読を解除しました。再登録は「購読」。' }]);
          continue;
        }
        if (/^(今日|きょう|ニュース|要約)$/i.test(text)) {
          const items = await fetchTopNews();
          const summary = await summarizeNews(items);
          await reply(event.replyToken, [{ type: 'text', text: summary.slice(0, 4800) }]);
          continue;
        }
        await reply(event.replyToken, [{ type: 'text', text: '使い方:「購読」で登録、「解除」で停止。「今日」や「ニュース」で最新要約を表示。' }]);
      }
    } catch (e) {
      console.error('Event error', e);
    }
  }
  res.status(200).json({ ok: true });
}
