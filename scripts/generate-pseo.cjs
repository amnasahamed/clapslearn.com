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
const DATA_FILE = path.join(__dirname, 'pseo-pages.json');
const SITEMAP_FILE = path.join(ROOT, 'sitemap.xml');
const LASTMOD = '2026-07-11';

const pages = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const pageBySlug = new Map(pages.map((page) => [page.slug, page]));

const BLOG_BY_TOPIC = {
  cbse: 'cbse-class10-maths-95-plus-guide',
  icse: 'icse-class10-maths-50-questions',
  igcse: 'igcse-maths-astar',
  ib: 'ib-math-ai-vs-aa',
  kerala: 'online-tuition-platforms-kerala-classes-1-12',
  nri: 'online-tuition-for-nri-students',
  maths: 's01-why-math-hard',
  science: 'cbse-class9-science-physics-mastery',
  tutor: 'how-to-find-good-online-tutor',
};

function heroH1(page) {
  if (page.keyword.toLowerCase().includes(page.location.toLowerCase())) {
    return page.keyword;
  }
  return `${page.keyword} for ${page.location}`;
}

function secondaryCta(page) {
  if (page.slug.includes('kerala')) {
    return { href: '/tuition/', label: 'Browse All Tuition Pages' };
  }
  const related = page.related?.[0];
  if (related && pageBySlug.has(related)) {
    const match = pageBySlug.get(related);
    return { href: `/${related}/`, label: `Explore ${match.keyword}` };
  }
  return { href: '/tuition/', label: 'Browse Tuition Pages' };
}

function relatedBlogLink(page) {
  const slug = Object.entries(BLOG_BY_TOPIC).find(([token]) => page.slug.includes(token))?.[1];
  if (!slug) return '';
  const label = slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return `<a class="related-card" href="/blog/${slug}"><span>Related blog guide</span><small>${escapeHtml(
    label
  )}</small></a>`;
}

function canonical(slug) {
  return `${SITE_URL}/${slug}/`;
}

function relatedLinks(page) {
  return page.related
    .map((slug) => pageBySlug.get(slug))
    .filter(Boolean)
    .map(
      (related) =>
        `<a class="related-card" href="/${related.slug}/"><span>${escapeHtml(
          related.keyword
        )}</span><small>${escapeHtml(related.location)}</small></a>`
    )
    .join('\n');
}

function faqItems(page) {
  return [
    {
      question: `Is Claps Learn good for ${page.keyword}?`,
      answer: `Yes. Claps Learn offers personal 1-on-1 online tuition for ${page.audience}, with tutors matched by subject, syllabus and learning pace.`,
    },
    {
      question: `Which boards are covered for ${page.location}?`,
      answer: `We support ${page.boardFocus}. Students can learn Mathematics, Science, English, languages and other school subjects based on their grade.`,
    },
    {
      question: 'How does the free demo class work?',
      answer:
        "The demo helps us understand the student's syllabus, current level and goals. After that, we suggest a tutor and class plan before you continue.",
    },
    {
      question: 'Can class timings be flexible?',
      answer:
        'Yes. Classes can be scheduled after school, on weekends or around exam preparation needs, depending on tutor availability.',
    },
  ];
}

function schemaFor(page) {
  const faqs = faqItems(page);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${canonical(page.slug)}#webpage`,
      url: canonical(page.slug),
      name: page.title,
      description: page.description,
      inLanguage: 'en-IN',
      isPartOf: {
        '@type': 'WebSite',
        name: 'Claps Learn',
        url: `${SITE_URL}/`,
      },
      provider: {
        '@type': 'EducationalOrganization',
        name: 'Claps Learn',
        url: `${SITE_URL}/`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      '@id': `${canonical(page.slug)}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Tuition Pages',
          item: `${SITE_URL}/tuition/`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: page.keyword,
          item: canonical(page.slug),
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${canonical(page.slug)}#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ];
}

function renderFaq(page) {
  return faqItems(page)
    .map(
      (faq) => `<div class="faq-item">
        <button class="faq-question" type="button">
          <span>${escapeHtml(faq.question)}</span>
          <span class="faq-icon">+</span>
        </button>
        <div class="faq-answer">
          <p>${escapeHtml(faq.answer)}</p>
        </div>
      </div>`
    )
    .join('\n');
}

function renderPage(page) {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const keyword = escapeHtml(page.keyword);
  const location = escapeHtml(page.location);
  const audience = escapeHtml(page.audience);
  const boardFocus = escapeHtml(page.boardFocus);
  const angle = escapeHtml(page.angle);
  const localContext = escapeHtml(page.localContext);
  const cta = escapeHtml(page.cta);
  const h1 = escapeHtml(heroH1(page));
  const secondary = secondaryCta(page);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
${GOOGLE_TAG_SNIPPET}
${FONT_PRECONNECT}
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>${title}</title>
  <meta name="title" content="${title}" />
  <meta name="description" content="${description}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${canonical(page.slug)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonical(page.slug)}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${SITE_URL}/images/logos/seo-og.png" />
  <meta property="og:site_name" content="Claps Learn" />
  <meta property="og:locale" content="en_IN" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${SITE_URL}/images/logos/seo-og.png" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <link rel="stylesheet" href="/assets/landing-pages.css" />
  <script type="application/ld+json">${JSON.stringify(schemaFor(page))}</script>
</head>
<body>
  ${siteHeader('/tuition/')}
  <main>
    <section class="hero pseo-hero">
      <div class="container hero-grid">
        <div class="hero-content">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a><span>/</span><a href="/tuition/">Tuition Pages</a><span>/</span><span>${keyword}</span>
          </nav>
          <span class="eyebrow-badge">1-on-1 Online Tuition</span>
          <h1 class="hero-title">${h1}</h1>
          <p class="hero-subtitle">${description}</p>
          <div class="hero-bullet-list">
            <div class="hero-bullet-item"><span>&#10003;</span> Personal tutor matching for ${audience}</div>
            <div class="hero-bullet-item"><span>&#10003;</span> Coverage for ${boardFocus}</div>
            <div class="hero-bullet-item"><span>&#10003;</span> Flexible scheduling, progress updates and demo class</div>
          </div>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="${WHATSAPP_URL}" target="_blank" rel="noopener">${cta}</a>
            <a class="btn btn-secondary btn-lg" href="${secondary.href}">${escapeHtml(secondary.label)}</a>
          </div>
        </div>
        <div class="hero-media">
          <img src="${escapeHtml(page.heroImage)}" alt="${keyword}" width="640" height="480" loading="lazy" decoding="async" />
        </div>
      </div>
    </section>

    <section class="stats" aria-label="Claps Learn outcomes">
      <div class="container stats-grid">
        <div class="stat-card"><p class="stat-value">15,000+</p><p class="stat-label">Successful Students</p></div>
        <div class="stat-card"><p class="stat-value">2,500+</p><p class="stat-label">Expert Tutors</p></div>
        <div class="stat-card"><p class="stat-value">30+</p><p class="stat-label">Countries Served</p></div>
        <div class="stat-card"><p class="stat-value">4.9/5</p><p class="stat-label">Average Parent Rating</p></div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <span class="section-eyebrow">Why parents choose it</span>
          <h2 class="section-title">Built for ${keyword}</h2>
          <p class="section-desc">${localContext}</p>
        </div>
        <div class="grid-3">
          <article class="card">
            <div class="card-icon">&#9673;</div>
            <h3 class="card-title">Individual attention</h3>
            <p class="card-desc">Every class is focused on one student, so the tutor can slow down, revise or move ahead based on real understanding.</p>
          </article>
          <article class="card">
            <div class="card-icon">&#9636;</div>
            <h3 class="card-title">Syllabus aligned</h3>
            <p class="card-desc">Classes follow school chapters, exam priorities and board patterns instead of generic worksheets.</p>
          </article>
          <article class="card">
            <div class="card-icon">&#8599;</div>
            <h3 class="card-title">Visible progress</h3>
            <p class="card-desc">Parents get feedback on attendance, homework, weak areas and revision priorities after classes.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-light">
      <div class="container split-section">
        <div>
          <span class="section-eyebrow">Learning plan</span>
          <h2 class="section-title">A practical plan for ${location}</h2>
          <p>${angle}. The first demo class helps identify the student's current level, recent test performance and the best tutor fit.</p>
          <ul class="check-list">
            <li>Chapter-wise explanation and doubt clearing</li>
            <li>School homework and test preparation support</li>
            <li>Exam revision plans for term and board exams</li>
            <li>Parent updates after important milestones</li>
          </ul>
          <a class="btn btn-primary btn-lg" href="${WHATSAPP_URL}" target="_blank" rel="noopener">Get Tutor Match</a>
        </div>
        <div class="highlight-panel">
          <h3>Subjects commonly supported</h3>
          <p>Mathematics, Physics, Chemistry, Biology, English, Hindi, Malayalam, Computer Science, Economics, Accountancy and more based on grade and board.</p>
          <h3>Classes</h3>
          <p>Class 1 to Class 12, including foundation, middle school, high school and senior secondary support.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <span class="section-eyebrow">FAQs</span>
          <h2 class="section-title">Questions about ${keyword}</h2>
        </div>
        <div class="faq-list">
          ${renderFaq(page)}
        </div>
      </div>
    </section>

    <section class="section section-light">
      <div class="container">
        <div class="section-header">
          <span class="section-eyebrow">Related searches</span>
          <h2 class="section-title">Explore more Claps Learn pages</h2>
        </div>
        <div class="related-grid">
          ${relatedLinks(page)}
          ${relatedBlogLink(page)}
          <a class="related-card" href="/tuition/"><span>All tuition pages</span><small>Browse the full directory</small></a>
        </div>
      </div>
    </section>

    <section class="section cta-section">
      <div class="container cta-inner">
        <h2>Start with a free demo class</h2>
        <p>Tell us the student's class, board and subject. We'll suggest the right tutor and a learning plan.</p>
        <a class="btn btn-light btn-lg" href="${WHATSAPP_URL}" target="_blank" rel="noopener">${cta}</a>
      </div>
    </section>
  </main>

  ${siteFooter()}

  <script>
    document.querySelectorAll('.faq-question').forEach((button) => {
      button.addEventListener('click', () => {
        const item = button.closest('.faq-item');
        item.classList.toggle('active');
      });
    });
  </script>
</body>
</html>
`;
}

function pageCategory(page) {
  const slug = page.slug;
  if (slug.includes('class-') || slug.includes('sslc') || slug.includes('plus-two')) return 'Class, Board and Subject';
  if (slug.includes('tutor') || slug.includes('needs') || slug.includes('find-good')) return 'Parent Decision';
  if (slug.includes('kochi') || slug.includes('kozhikode') || slug.includes('trivandrum') || slug.includes('kannur') || slug.includes('malappuram') || slug.includes('thrissur') || slug.includes('kerala')) return 'Kerala and City';
  if (slug.includes('nri') || slug.includes('india')) return 'India and NRI';
  return 'Tuition Services';
}

function renderHubPage() {
  const grouped = pages.reduce((groups, page) => {
    const category = pageCategory(page);
    groups[category] = groups[category] || [];
    groups[category].push(page);
    return groups;
  }, {});

  const groupsHtml = Object.entries(grouped)
    .map(([category, categoryPages]) => `<section class="section">
      <div class="container">
        <div class="section-header">
          <span class="section-eyebrow">${escapeHtml(category)}</span>
          <h2 class="section-title">${escapeHtml(category)} Tuition Searches</h2>
        </div>
        <div class="related-grid">
          ${categoryPages
            .map((page) => `<a class="related-card" href="/${page.slug}/"><span>${escapeHtml(page.keyword)}</span><small>${escapeHtml(page.description)}</small></a>`)
            .join('\n')}
        </div>
      </div>
    </section>`)
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
${GOOGLE_TAG_SNIPPET}
${FONT_PRECONNECT}
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>Online Tuition Pages by Class, Board, Subject and City | Claps Learn</title>
  <meta name="description" content="Explore Claps Learn online tuition pages by class, board, subject, city and parent need. Find 1-on-1 tutors for school students." />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${SITE_URL}/tuition/" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <link rel="stylesheet" href="/assets/landing-pages.css" />
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${SITE_URL}/tuition/#webpage`,
    url: `${SITE_URL}/tuition/`,
    name: 'Online Tuition Pages by Class, Board, Subject and City',
    description: 'A parent-friendly directory of Claps Learn online tuition pages.',
    mainEntity: pages.map((page) => ({
      '@type': 'WebPage',
      name: page.keyword,
      url: canonical(page.slug),
      description: page.description,
    })),
  })}</script>
</head>
<body>
  ${siteHeader('/tuition/')}
  <main>
    <section class="hero">
      <div class="container">
        <div class="hero-content" style="max-width: 760px;">
          <span class="eyebrow-badge">Find the right tutor search</span>
          <h1 class="hero-title">Online tuition by class, board, subject and city</h1>
          <p class="hero-subtitle">Use this directory to find Claps Learn 1-on-1 online tuition pages for Indian parents, Kerala families, NRI students, board exams and subject support.</p>
        </div>
      </div>
    </section>
    ${groupsHtml}
  </main>
  ${siteFooter()}
</body>
</html>
`;
}

function writePages() {
  for (const page of pages) {
    const directory = path.join(ROOT, page.slug);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'index.html'), renderPage(page));
  }

  const hubDirectory = path.join(ROOT, 'tuition');
  fs.mkdirSync(hubDirectory, { recursive: true });
  fs.writeFileSync(path.join(hubDirectory, 'index.html'), renderHubPage());
}

function pseoSitemapEntries() {
  return [
    `<url>
  <loc>${SITE_URL}/tuition/</loc>
  <lastmod>${LASTMOD}</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.9</priority>
</url>`,
    ...pages
    .map(
      (page) => `<url>
  <loc>${canonical(page.slug)}</loc>
  <lastmod>${LASTMOD}</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.9</priority>
</url>`
    ),
  ].join('\n');
}

function updateSitemap() {
  let sitemap = fs.readFileSync(SITEMAP_FILE, 'utf8');
  sitemap = sitemap.replace(new RegExp(`<url>\\s*<loc>${SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\/tuition\\/<\\/loc>[\\s\\S]*?<\\/url>\\s*`, 'g'), '');

  for (const page of pages) {
    const loc = canonical(page.slug).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const block = new RegExp(`<url>\\s*<loc>${loc}<\\/loc>[\\s\\S]*?<\\/url>\\s*`, 'g');
    sitemap = sitemap.replace(block, '');
  }

  sitemap = sitemap.replace(/\s*<\/urlset>\s*$/, `\n${pseoSitemapEntries()}\n</urlset>\n`);
  fs.writeFileSync(SITEMAP_FILE, sitemap);
}

writePages();
updateSitemap();
console.log(`Generated ${pages.length} pSEO pages and updated sitemap.xml`);
