#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  SITE_URL,
  WHATSAPP_URL,
  GOOGLE_TAG_SNIPPET,
  FONT_PRECONNECT,
  escapeHtml,
  absoluteUrl,
  siteHeader,
  siteFooter,
  parseBlogPost,
} = require('./seo-shared.cjs');

const ROOT = path.resolve(__dirname, '..');
const BUNDLE_FILE = path.join(ROOT, 'assets', 'index-C5pFNE-_.js');
const SITEMAP_FILE = path.join(ROOT, 'sitemap.xml');
const BLOG_ROOT = path.join(ROOT, 'blog');
const DEFAULT_IMAGE = '/images/logos/seo-og.png';

function humanize(slug) {
  return slug
    .split('-')
    .map((part) => {
      const upper = part.toUpperCase();
      if (['CBSE', 'ICSE', 'IGCSE', 'IB', 'CAIE', 'NRI', 'SSLC', 'AI'].includes(upper)) return upper;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

function slugTokens(value) {
  return String(value)
    .toLowerCase()
    .replace(/class(\d+)/g, 'class-$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

function listImages(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listImages(fullPath);
    if (!/\.(png|jpe?g|webp|avif)$/i.test(entry.name)) return [];
    return `/${path.relative(ROOT, fullPath).replace(/\\/g, '/')}`;
  });
}

function bestImageForSlug(slug, images) {
  const tokens = new Set(slugTokens(slug));
  let best = { image: DEFAULT_IMAGE, score: 0 };

  for (const image of images) {
    const imageTokens = new Set(slugTokens(path.basename(image, path.extname(image))));
    let score = 0;
    for (const token of tokens) {
      if (imageTokens.has(token)) score += 1;
    }
    if (score > best.score) best = { image, score };
  }

  return best.score >= 2 ? best.image : DEFAULT_IMAGE;
}

function blogSlugsFromSitemap() {
  const sitemap = fs.readFileSync(SITEMAP_FILE, 'utf8');
  return [...sitemap.matchAll(/<loc>https:\/\/clapslearn\.com\/blog\/([^<]+)<\/loc>/g)]
    .map((match) => match[1].replace(/\/$/, ''))
    .filter(Boolean);
}

function blogMeta(slug, post, images) {
  const title = post.seoTitle || post.title || humanize(slug);
  const description =
    post.seoDescription || post.excerpt || `Read ${humanize(slug)} on the Claps Learn blog.`;
  const image = post.image || bestImageForSlug(slug, images);

  return {
    slug,
    title: `${title} | Claps Learn`,
    headline: title,
    description,
    url: `${SITE_URL}/blog/${slug}`,
    image: absoluteUrl(image),
    author: post.author || 'Claps Learn',
    publishedAt: post.publishedAt || '2026-03-25',
    readTime: post.readTime || '',
    category: post.category || 'study-tips',
  };
}

function renderInlineText(text) {
  return escapeHtml(text).replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_, label, href) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`
  );
}

function renderStructuredContent(blocks) {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'heading': {
          const level = block.level === 3 ? 3 : 2;
          const text = block.text || block.content || '';
          return `<h${level}>${escapeHtml(text)}</h${level}>`;
        }
        case 'text':
          return `<p>${renderInlineText(block.content || '')}</p>`;
        case 'list': {
          const tag = block.variant === 'ordered' ? 'ol' : 'ul';
          const items = (block.items || [])
            .map((item) => `<li>${renderInlineText(item)}</li>`)
            .join('');
          return `<${tag}>${items}</${tag}>`;
        }
        case 'callout':
          return `<aside class="article-callout"><strong>${escapeHtml(
            block.title || 'Note'
          )}</strong><p>${renderInlineText(block.content || '')}</p></aside>`;
        case 'cta':
          return `<aside class="article-cta"><p>${renderInlineText(
            block.content || block.description || ''
          )}</p><a class="btn btn-light btn-lg" href="${WHATSAPP_URL}" target="_blank" rel="noopener">${
            escapeHtml(block.buttonText || 'Chat on WhatsApp')
          }</a></aside>`;
        default:
          return '';
      }
    })
    .join('\n');
}

function blogPostingSchema(meta, wordCount) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${meta.url}#article`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': meta.url,
    },
    headline: meta.headline,
    description: meta.description,
    image: [meta.image],
    author: {
      '@type': 'Person',
      name: meta.author,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Claps Learn',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/images/logos/claps-logo.png`,
      },
    },
    datePublished: meta.publishedAt,
    dateModified: meta.publishedAt,
    inLanguage: 'en-IN',
    wordCount,
    url: meta.url,
  };
}

function renderBlogArticle(meta, post) {
  const intro = post.content ? `<p class="article-lead">${renderInlineText(post.content)}</p>` : '';
  const body = renderStructuredContent(post.structuredContent || []);
  const wordCount = `${intro} ${body}`.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const imagePath = post.image || DEFAULT_IMAGE;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
${GOOGLE_TAG_SNIPPET}
${FONT_PRECONNECT}
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>${escapeHtml(meta.title)}</title>
  <meta name="description" content="${escapeHtml(meta.description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${escapeHtml(meta.url)}" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${escapeHtml(meta.url)}" />
  <meta property="og:title" content="${escapeHtml(meta.title)}" />
  <meta property="og:description" content="${escapeHtml(meta.description)}" />
  <meta property="og:image" content="${escapeHtml(meta.image)}" />
  <meta property="og:site_name" content="Claps Learn" />
  <meta property="og:locale" content="en_IN" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:url" content="${escapeHtml(meta.url)}" />
  <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
  <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
  <meta name="twitter:image" content="${escapeHtml(meta.image)}" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <link rel="stylesheet" href="/assets/landing-pages.css" />
  <link rel="stylesheet" href="/assets/blog-pages.css" />
  <script type="application/ld+json">${JSON.stringify(blogPostingSchema(meta, wordCount))}</script>
</head>
<body>
  ${siteHeader('/blog/')}
  <main>
    <section class="section">
      <div class="container blog-article">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a><span>/</span><a href="/blog/">Blog</a><span>/</span><span>${escapeHtml(
            meta.headline
          )}</span>
        </nav>
        <h1>${escapeHtml(meta.headline)}</h1>
        <div class="article-meta">
          <span>By ${escapeHtml(meta.author)}</span>
          <span>${escapeHtml(meta.publishedAt)}</span>
          ${meta.readTime ? `<span>${escapeHtml(String(meta.readTime))}</span>` : ''}
        </div>
        <img class="article-hero-image" src="${escapeHtml(imagePath)}" alt="${escapeHtml(
    meta.headline
  )}" width="1200" height="675" loading="eager" fetchpriority="high" />
        ${intro}
        ${body}
        <div class="article-links">
          <a href="/blog/">← Back to blog</a>
          <a href="/tuition/">Find tuition pages</a>
          <a href="${WHATSAPP_URL}" target="_blank" rel="noopener">Book a free demo</a>
        </div>
      </div>
    </section>
  </main>
  ${siteFooter()}
</body>
</html>
`;
}

function renderBlogIndex(entries) {
  const cards = entries
    .map(
      (entry) => `<a class="blog-index-card" href="/blog/${escapeHtml(entry.slug)}">
        <h3>${escapeHtml(entry.headline)}</h3>
        <p>${escapeHtml(entry.description)}</p>
      </a>`
    )
    .join('\n');

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${SITE_URL}/blog/#webpage`,
    url: `${SITE_URL}/blog/`,
    name: 'Claps Learn Blog',
    description: 'Parent guides, board exam tips, online tuition comparisons and subject learning advice from Claps Learn.',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: entries.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_URL}/blog/${entry.slug}`,
        name: entry.headline,
      })),
    },
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
${GOOGLE_TAG_SNIPPET}
${FONT_PRECONNECT}
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>Claps Learn Blog | Online Tuition Guides for Parents</title>
  <meta name="description" content="Parent guides, board exam tips, online tuition comparisons and subject learning advice from Claps Learn." />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${SITE_URL}/blog/" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${SITE_URL}/blog/" />
  <meta property="og:title" content="Claps Learn Blog | Online Tuition Guides for Parents" />
  <meta property="og:description" content="Parent guides, board exam tips, online tuition comparisons and subject learning advice from Claps Learn." />
  <meta property="og:image" content="${absoluteUrl(DEFAULT_IMAGE)}" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <link rel="stylesheet" href="/assets/landing-pages.css" />
  <link rel="stylesheet" href="/assets/blog-pages.css" />
  <script type="application/ld+json">${JSON.stringify(schema)}</script>
</head>
<body>
  ${siteHeader('/blog/')}
  <main>
    <section class="hero">
      <div class="container">
        <div class="hero-content" style="max-width: 760px;">
          <span class="eyebrow-badge">Parent guides</span>
          <h1 class="hero-title">Claps Learn Blog</h1>
          <p class="hero-subtitle">Board exam tips, tuition comparisons, study strategies and parent advice for CBSE, ICSE, IGCSE, IB and Kerala State students.</p>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div class="blog-index-grid">
          ${cards}
        </div>
      </div>
    </section>
  </main>
  ${siteFooter()}
</body>
</html>
`;
}

function writeBlogPages() {
  const bundle = fs.readFileSync(BUNDLE_FILE, 'utf8');
  const images = [
    ...listImages(path.join(ROOT, 'images', 'blogsimages', 'optimized')),
    ...listImages(path.join(ROOT, 'images', 'banners')),
  ];
  const slugs = blogSlugsFromSitemap();
  const entries = [];

  fs.mkdirSync(BLOG_ROOT, { recursive: true });

  for (const slug of slugs) {
    const post = parseBlogPost(bundle, slug);
    if (!post) continue;
    const meta = blogMeta(slug, post, images);
    entries.push(meta);
    const directory = path.join(BLOG_ROOT, slug);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'index.html'), renderBlogArticle(meta, post));
  }

  fs.writeFileSync(path.join(BLOG_ROOT, 'index.html'), renderBlogIndex(entries));
  console.log(`Generated ${entries.length} static blog articles and blog index`);
}

writeBlogPages();
