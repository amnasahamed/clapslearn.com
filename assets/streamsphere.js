/* StreamSphere – App logic (data in streamsphere-data.js) */

const STEPS = ['welcome', 'grade', 'interests', 'skills', 'personality', 'results', 'careers', 'guidance'];
const TOTAL_STEPS = STEPS.length;

const state = {
  step: 0,
  grade: null,
  interests: new Set(),
  skills: new Set(),
  personality: {},
  personalityIndex: 0,
  recommendations: null,
  careerFilter: 'all',
  careerSearch: '',
};

function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

const STREAM_ICONS = {
  pcm: '/images/streamsphere/icon-pcm.svg',
  pcb: '/images/streamsphere/icon-pcb.svg',
  commerce: '/images/streamsphere/icon-commerce.svg',
  arts: '/images/streamsphere/icon-arts.svg',
  vocational: '/images/streamsphere/icon-vocational.svg',
};

function streamIcon(id, alt, className = 'ss-stream-icon') {
  const src = STREAM_ICONS[id];
  return src
    ? `<img src="${src}" alt="${alt}" class="${className}" width="48" height="48" loading="lazy" />`
    : `<span class="ss-result-icon">${STREAMS[id]?.icon || '✨'}</span>`;
}

function calculateScores(selectedInterests, selectedSkills, personalityAnswers) {
  const scores = { pcm: 0, pcb: 0, commerce: 0, arts: 0, vocational: 0 };

  const applyWeights = (weights) => {
    Object.entries(weights || {}).forEach(([stream, w]) => {
      if (scores[stream] !== undefined) scores[stream] += w;
    });
  };

  selectedInterests.forEach((id) => {
    const item = INTERESTS.find((i) => i.id === id);
    if (item) applyWeights(item.weights);
  });

  selectedSkills.forEach((id) => {
    const item = SKILL_OPTIONS.find((s) => s.id === id);
    if (item) applyWeights(item.weights);
  });

  personalityAnswers.forEach(({ questionId, value }) => {
    const q = PERSONALITY_QUESTIONS.find((p) => p.id === questionId);
    const opt = q?.options.find((o) => o.value === value);
    if (opt) applyWeights(opt.weights);
  });

  return scores;
}

function getRecommendations() {
  const personalityAnswers = Object.entries(state.personality).map(([questionId, value]) => ({ questionId, value }));
  const scores = calculateScores([...state.interests], [...state.skills], personalityAnswers);
  const sorted = Object.entries(scores).sort(([, a], [, b]) => b - a).filter(([, s]) => s > 0);
  const maxScore = sorted[0]?.[1] || 1;

  const primary = sorted[0]?.[0] || 'pcm';
  const streams = [STREAMS[primary]];
  sorted.slice(1, 3).forEach(([id, score]) => {
    if (score >= maxScore * 0.55) streams.push(STREAMS[id]);
  });

  const careerIds = new Set();
  streams.forEach((s) => s.careers.forEach((id) => careerIds.add(id)));

  // Boost careers matching selected interests
  const interestBoost = new Set();
  [...state.interests].forEach((intId) => {
    const interest = INTERESTS.find((i) => i.id === intId);
    if (!interest) return;
    Object.keys(STREAMS).forEach((streamId) => {
      if (interest.weights[streamId]) {
        STREAMS[streamId].careers.forEach((c) => interestBoost.add(c));
      }
    });
  });

  const careers = [...careerIds]
    .map((id) => ({ id, boost: interestBoost.has(id), ...CAREERS[id] }))
    .filter((c) => c.title)
    .sort((a, b) => (b.boost ? 1 : 0) - (a.boost ? 1 : 0));

  return {
    scores, sorted, streams, careers, primary: STREAMS[primary],
    strengths: deriveStrengths(personalityAnswers),
    profile: buildProfileSummary(),
    interestLabels: [...state.interests].map((id) => INTERESTS.find((i) => i.id === id)?.label).filter(Boolean),
  };
}

function deriveStrengths(personalityAnswers) {
  const strengths = [];
  const groupCounts = {};
  [...state.interests].forEach((id) => {
    const g = INTERESTS.find((i) => i.id === id)?.group;
    if (g) groupCounts[g] = (groupCounts[g] || 0) + 1;
  });
  const topGroup = Object.entries(groupCounts).sort(([, a], [, b]) => b - a)[0];
  const groupLabels = {
    Academic: 'Strong academic & scientific curiosity',
    Creative: 'Creative and expressive mindset',
    Practical: 'Hands-on, practical approach',
    Technology: 'Tech-savvy and future-oriented',
    People: 'People-centred and empathetic',
    Business: 'Business-minded and ambitious',
    Nature: 'Environmentally conscious thinker',
  };
  if (topGroup) strengths.push(groupLabels[topGroup[0]] || topGroup[0]);

  [...state.skills].forEach((id) => {
    const s = SKILL_OPTIONS.find((sk) => sk.id === id);
    if (s) strengths.push(s.label);
  });

  personalityAnswers.forEach(({ questionId, value }) => {
    const q = PERSONALITY_QUESTIONS.find((p) => p.id === questionId);
    const opt = q?.options.find((o) => o.value === value);
    if (opt?.sub) strengths.push(opt.sub);
  });

  return [...new Set(strengths)].slice(0, 8);
}

function buildProfileSummary() {
  const count = state.interests.size;
  const groups = {};
  [...state.interests].forEach((id) => {
    const g = INTERESTS.find((i) => i.id === id)?.group;
    if (g) groups[g] = (groups[g] || 0) + 1;
  });
  const dominant = Object.entries(groups).sort(([, a], [, b]) => b - a)[0];
  const gradeLabel = GRADE_OPTIONS.find((g) => g.id === state.grade)?.label || 'your stage';

  if (!dominant) return `You're at ${gradeLabel}, exploring ${count} interest areas.`;

  const groupDesc = {
    Academic: 'a curious, knowledge-seeking mind drawn to understanding how things work',
    Creative: 'a creative spirit who thrives on expression, aesthetics, and original ideas',
    Practical: 'a hands-on learner who prefers doing, building, and real-world application',
    Technology: 'a future-focused thinker excited by digital innovation and emerging tech',
    People: 'someone who cares deeply about human connection, society, and helping others',
    Business: 'an ambitious mind interested in commerce, strategy, and creating value',
    Nature: 'an environmentally aware individual passionate about the planet and sustainability',
  };

  return `Based on ${count} interests you've selected, you show ${groupDesc[dominant[0]] || 'a diverse range of passions'}. At ${gradeLabel}, this profile suggests multiple viable paths — let's find the ones that fit you best.`;
}

const STEP_LABELS = {
  welcome: 'Welcome',
  grade: 'Your stage',
  interests: 'Interests',
  skills: 'Strengths',
  personality: 'Personality',
  results: 'Results',
  careers: 'Careers',
  guidance: 'Next steps',
};

function updateProgress() {
  const isWelcome = state.step === 0;
  const root = document.querySelector('.ss-root');
  if (root) root.classList.toggle('ss-root--welcome', isWelcome);

  const pct = (state.step / (TOTAL_STEPS - 1)) * 100;
  const bar = $('#progress-bar');
  if (bar) bar.style.width = `${pct}%`;
  const label = $('#step-label');
  if (label) {
    label.textContent = isWelcome
      ? 'Free career guidance'
      : `Step ${state.step + 1} of ${TOTAL_STEPS} · ${STEP_LABELS[STEPS[state.step]] || ''}`;
  }

  const live = $('#ss-live');
  if (live && !isWelcome) {
    live.textContent = `Now on step ${state.step + 1}: ${STEP_LABELS[STEPS[state.step]] || STEPS[state.step]}`;
  }
}

function animateScoreBars() {
  requestAnimationFrame(() => {
    $$('.ss-score-fill').forEach((el) => {
      const target = el.style.width;
      el.style.width = '0%';
      requestAnimationFrame(() => { el.style.width = target; });
    });
  });
}

function render() {
  updateProgress();
  const app = $('#app');
  if (!app) return;

  const renderers = {
    welcome: renderWelcome, grade: renderGrade, interests: renderInterests,
    skills: renderSkills, personality: renderPersonality, results: renderResults,
    careers: renderCareers, guidance: renderGuidance,
  };
  app.innerHTML = renderers[STEPS[state.step]]?.() || '';
  bindEvents();
  if (STEPS[state.step] === 'results') animateScoreBars();
}

function renderWelcome() {
  const streamPreviews = Object.values(STREAMS).map((stream) => `
    <div class="ss-stream-preview ss-stream-preview--${stream.id}">
      ${streamIcon(stream.id, stream.name, 'ss-stream-preview-icon')}
      <div>
        <strong>${stream.name}</strong>
        <span>${stream.tagline}</span>
      </div>
    </div>
  `).join('');

  return `
    <div class="ss-step ss-welcome">
      <div class="ss-hero-grid">
        <div class="ss-hero-content">
          <div class="ss-hero-badge">
            <span class="ss-hero-badge-dot" aria-hidden="true"></span>
            Free career guidance by Claps Learn
          </div>
          <h1 class="ss-title">Find your <span class="ss-highlight">perfect stream</span> &amp; career path</h1>
          <p class="ss-subtitle">Not sure what to choose after 10th or 12th? StreamSphere maps your interests, strengths, and personality to streams, degrees, and 50+ careers — without pressure or comparison.</p>
          <div class="ss-stats-bar">
            <div class="ss-stat"><strong>50+</strong><span>Career paths</span></div>
            <div class="ss-stat"><strong>8</strong><span>Guided steps</span></div>
            <div class="ss-stat"><strong>5</strong><span>Stream tracks</span></div>
            <div class="ss-stat"><strong>Free</strong><span>No signup</span></div>
          </div>
          <button class="ss-btn ss-btn-primary ss-btn-hero" data-action="next">
            Begin Your Journey
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
          </button>
          <p class="ss-hero-note">Takes about 8–12 minutes · Works on mobile · Save &amp; share your results</p>
        </div>
        <div class="ss-hero-visual">
          <picture>
            <source srcset="/images/streamsphere/streamsphere-hero.webp" type="image/webp" />
            <img src="/images/streamsphere/streamsphere-hero.png" alt="Students exploring career paths with StreamSphere" class="ss-hero-image" width="520" height="390" loading="eager" fetchpriority="high" />
          </picture>
          <div class="ss-hero-visual-card">
            <div class="ss-hero-streams">
              ${Object.entries(STREAM_ICONS).map(([id, src]) => `<img src="${src}" alt="" width="36" height="36" aria-hidden="true" />`).join('')}
            </div>
            <p><strong>StreamSphere</strong><span>Interest-based exploration for K-12 students</span></p>
          </div>
        </div>
      </div>

      <div class="ss-how-it-works">
        <h2 class="ss-section-heading ss-section-heading--center">How it works</h2>
        <div class="ss-how-grid">
          <div class="ss-how-card">
            <span class="ss-how-num">1</span>
            <strong>Tell us about you</strong>
            <p>Pick your grade, interests, strengths, and answer a few personality questions.</p>
          </div>
          <div class="ss-how-card">
            <span class="ss-how-num">2</span>
            <strong>Get stream matches</strong>
            <p>See which PCM, PCB, Commerce, Arts, or vocational paths fit your profile best.</p>
          </div>
          <div class="ss-how-card">
            <span class="ss-how-num">3</span>
            <strong>Explore careers</strong>
            <p>Deep-dive into salaries, exams, day-in-the-life, and next steps for each career.</p>
          </div>
        </div>
      </div>

      <div class="ss-stream-previews" aria-label="Streams you can explore">
        <h2 class="ss-section-heading ss-section-heading--center">Five paths, endless possibilities</h2>
        <div class="ss-stream-preview-grid">${streamPreviews}</div>
      </div>

      <div class="ss-feature-grid">
        <div class="ss-feature"><span class="ss-feature-icon">🎯</span><div><strong>50+ Careers</strong><p>Salary, exams &amp; day-in-the-life</p></div></div>
        <div class="ss-feature"><span class="ss-feature-icon">🧠</span><div><strong>Deep Assessment</strong><p>Interests, skills &amp; personality</p></div></div>
        <div class="ss-feature"><span class="ss-feature-icon">📚</span><div><strong>Stream Guide</strong><p>Subjects, myths &amp; entrance exams</p></div></div>
      </div>

      <div class="ss-welcome-cta">
        <p class="ss-welcome-msg">Every student deserves clarity — not confusion.</p>
        <button class="ss-btn ss-btn-primary ss-btn-hero" data-action="next">
          Start Free Assessment
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>
      </div>
    </div>`;
}

function renderGrade() {
  const cards = GRADE_OPTIONS.map((g) => {
    const sel = state.grade === g.id ? ' selected' : '';
    return `<button type="button" class="ss-grade-card${sel}" data-grade="${g.id}">
      <span class="ss-grade-icon">${g.icon}</span>
      <strong>${g.label}</strong>
      <p>${g.desc}</p>
    </button>`;
  }).join('');

  return `
    <div class="ss-step">
      <div class="ss-step-header">
        <span class="ss-step-kicker">Step 2</span>
        <h2 class="ss-step-title">Where are you in your journey?</h2>
        <p class="ss-step-desc">This helps us tailor recommendations and advice to your stage.</p>
      </div>
      <div class="ss-grade-grid">${cards}</div>
      <div class="ss-nav">
        <button class="ss-btn ss-btn-ghost" data-action="back">← Back</button>
        <button class="ss-btn ss-btn-primary" data-action="next" ${!state.grade ? 'disabled' : ''}>Continue →</button>
      </div>
    </div>`;
}

function renderInterests() {
  const groupHtml = INTEREST_GROUPS.map(({ id, icon, label }) => {
    const items = INTERESTS.filter((i) => i.group === id);
    const cards = items.map((item) => {
      const sel = state.interests.has(item.id) ? ' selected' : '';
      return `<button type="button" class="ss-interest-card${sel}" data-interest="${item.id}">
        <span class="ss-interest-icon">${item.icon}</span>
        <span class="ss-interest-label">${item.label}</span>
        <span class="ss-interest-desc">${item.desc}</span>
      </button>`;
    }).join('');
    return `<div class="ss-interest-group">
      <h3 class="ss-group-title">${icon} ${label}</h3>
      <div class="ss-interest-grid">${cards}</div>
    </div>`;
  }).join('');

  const count = state.interests.size;
  return `
    <div class="ss-step">
      <div class="ss-step-header">
        <span class="ss-step-kicker">Step 3</span>
        <h2 class="ss-step-title">What interests you?</h2>
        <p class="ss-step-desc">Select everything that genuinely excites you — ${INTERESTS.length} options across 7 categories. No limit!</p>
      </div>
      <div class="ss-selection-bar">${count} selected ${count >= 3 ? '✓' : '— pick at least 3 for better results'}</div>
      ${groupHtml}
      <div class="ss-nav">
        <button class="ss-btn ss-btn-ghost" data-action="back">← Back</button>
        <button class="ss-btn ss-btn-primary" data-action="next" ${count < 3 ? 'disabled' : ''}>Continue (${count} selected) →</button>
      </div>
    </div>`;
}

function renderSkills() {
  const cards = SKILL_OPTIONS.map((s) => {
    const sel = state.skills.has(s.id) ? ' selected' : '';
    return `<button type="button" class="ss-skill-card${sel}" data-skill="${s.id}">
      <span>${s.icon}</span> ${s.label}
    </button>`;
  }).join('');

  const count = state.skills.size;
  return `
    <div class="ss-step">
      <div class="ss-step-header">
        <span class="ss-step-kicker">Step 4</span>
        <h2 class="ss-step-title">What are your strengths?</h2>
        <p class="ss-step-desc">Select skills you already have or are actively developing — be honest, not modest!</p>
      </div>
      <div class="ss-skill-grid">${cards}</div>
      <div class="ss-selection-bar">${count} strengths selected</div>
      <div class="ss-nav">
        <button class="ss-btn ss-btn-ghost" data-action="back">← Back</button>
        <button class="ss-btn ss-btn-primary" data-action="next" ${count < 1 ? 'disabled' : ''}>Continue →</button>
      </div>
    </div>`;
}

function renderPersonality() {
  const q = PERSONALITY_QUESTIONS[state.personalityIndex];
  const answered = state.personality[q.id];
  const progress = `${state.personalityIndex + 1} / ${PERSONALITY_QUESTIONS.length}`;

  const options = q.options.map((opt) => {
    const sel = answered === opt.value ? ' selected' : '';
    return `<button type="button" class="ss-option-card${sel}" data-question="${q.id}" data-value="${opt.value}">
      <span class="ss-option-label">${opt.label}</span>
      <span class="ss-option-sub">${opt.sub}</span>
    </button>`;
  }).join('');

  return `
    <div class="ss-step">
      <div class="ss-step-header">
        <span class="ss-step-kicker">Step 5 · ${progress}</span>
        <h2 class="ss-step-title">Let's understand you better</h2>
        <p class="ss-step-desc">${q.hint}</p>
      </div>
      <div class="ss-card ss-question-card">
        <p class="ss-question-text">${q.question}</p>
        <div class="ss-options">${options}</div>
      </div>
      <div class="ss-personality-dots">${PERSONALITY_QUESTIONS.map((_, i) =>
        `<span class="ss-dot${i === state.personalityIndex ? ' active' : ''}${state.personality[PERSONALITY_QUESTIONS[i].id] ? ' done' : ''}"></span>`
      ).join('')}</div>
      <div class="ss-nav">
        <button class="ss-btn ss-btn-ghost" data-action="back">← Back</button>
        <button class="ss-btn ss-btn-primary" data-action="personality-next" ${!answered ? 'disabled' : ''}>
          ${state.personalityIndex < PERSONALITY_QUESTIONS.length - 1 ? 'Next Question →' : 'See My Results →'}
        </button>
      </div>
    </div>`;
}

function renderScoreChart(sorted, maxScore) {
  const colors = { pcm: '#0d9488', pcb: '#8b5cf6', commerce: '#f59e0b', arts: '#ec4899', vocational: '#6366f1' };
  return sorted.map(([id, score]) => {
    const pct = Math.round((score / maxScore) * 100);
    return `<div class="ss-score-row">
      <span class="ss-score-label">${STREAMS[id].icon} ${STREAMS[id].name}</span>
      <div class="ss-score-track"><div class="ss-score-fill" style="width:${pct}%;background:${colors[id]}"></div></div>
      <span class="ss-score-pct">${pct}%</span>
    </div>`;
  }).join('');
}

function renderResults() {
  if (!state.recommendations) state.recommendations = getRecommendations();
  const { streams, strengths, profile, sorted, interestLabels, primary } = state.recommendations;
  const maxScore = sorted[0]?.[1] || 1;
  const topPct = Math.round(((sorted[0]?.[1] || 0) / maxScore) * 100);

  const streamCards = streams.map((stream, idx) => `
    <div class="ss-result-stream ss-result-stream--${stream.id}${idx === 0 ? ' ss-result-stream--primary' : ''}">
      ${idx === 0 ? '<span class="ss-result-badge">Top match</span>' : ''}
      <div class="ss-result-stream-header">
        ${streamIcon(stream.id, stream.name, 'ss-result-stream-icon')}
        <div>
          <h3>${stream.name}</h3>
          <p class="ss-stream-tagline">${stream.tagline}</p>
          <p>${stream.description}</p>
        </div>
      </div>
      <div class="ss-result-section">
        <h4>11th &amp; 12th Subjects</h4>
        <div class="ss-tags">${stream.subjects11.map((s) => `<span class="ss-tag">${s}</span>`).join('')}</div>
      </div>
      <div class="ss-result-section">
        <h4>Key Entrance Exams</h4>
        <div class="ss-tags">${stream.entranceExams.map((e) => `<span class="ss-tag ss-tag-exam">${e}</span>`).join('')}</div>
      </div>
      <div class="ss-result-section">
        <h4>Degree Programs</h4>
        <div class="ss-tags">${stream.degrees.map((d) => `<span class="ss-tag">${d}</span>`).join('')}</div>
      </div>
      <div class="ss-myth-fact">
        <div><strong>⚠️ Myths:</strong> ${stream.myths.join(' · ')}</div>
        <div><strong>✅ Facts:</strong> ${stream.facts.join(' · ')}</div>
      </div>
    </div>
  `).join('');

  return `
    <div class="ss-step">
      <div class="ss-step-header ss-step-header--center">
        <span class="ss-step-kicker">Your results</span>
        <h2 class="ss-step-title">Your personalised stream matches</h2>
        <p class="ss-step-desc">${profile}</p>
      </div>

      <div class="ss-primary-banner ss-primary-banner--${primary.id}">
        ${streamIcon(primary.id, primary.name, 'ss-primary-banner-icon')}
        <div>
          <span class="ss-primary-banner-label">Best fit for you</span>
          <h3>${primary.name}</h3>
          <p>${primary.tagline} · ${topPct}% match</p>
        </div>
      </div>

      <div class="ss-card ss-profile-card">
        <h4>Your Interest Profile</h4>
        <div class="ss-tags">${interestLabels.map((l) => `<span class="ss-tag ss-tag-strength">${l}</span>`).join('')}</div>
      </div>

      <div class="ss-card ss-chart-card">
        <h4>Stream Match Breakdown</h4>
        ${renderScoreChart(sorted, maxScore)}
      </div>

      <div class="ss-card ss-strengths-card">
        <h4>Your Strengths &amp; Traits</h4>
        <div class="ss-tags">${strengths.map((s) => `<span class="ss-tag ss-tag-strength">${s}</span>`).join('')}</div>
      </div>

      <h3 class="ss-section-heading">Recommended Streams</h3>
      ${streamCards}

      <div class="ss-card ss-note-card">
        <p>💡 These are starting points for exploration — not final decisions. Every path can lead to success with dedication and the right guidance.</p>
      </div>

      <div class="ss-nav">
        <button class="ss-btn ss-btn-ghost" data-action="back">← Back</button>
        <button class="ss-btn ss-btn-primary" data-action="next">Explore ${state.recommendations.careers.length}+ Career Paths →</button>
      </div>
    </div>`;
}

function renderCareers() {
  if (!state.recommendations) state.recommendations = getRecommendations();
  const { careers } = state.recommendations;

  const categories = ['all', ...new Set(careers.map((c) => c.category))];
  const filterBtns = categories.map((cat) => {
    const active = state.careerFilter === cat ? ' active' : '';
    const label = cat === 'all' ? 'All' : cat;
    return `<button type="button" class="ss-filter-btn${active}" data-filter="${cat}">${label}</button>`;
  }).join('');

  const filtered = careers.filter((c) => {
    const matchFilter = state.careerFilter === 'all' || c.category === state.careerFilter;
    const matchSearch = !state.careerSearch || c.title.toLowerCase().includes(state.careerSearch.toLowerCase());
    return matchFilter && matchSearch;
  });

  const cards = filtered.map((career) => `
    <button type="button" class="ss-career-card${career.boost ? ' ss-career-boost' : ''}" data-career="${career.id}">
      <span class="ss-career-cat">${career.category}</span>
      <h3>${career.title}</h3>
      <p>${career.stream}</p>
      <span class="ss-career-sal">${career.salary?.split('→')[0]?.trim() || ''}</span>
      <span class="ss-career-link">Deep dive →</span>
    </button>
  `).join('');

  return `
    <div class="ss-step">
      <div class="ss-step-header">
        <span class="ss-step-kicker">Step 7</span>
        <h2 class="ss-step-title">Explore career paths</h2>
        <p class="ss-step-desc">${careers.length} careers matched to your profile. Tap any card for a deep dive — salary, exams, pros &amp; cons, and more.</p>
      </div>
      <div class="ss-search-wrap">
        <input type="search" class="ss-search" placeholder="Search careers…" value="${state.careerSearch}" data-action="search" />
      </div>
      <div class="ss-filter-bar">${filterBtns}</div>
      <div class="ss-career-count">${filtered.length} career${filtered.length !== 1 ? 's' : ''} shown</div>
      <div class="ss-career-grid">${cards || '<p class="ss-empty">No careers match your search.</p>'}</div>
      <div class="ss-nav">
        <button class="ss-btn ss-btn-ghost" data-action="back">← Back</button>
        <button class="ss-btn ss-btn-primary" data-action="next">Final Guidance →</button>
      </div>
    </div>
    <div id="career-modal" class="ss-modal hidden" aria-hidden="true">
      <div class="ss-modal-backdrop" data-action="close-modal"></div>
      <div class="ss-modal-content ss-modal-wide" role="dialog" aria-modal="true">
        <button class="ss-modal-close" data-action="close-modal" aria-label="Close">✕</button>
        <div id="career-modal-body"></div>
      </div>
    </div>`;
}

function renderCareerModal(careerId) {
  const c = CAREERS[careerId];
  if (!c) return '';
  const list = (items) => (items || []).map((i) => `<li>${i}</li>`).join('');
  const tags = (items) => (items || []).map((i) => `<span class="ss-tag">${i}</span>`).join('');

  const related = (c.related || []).map((id) => {
    const r = CAREERS[id];
    return r ? `<button type="button" class="ss-related-btn" data-career="${id}">${r.title}</button>` : '';
  }).join('');

  return `
    <div class="ss-modal-header">
      <span class="ss-career-cat">${c.category}</span>
      <h2>${c.title}</h2>
      <p class="ss-modal-overview">${c.overview || ''}</p>
    </div>
    <div class="ss-modal-grid">
      <div class="ss-modal-item"><strong>Stream</strong><p>${c.stream}</p></div>
      <div class="ss-modal-item"><strong>Duration</strong><p>${c.duration}</p></div>
      <div class="ss-modal-item"><strong>Salary Range</strong><p>${c.salary}</p></div>
      <div class="ss-modal-item"><strong>Work Environment</strong><p>${c.environment}</p></div>
      <div class="ss-modal-item ss-modal-full"><strong>Key Subjects</strong><div class="ss-tags">${tags(c.subjects)}</div></div>
      <div class="ss-modal-item ss-modal-full"><strong>Skills Needed</strong><div class="ss-tags">${tags(c.skills)}</div></div>
      ${c.exams?.length ? `<div class="ss-modal-item ss-modal-full"><strong>Entrance Exams</strong><div class="ss-tags">${tags(c.exams)}</div></div>` : ''}
      ${c.institutes?.length ? `<div class="ss-modal-item ss-modal-full"><strong>Top Institutes</strong><div class="ss-tags">${tags(c.institutes)}</div></div>` : ''}
      ${c.certs?.length ? `<div class="ss-modal-item ss-modal-full"><strong>Certifications</strong><div class="ss-tags">${tags(c.certs)}</div></div>` : ''}
      <div class="ss-modal-item ss-modal-full"><strong>Future Scope</strong><p>${c.scope}</p></div>
      ${c.dayInLife ? `<div class="ss-modal-item ss-modal-full"><strong>A Day in the Life</strong><p>${c.dayInLife}</p></div>` : ''}
      <div class="ss-modal-item"><strong>Pros</strong><ul class="ss-pros">${list(c.pros)}</ul></div>
      <div class="ss-modal-item"><strong>Cons</strong><ul class="ss-cons">${list(c.cons)}</ul></div>
      ${c.trends?.length ? `<div class="ss-modal-item ss-modal-full"><strong>Emerging Trends</strong><div class="ss-tags">${tags(c.trends)}</div></div>` : ''}
      <div class="ss-modal-item ss-modal-full"><strong>Job Roles</strong><ul>${list(c.roles)}</ul></div>
      ${related ? `<div class="ss-modal-item ss-modal-full"><strong>Related Careers</strong><div class="ss-related">${related}</div></div>` : ''}
    </div>`;
}

function renderGuidance() {
  const gradeTip = state.grade === 'after-10'
    ? 'Research 11th & 12th subjects for your recommended streams. Talk to seniors already in those streams.'
    : state.grade === 'after-12'
    ? 'Shortlist 5–10 colleges and their entrance exams. Note application deadlines on a calendar.'
    : 'Start exploring early — attend career fairs, watch day-in-the-life videos, and try free online courses.';

  const rec = state.recommendations;
  const topStream = rec?.primary?.name || 'your recommended stream';
  const waText = encodeURIComponent(
    `Hi Claps Learn! I completed StreamSphere and my top stream match is ${topStream}. I'd like guidance on next steps and tuition support.`
  );

  return `
    <div class="ss-step ss-guidance">
      <div class="ss-guidance-hero">
        <picture>
          <source srcset="/images/streamsphere/streamsphere-pattern.webp" type="image/webp" />
          <img src="/images/streamsphere/streamsphere-pattern.png" alt="" class="ss-guidance-bg" aria-hidden="true" />
        </picture>
        <div class="ss-guidance-icon">✨</div>
        <h2 class="ss-step-title">Your journey ahead</h2>
        <p class="ss-guidance-sub">You have a clearer picture now. Here's how to turn insight into action.</p>
      </div>
      <div class="ss-card ss-guidance-card">
        <blockquote>"No stream is superior to another.<br>The best career path is the one that matches your interests, skills, personality, and goals."</blockquote>
      </div>
      <div class="ss-guidance-steps">
        <div class="ss-guidance-item"><span>🔍</span><div><strong>Research further</strong><p>${gradeTip}</p></div></div>
        <div class="ss-guidance-item"><span>👨‍👩‍👧</span><div><strong>Discuss with parents &amp; mentors</strong><p>Share your StreamSphere results. Have open conversations — not arguments — about your future.</p></div></div>
        <div class="ss-guidance-item"><span>📋</span><div><strong>Take action this week</strong><p>Pick one recommended career, watch 3 videos about it, and talk to one person working in that field.</p></div></div>
        <div class="ss-guidance-item"><span>🎯</span><div><strong>Make informed decisions</strong><p>Choose based on self-understanding, not pressure, comparison, or social media trends.</p></div></div>
      </div>
      <div class="ss-card ss-cta-card">
        <h3>Need expert help with subjects for ${topStream}?</h3>
        <p>Claps Learn offers 1-on-1 online tuition for CBSE, ICSE, IGCSE, IB &amp; Kerala State — matched to your board and goals.</p>
        <div class="ss-cta-actions">
          <a href="https://wa.me/917994141033?text=${waText}" class="ss-btn ss-btn-primary" target="_blank" rel="noopener noreferrer">Talk to a Mentor on WhatsApp</a>
          <a href="/" class="ss-btn ss-btn-ghost">Explore Claps Learn</a>
        </div>
      </div>
      <div class="ss-card ss-disclaimer">
        <p><strong>Note:</strong> StreamSphere recommendations are for guidance and exploration only. Final career decisions should be made after personal research, discussion with parents/mentors, and understanding your individual strengths and goals.</p>
      </div>
      <div class="ss-nav ss-nav-center">
        <button class="ss-btn ss-btn-ghost" data-action="restart">Start Over</button>
        <a href="/" class="ss-btn ss-btn-ghost">Back to Claps Learn</a>
      </div>
    </div>`;
}

function bindEvents() {
  $$('[data-action="next"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (STEPS[state.step] === 'personality') return;
      if (STEPS[state.step] === 'skills') state.personalityIndex = 0;
      if (['interests', 'skills'].includes(STEPS[state.step])) state.recommendations = null;
      state.step++;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  $$('[data-action="back"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (STEPS[state.step] === 'personality' && state.personalityIndex > 0) {
        state.personalityIndex--;
        render();
        return;
      }
      if (STEPS[state.step] === 'personality') {
        state.step = STEPS.indexOf('skills');
        render();
        return;
      }
      if (STEPS[state.step] === 'results') {
        state.step = STEPS.indexOf('personality');
        state.personalityIndex = PERSONALITY_QUESTIONS.length - 1;
        state.recommendations = null;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      state.step = Math.max(0, state.step - 1);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  $$('[data-action="restart"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Object.assign(state, { step: 0, grade: null, interests: new Set(), skills: new Set(), personality: {}, personalityIndex: 0, recommendations: null, careerFilter: 'all', careerSearch: '' });
      render();
    });
  });

  $$('[data-grade]').forEach((btn) => {
    btn.addEventListener('click', () => { state.grade = btn.dataset.grade; render(); });
  });

  $$('[data-interest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.interest;
      state.interests.has(id) ? state.interests.delete(id) : state.interests.add(id);
      render();
    });
  });

  $$('[data-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.skill;
      state.skills.has(id) ? state.skills.delete(id) : state.skills.add(id);
      render();
    });
  });

  $$('[data-question]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.personality[btn.dataset.question] = btn.dataset.value;
      render();
    });
  });

  $$('[data-action="personality-next"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.personalityIndex < PERSONALITY_QUESTIONS.length - 1) {
        state.personalityIndex++;
        render();
      } else {
        state.recommendations = null;
        state.step = STEPS.indexOf('results');
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  $$('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => { state.careerFilter = btn.dataset.filter; render(); });
  });

  const searchInput = $('input[data-action="search"]');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.careerSearch = e.target.value;
      const grid = $('.ss-career-grid');
      const count = $('.ss-career-count');
      if (!state.recommendations) return;
      const filtered = state.recommendations.careers.filter((c) => {
        const matchFilter = state.careerFilter === 'all' || c.category === state.careerFilter;
        const matchSearch = !state.careerSearch || c.title.toLowerCase().includes(state.careerSearch.toLowerCase());
        return matchFilter && matchSearch;
      });
      if (grid) {
        grid.innerHTML = filtered.map((career) => `
          <button type="button" class="ss-career-card${career.boost ? ' ss-career-boost' : ''}" data-career="${career.id}">
            <span class="ss-career-cat">${career.category}</span>
            <h3>${career.title}</h3>
            <p>${career.stream}</p>
            <span class="ss-career-sal">${career.salary?.split('→')[0]?.trim() || ''}</span>
            <span class="ss-career-link">Deep dive →</span>
          </button>`).join('') || '<p class="ss-empty">No careers match your search.</p>';
        bindCareerCards();
      }
      if (count) count.textContent = `${filtered.length} career${filtered.length !== 1 ? 's' : ''} shown`;
    });
  }

  bindCareerCards();
  bindModalClose();
}

function bindCareerCards() {
  $$('[data-career]').forEach((btn) => {
    btn.addEventListener('click', () => openCareerModal(btn.dataset.career));
  });
}

function openCareerModal(careerId) {
  const modal = $('#career-modal');
  const body = $('#career-modal-body');
  if (!modal || !body) return;
  body.innerHTML = renderCareerModal(careerId);
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  body.querySelectorAll('[data-career]').forEach((btn) => {
    btn.addEventListener('click', () => openCareerModal(btn.dataset.career));
  });
  const closeBtn = modal.querySelector('.ss-modal-close');
  if (closeBtn) closeBtn.focus();
  bindModalClose();
}

function closeCareerModal() {
  const modal = $('#career-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
}

function bindModalClose() {
  $$('[data-action="close-modal"]').forEach((el) => {
    el.addEventListener('click', closeCareerModal);
  });
}

function bindGlobalKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = $('#career-modal');
      if (modal && !modal.classList.contains('hidden')) closeCareerModal();
    }
  });
}

function initStreamSphere() {
  if (!document.getElementById('app')) return;
  if (!document.getElementById('ss-live')) {
    const live = document.createElement('div');
    live.id = 'ss-live';
    live.className = 'ss-sr-only';
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');
    document.querySelector('.claps-main')?.prepend(live);
  }
  if (!window.__ssKeysBound) {
    bindGlobalKeys();
    window.__ssKeysBound = true;
  }
  render();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStreamSphere);
} else {
  initStreamSphere();
}

window.StreamSphereInit = initStreamSphere;
