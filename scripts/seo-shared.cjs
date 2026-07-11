#!/usr/bin/env node
const SITE_URL = 'https://clapslearn.com';
const WHATSAPP_URL =
  'https://wa.me/917994141033?text=Hello!%20I%27m%20interested%20in%20joining%20CLAPS%20tuition.%20%F0%9F%93%9A';

const GOOGLE_TAG_SNIPPET = `  <!-- Google tag (gtag.js) -->
  <script async defer src="https://www.googletagmanager.com/gtag/js?id=G-T1RCVLNHVW"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());

    gtag('config', 'G-T1RCVLNHVW');
  </script>
`;

const FONT_PRECONNECT = `  <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
  <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
  <link rel="preconnect" href="https://fonts.googleapis.com" crossorigin />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
`;

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function absoluteUrl(pathname) {
  if (/^https?:\/\//.test(pathname)) return pathname;
  return `${SITE_URL}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

function siteHeader(active = '') {
  const link = (href, label) =>
    `<a href="${href}" class="nav-link${active === href ? ' active' : ''}">${label}</a>`;
  return `<header class="site-header">
    <div class="container navbar">
      <a href="/" class="logo">
        <img src="/images/logos/claps-logo.png" alt="Claps Learn Logo" class="logo-icon" width="40" height="40" loading="eager">
        <span>CLAPS Learn</span>
      </a>
      <nav class="nav-links" aria-label="Primary navigation">
        ${link('/', 'Home')}
        ${link('/about-us/', 'About Us')}
        ${link('/individual-tuition/', 'Individual Tuition')}
        ${link('/tuition/', 'Tuition Pages')}
        ${link('/blog/', 'Blog')}
      </nav>
      <div class="nav-actions">
        <a href="tel:+917994141033" class="nav-link">+91 799 414 1033</a>
        <a href="${WHATSAPP_URL}" target="_blank" rel="noopener" class="btn btn-primary">Book Free Demo</a>
      </div>
    </div>
  </header>`;
}

function siteFooter() {
  return `<footer class="site-footer">
    <div class="container footer-bottom">
      <p>&copy; 2026 Claps Learn. All rights reserved.</p>
      <p><a href="/tuition/">Browse tuition pages</a> · <a href="/blog/">Read the blog</a></p>
    </div>
  </footer>
  <a href="${WHATSAPP_URL}" class="floating-whatsapp" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">&#9742;</a>`;
}

function findMatchingBrace(source, start) {
  let depth = 0;
  let quote = null;
  let escaped = false;

  for (let index = start; index < source.length; index += 1) {
    const char = source[index];

    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }

    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }

  return -1;
}

function objectSourceForSlug(bundle, slug) {
  const marker = `slug:"${slug}"`;
  const markerIndex = bundle.indexOf(marker);
  if (markerIndex === -1) return '';

  const objectStart = bundle.lastIndexOf('{', markerIndex);
  if (objectStart === -1) return '';

  const objectEnd = findMatchingBrace(bundle, objectStart);
  if (objectEnd === -1) return '';

  return bundle.slice(objectStart, objectEnd + 1);
}

function parseBlogPost(bundle, slug) {
  const source = objectSourceForSlug(bundle, slug);
  if (!source) return null;
  try {
    return new Function(`return ${source}`)();
  } catch {
    return null;
  }
}

module.exports = {
  SITE_URL,
  WHATSAPP_URL,
  GOOGLE_TAG_SNIPPET,
  FONT_PRECONNECT,
  escapeHtml,
  absoluteUrl,
  siteHeader,
  siteFooter,
  parseBlogPost,
};
