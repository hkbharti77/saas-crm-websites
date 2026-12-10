import fs from 'node:fs';
import path from 'node:path';
import { getRoutePolicy, SEO_ROUTE_POLICIES } from '../src/config/seoRouteRegistry.js';

function getHtmlFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  files.forEach((file) => {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getHtmlFiles(filePath, fileList);
    } else if (file.endsWith('.html')) {
      fileList.push(filePath);
    }
  });
  return fileList;
}

const allFiles = getHtmlFiles('dist');
console.log('🔍 Auditing total HTML files in dist:', allFiles.length);

let issues = 0;
const canonicals = new Set();
const titles = new Set();
const descriptions = new Set();
const sitemapXml = fs.existsSync('public/sitemap.xml') ? fs.readFileSync('public/sitemap.xml', 'utf8') : '';

for (const file of allFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const route = file.replace('dist', '').replace(/\\/g, '/').replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/';
  const policy = getRoutePolicy(route);

  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1] : null;

  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["'](.*?)["']/i) ||
    html.match(/<meta[^>]*content=["'](.*?)["'][^>]*name=["']description["']/i);
  const desc = descMatch ? descMatch[1] : null;

  const canonMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["'](.*?)["']/i);
  const canon = canonMatch ? canonMatch[1] : null;

  const rootStart = html.indexOf('<div id="root">');
  const rootEnd = html.indexOf('</body>');
  const rootLen = rootStart !== -1 && rootEnd !== -1 ? rootEnd - rootStart : 0;
  const isNoindex = /<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html);

  if (policy.isPolicyExcluded) {
    if (!isNoindex) {
      console.error(`❌ Policy-excluded route ${route} is missing required noindex meta tag`);
      issues++;
    }
    if (!policy.includeInSitemap && sitemapXml.includes(`https://www.gyanvaniai.com${route}<`)) {
      console.error(`❌ Policy-excluded route ${route} leaked into sitemap.xml`);
      issues++;
    }
    continue;
  }

  const expectedCanon = 'https://www.gyanvaniai.com' + (route === '/' ? '/' : route);

  if (!title || title.includes('Loading')) {
    console.error(`❌ Title issue on ${route}:`, title);
    issues++;
  }
  if (!desc) {
    console.error(`❌ Missing description on ${route}`);
    issues++;
  }
  if (canon !== expectedCanon) {
    console.error(`❌ Canonical mismatch on ${route}: Found "${canon}", Expected "${expectedCanon}"`);
    issues++;
  }
  if (rootLen < 200) {
    console.error(`❌ Root content empty/too short on ${route} (${rootLen} chars)`);
    issues++;
  }
  if (isNoindex) {
    console.error(`❌ Unexpected noindex on ${route}`);
    issues++;
  }

  if (canon) canonicals.add(canon);
  if (title) titles.add(title);
  if (desc) descriptions.add(desc);
}

for (const [excludedRoute, policy] of Object.entries(SEO_ROUTE_POLICIES)) {
  if (!policy.includeInSitemap && sitemapXml.includes(`https://www.gyanvaniai.com${excludedRoute}<`)) {
    console.error(`❌ Excluded policy route ${excludedRoute} must not appear in sitemap.xml`);
    issues++;
  }
}

console.log('----------------------------------------------------');
console.log(`✅ Total Pages Checked: ${allFiles.length}`);
console.log(`✅ Unique Self-Canonical URLs: ${canonicals.size} / ${allFiles.length}`);
console.log(`✅ Unique Page Titles: ${titles.size} / ${allFiles.length}`);
console.log(`✅ Unique Descriptions: ${descriptions.size} / ${allFiles.length}`);
console.log(`🏁 Total Audit Issues: ${issues}`);
console.log('----------------------------------------------------');

if (issues > 0) {
  process.exit(1);
}
