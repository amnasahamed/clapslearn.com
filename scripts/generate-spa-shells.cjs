#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  SITE_URL,
  WHATSAPP_URL,
  GOOGLE_TAG_SNIPPET,
  FONT_PRECONNECT,
  escapeHtml,
  siteHeader,
  siteFooter,
} = require('./seo-shared.cjs');

const ROOT = path.resolve(__dirname, '..');
const ROUTES_FILE = path.join(__dirname, 'spa-routes.json');
const SITEMAP_FILE = path.join(ROOT, 'sitemap.xml');
const LASTMOD = '2026-07-11';

const routes = JSON.parse(fs.readFileSync(ROUTES_FILE, 'utf8'));

function canonicalFor(route) {
  return route.trailingSlash ? `${SITE_URL}/${route.slug}/` : `${SITE_URL}/${route.slug}`;
}

function renderRoute(route) {
  const title = escapeHtml(route.title);
  const description = escapeHtml(route.description);
  const url = escapeHtml(canonicalFor(route));
  const highlights = route.highlights
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('\n');

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${canonicalFor(route)}#webpage`,
    url: canonicalFor(route),
    name: route.title,
    description: route.description,
    inLanguage: 'en-IN',
    isPartOf: {
      '@type': 'WebSite',
      name: 'Claps Learn',
      url: `${SITE_URL}/`,
    },
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
${GOOGLE_TAG_SNIPPET}
${FONT_PRECONNECT}
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${SITE_URL}/images/logos/seo-og.png" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <link rel="stylesheet" href="/assets/landing-pages.css" />
  <script type="application/ld+json">${JSON.stringify(schema)}</script>
</head>
<body>
  ${siteHeader(`/${route.slug}${route.trailingSlash ? '/' : ''}`)}
  <main>
    <section class="hero">
      <div class="container">
        <div class="hero-content" style="max-width: 760px;">
          <span class="eyebrow-badge">Claps Learn</span>
          <h1 class="hero-title">${escapeHtml(route.h1)}</h1>
          <p class="hero-subtitle">${escapeHtml(route.summary)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="${WHATSAPP_URL}" target="_blank" rel="noopener">Book Free Demo</a>
            <a class="btn btn-secondary btn-lg" href="/tuition/">Browse Tuition Pages</a>
          </div>
        </div>
      </div>
    </section>
    <section class="section section-light">
      <div class="container split-section">
        <div>
          <span class="section-eyebrow">Why families choose us</span>
          <h2 class="section-title">What you can expect</h2>
          <ul class="check-list">
            ${highlights}
          </ul>
        </div>
        <div class="highlight-panel">
          <h3>Explore more</h3>
          <p><a href="/tuition/">Browse tuition pages by class, board and city</a></p>
          <p><a href="/blog/">Read parent guides and exam tips</a></p>
          <p><a href="/individual-tuition/">Learn about 1-on-1 tuition</a></p>
        </div>
      </div>
    </section>
  </main>
  ${siteFooter()}
</body>
</html>
`;
}

function writeRoutes() {
  for (const route of routes) {
    const directory = path.join(ROOT, route.slug);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'index.html'), renderRoute(route));
  }
}

function removeSitemapLoc(sitemap, loc) {
  const escaped = loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return sitemap.replace(new RegExp(`<url>\\s*<loc>${escaped}<\\/loc>[\\s\\S]*?<\\/url>\\s*`, 'g'), '');
}

function updateSitemap() {
  let sitemap = fs.readFileSync(SITEMAP_FILE, 'utf8');

  for (const route of routes) {
    const withSlash = `${SITE_URL}/${route.slug}/`;
    const withoutSlash = `${SITE_URL}/${route.slug}`;
    sitemap = removeSitemapLoc(sitemap, withSlash);
    sitemap = removeSitemapLoc(sitemap, withoutSlash);
  }

  const entries = routes
    .map(
      (route) => `<url>
  <loc>${canonicalFor(route)}</loc>
  <lastmod>${LASTMOD}</lastmod>
  <changefreq>monthly</changefreq>
  <priority>0.8</priority>
</url>`
    )
    .join('\n');

  sitemap = sitemap.replace(/\s*<\/urlset>\s*$/, `\n${entries}\n</urlset>\n`);
  fs.writeFileSync(SITEMAP_FILE, sitemap);
}

writeRoutes();
updateSitemap();
console.log(`Generated ${routes.length} SPA route shells and updated sitemap.xml`);
