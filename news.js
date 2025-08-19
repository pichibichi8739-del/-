import Parser from 'rss-parser';

const parser = new Parser();
const DEFAULT_FEEDS = (process.env.NEWS_RSS_FEEDS || '').split(',').map(s => s.trim()).filter(Boolean);

export async function fetchTopNews(limit = 6) {
  const feeds = DEFAULT_FEEDS.length ? DEFAULT_FEEDS : [
    'https://www.nhk.or.jp/rss/news/cat4.xml',
    'https://news.yahoo.co.jp/rss/topics/business.xml',
  ];

  const items = [];
  for (const url of feeds) {
    try {
      const feed = await parser.parseURL(url);
      for (const entry of feed.items || []) {
        items.push({
          source: (feed.title || '').replace(/\s*RSS.*/i, '') || url,
          title: entry.title || '',
          link: entry.link || '',
          isoDate: entry.isoDate || entry.pubDate || null,
          contentSnippet: entry.contentSnippet || entry.content || '',
        });
      }
    } catch (e) {
      console.error('RSS error', url, e.message);
    }
  }
  items.sort((a, b) => new Date(b.isoDate || 0) - new Date(a.isoDate || 0));
  return items.slice(0, limit);
}
