import {
  SITE_ORIGIN,
  escapeXml,
  toIsoDateOnly,
  sanitizeFeedImageUrl,
  fetchPublishedCmsPosts,
  getLastGoodFeed,
  setLastGoodFeed,
  CmsFetchError,
} from './_cms.js';

const CACHE_KEY = 'blog-sitemap-xml';
const CONTENT_TYPE = 'application/xml; charset=utf-8';

export function buildBlogSitemapXml(posts = []) {
  const urls = posts.map((post) => {
    const loc = escapeXml(post._canonicalUrl);
    const lastmod = toIsoDateOnly(post.updatedAt || post.publishedAt || post.createdAt || post.date);
    const priority = post.isFeatured || post.featured ? '0.9' : '0.8';
    const image = sanitizeFeedImageUrl(post.imageUrl || post.featuredImage || post.image || post.thumbnail || post.coverImage);
    const title = post.title || 'Blog Post';

    const lastmodTag = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';
    const imageTag = image
      ? `\n    <image:image>\n      <image:loc>${escapeXml(image)}</image:loc>\n      <image:title>${escapeXml(title)}</image:title>\n    </image:image>`
      : '';

    return `  <url>\n    <loc>${loc}</loc>${lastmodTag}\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>${imageTag}\n  </url>`;
  });

  const body = urls.length ? `\n${urls.join('\n')}\n` : '\n';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${body}</urlset>`;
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
    const xml = buildBlogSitemapXml(posts);
    setLastGoodFeed(CACHE_KEY, xml, CONTENT_TYPE);

    res.setHeader('Content-Type', CONTENT_TYPE);
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('X-Feed-Cache', 'FRESH');
    return res.status(200).send(xml);
  } catch (err) {
    const errorCode = err instanceof CmsFetchError ? err.code : 'CMS_ERROR';
    const status = err instanceof CmsFetchError ? err.httpStatus : 502;
    console.error('blog-sitemap upstream failure:', errorCode);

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
      `<?xml version="1.0" encoding="UTF-8"?>\n<error>\n  <code>${escapeXml(errorCode)}</code>\n  <message>Blog sitemap is temporarily unavailable.</message>\n  <site>${escapeXml(SITE_ORIGIN)}</site>\n</error>`
    );
  }
}
