import type { APIRoute } from 'astro';

const routes = ['/', '/how-it-works/', '/for-ai/', '/waitlist/'];

export const GET: APIRoute = ({ site }) => {
  if (!site) {
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Sitemap requires SITE_URL at build time (approved production domain). -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n',
      { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
    );
  }
  const urls = routes
    .map((path) => `  <url><loc>${new URL(path, site).toString()}</loc></url>`)
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
