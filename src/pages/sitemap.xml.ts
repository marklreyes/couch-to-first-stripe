import type { APIContext } from 'astro';
import { getPosts, isoDate, lastModified, postPath } from '../lib/blog';

// Public pages from public/. Never list the brand guide or the success pages.
const staticPages = ['/', '/b2b.html', '/privacy.html'];

export async function GET({ site }: APIContext) {
  const posts = (await getPosts()).filter((post) => !post.data.draft);
  const entries: { path: string; lastmod?: string }[] = staticPages.map((path) => ({ path }));
  if (posts.length > 0) entries.push({ path: '/blog/' });
  for (const post of posts) {
    entries.push({ path: postPath(post), lastmod: isoDate(lastModified(post)) });
  }

  const urls = entries.map(({ path, lastmod }) => {
    const loc = new URL(path, site).href;
    return `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
