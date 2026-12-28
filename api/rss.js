import {
  SITE_ORIGIN,
  escapeXml,
  stripHtml,
  toRfc822,
  fetchPublishedCmsPosts,
  getLastGoodFeed,
  setLastGoodFeed,
  CmsFetchError,
} from './_cms.js';

const CACHE_KEY = 'blog-rss-xml';
const CONTENT_TYPE = 'application/rss+xml; charset=utf-8';

export function buildRssXml(posts = []) {
  let latestTimestampMs = null;

  const items = posts.map((post) => {
    const link = escapeXml(post._canonicalUrl);
    const title = escapeXml(post.seoTitle || post.title || 'Untitled');
    const rawDesc = (post.seoDescription || post.excerpt || stripHtml(post.content || '')).slice(0, 300);
    const description = escapeXml(rawDesc);

    const dateSource = post.publishedAt || post.createdAt || post.updatedAt || post.date;
    const pubDate = toRfc822(dateSource);
    if (pubDate) {
      const ms = new Date(pubDate).getTime();
      if (!Number.isNaN(ms) && (latestTimestampMs === null || ms > latestTimestampMs)) {
        latestTimestampMs = ms;
      }
    }

    const pubDateTag = pubDate ? `\n      <pubDate>${pubDate}</pubDate>` : '';

    return `    <item>\n      <title>${title}</title>\n      <link>${link}</link>\n      <description>${description}</description>${pubDateTag}\n      <guid isPermaLink="true">${link}</guid>\n    </item>`;
  });

  const lastBuildDate =
    latestTimestampMs !== null ? new Date(latestTimestampMs).toUTCString() : new Date().toUTCString();
  const itemsBlock = items.length ? `\n${items.join('\n')}` : '';

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>Gyan VaniAi Blog - AI CRM &amp; Automation Insights</title>\n    <link>${SITE_ORIGIN}/blog</link>\n    <description>Latest insights on AI CRM, WhatsApp Coexistence, RAG pipelines, and enterprise automation from Gyan VaniAi.</description>\n    <language>en-us</language>\n    <lastBuildDate>${lastBuildDate}</lastBuildDate>\n    <atom:link href="${SITE_ORIGIN}/rss.xml" rel="self" type="application/rss+xml" />${itemsBlock}\n  </channel>\n</rss>`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return res.status(405).send('Method not allowed');
  }

  try {
    const { posts } = await fetchPublishedCmsPosts();
    const xml = buildRssXml(posts);
    setLastGoodFeed(CACHE_KEY, xml, CONTENT_TYPE);

    res.setHeader('Content-Type', CONTENT_TYPE);
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    res.setHeader('X-Feed-Cache', 'FRESH');
    return res.status(200).send(xml);
  } catch (err) {
    const errorCode = err instanceof CmsFetchError ? err.code : 'CMS_ERROR';
    const status = err instanceof CmsFetchError ? err.httpStatus : 502;
    console.error('rss upstream failure:', errorCode);

    const stale = getLastGoodFeed(CACHE_KEY);
    if (stale) {
      res.setHeader('Content-Type', stale.contentType);
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      res.setHeader('X-Feed-Cache', 'STALE');
      return res.status(200).send(stale.xml);
    }

    res.setHeader('Content-Type', CONTENT_TYPE);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(status).send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<error>\n  <code>${escapeXml(errorCode)}</code>\n  <message>RSS feed is temporarily unavailable.</message>\n  <site>${escapeXml(SITE_ORIGIN)}</site>\n</error>`
    );
  }
}
