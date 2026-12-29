(() => {
  'use strict';
  window.RP = window.RP || {};
  const { APP_CONFIG } = window.RP;

  const LICENSE_KEY_STORAGE = 'resumepulse_license_v1';
  const HISTORY_STORAGE = 'resumepulse_history_v1';

  function getStoredLicense() {
  try {
    const raw = localStorage.getItem(LICENSE_KEY_STORAGE);
    if (!raw) return { isPro: false, key: '', email: '' };
    return { isPro: false, key: '', email: '', ...JSON.parse(raw) };
  } catch {
    return { isPro: false, key: '', email: '' };
  }
}

  function clearStoredLicense() {
  localStorage.removeItem(LICENSE_KEY_STORAGE);
  return { isPro: false, key: '', email: '' };
}

  async function verifyLicenseKey(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) return { ok: false, code: 'EMPTY' };

  const { productId, productPermalink, verifyEndpoint } = APP_CONFIG.gumroad;
  const hasId = productId && productId !== 'YOUR_GUMROAD_PRODUCT_ID';

  if (!hasId && !productPermalink) {
    return { ok: false, code: 'NOT_CONFIGURED' };
  }

  const params = new URLSearchParams();
  if (hasId) params.set('product_id', productId);
  else params.set('product_permalink', productPermalink);
  params.set('license_key', key);
  params.set('increment_uses_count', 'true');

  // Use same-origin Netlify proxy (/api/gumroad-verify) on hosted HTTPS to avoid browser CORS blocks
  const endpoints =
    window.location.protocol === 'https:'
      ? ['/api/gumroad-verify', verifyEndpoint]
      : [verifyEndpoint];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString()
      });
      if (res.status === 404 && endpoint.startsWith('/api/')) {
        continue;
      }
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { ok: false, code: 'INVALID' };
      }
      if (data.purchase?.refunded || data.purchase?.chargebacked) {
        clearStoredLicense();
        return { ok: false, code: 'REVOKED' };
      }
      const saved = {
        isPro: true,
        key,
        email: data.purchase?.email || '',
        verifiedAt: Date.now()
      };
      localStorage.setItem(LICENSE_KEY_STORAGE, JSON.stringify(saved));
      return { ok: true, license: saved };
    } catch {
      // try next endpoint
    }
  }

  return { ok: false, code: 'NETWORK' };
}

  function getSavedScans() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

  function saveScanEntry(entry) {
  const scans = getSavedScans();
  const next = [{ id: crypto.randomUUID(), savedAt: Date.now(), ...entry }, ...scans].slice(0, 50);
  localStorage.setItem(HISTORY_STORAGE, JSON.stringify(next));
  return next;
}

  function deleteScanEntry(id) {
  const next = getSavedScans().filter((s) => s.id !== id);
  localStorage.setItem(HISTORY_STORAGE, JSON.stringify(next));
  return next;
}

  function buildAiTailorPrompt(kind, { resume, jd, analysis, lang = 'en' }) {
  const missingList = analysis.missingKeywords.map((k) => k.term).join(', ') || 'None';
  const weakList = analysis.weakBullets.slice(0, 6).map((w) => `- ${w.line}`).join('\n') || 'None';
  const langLine = lang === 'tr'
    ? '\n\nIMPORTANT: Write your response in clear, natural Turkish (Türkçe).'
    : '\n\nIMPORTANT: Write your response in crisp, natural English.';

  if (kind === 'tailor') {
    return `You are a senior technical recruiter and ATS optimization expert.
Tailor my resume below for the target job description WITHOUT inventing fake experience.

Current ATS Score: ${analysis.overallScore}/100
Missing Keywords from JD: ${missingList}

Tasks:
1. Rewrite my Professional Summary (3 lines max) to mirror the target role.
2. Suggest exact bullet-point edits where I can authentically incorporate the missing keywords.
3. Recommend an optimized Skills section grouped cleanly for ATS parsers.

--- MY RESUME ---
${resume}

--- TARGET JOB DESCRIPTION ---
${jd}${langLine}`;
  }

  if (kind === 'bullets') {
    return `You are an executive resume writer specializing in STAR-format, metric-driven bullet points.
Rewrite these weak or passive bullets from my resume so each starts with a strong action verb and highlights measurable business impact (use [X%] placeholders where I should fill exact numbers):

Weak Bullets Detected:
${weakList}

Target Job Context:
${jd.slice(0, 1600)}${langLine}`;
  }

  if (kind === 'cover') {
    return `Write a concise, non-generic, high-conviction 3-paragraph cover letter tailored specifically to this job description using ONLY real accomplishments from my resume. Avoid clichés ("passionate self-starter", "I am writing to apply").

--- MY RESUME ---
${resume}

--- TARGET JOB DESCRIPTION ---
${jd}${langLine}`;
  }

  return `Act as the hiring manager for this role. Based on my resume and the missing keywords (${missingList}), generate:
1. The 10 most likely screening & technical/behavioral interview questions I will be asked
2. A strong, concise bullet-point answer strategy for each question grounded in my background

--- MY RESUME ---
${resume}

--- TARGET JOB DESCRIPTION ---
${jd}${langLine}`;
}

  function buildAuditMarkdownReport(analysis) {
  const lines = [
    '# ResumePulse ATS Audit Report',
    '',
    `- **Target Role:** ${analysis.targetTitlePreview}`,
    `- **Overall ATS Match Score:** ${analysis.overallScore} / 100`,
    `- **Date:** ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## Score Breakdown',
    `- Keyword & Skill Match: ${analysis.dimensions.keywords}/100`,
    `- Quantified Impact & Verbs: ${analysis.dimensions.impact}/100`,
    `- Sections & Contact Info: ${analysis.dimensions.structure}/100`,
    `- ATS Formatting & Length: ${analysis.dimensions.formatting}/100`,
    `- Role & Experience Fit: ${analysis.dimensions.role}/100`,
    '',
    '## Missing Keywords to Add',
    ...(analysis.missingKeywords.length
      ? analysis.missingKeywords.map((k) => `- [ ] **${k.term}** (mentioned ${k.jdCount}x in JD)`)
      : ['- None — great keyword coverage!']),
    '',
    '## Matched Keywords',
    analysis.matchedKeywords.map((k) => `\`${k.term}\``).join(', ') || 'None',
    '',
    '## Weak / Passive Lines to Strengthen',
    ...(analysis.weakBullets.length
      ? analysis.weakBullets.map((w) => `- "${w.line}" — *${w.reason}*`)
      : ['- No weak passive lines detected.']),
    '',
    '## Technical ATS Checks',
    ...analysis.checks.map((c) => `- [${c.pass ? 'x' : ' '}] **${c.label}** — ${c.detail}`),
    ''
  ];
  return lines.join('\n');
}

  function downloadTextFile(filename, content, mime = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

  const DEMO_SAMPLES = {
  tech: {
    resume: `ALEX MERCER
alex.mercer@email.com | +1 (555) 234-8910 | linkedin.com/in/alexmercer | github.com/alexmercer

SUMMARY
Full-Stack Software Engineer with 4 years of experience building web applications using JavaScript, React, and Node.js.

EXPERIENCE
Software Engineer — CloudFlow Inc. (2022 – Present)
- Built customer-facing dashboard features in React and TypeScript, reducing page load latency by 38%.
- Responsible for maintaining backend REST API services in Node.js and PostgreSQL serving 45,000+ monthly active users.
- Worked on automated unit testing with Jest and collaborated with product managers in Agile sprints.

Junior Developer — PixelForge Studio (2020 – 2022)
- Developed responsive UI components with HTML5, CSS3, and JavaScript.
- Helped with Git code reviews and deployment workflows.

EDUCATION
B.S. in Computer Science — State University (2020)

SKILLS
JavaScript, TypeScript, React, Node.js, PostgreSQL, REST API, Git, HTML, CSS, Jest, Agile`,

    jd: `Senior Full-Stack Engineer (React / Node.js / AWS)

About the Role:
We are hiring a Senior Full-Stack Engineer with 4+ years of experience to architect scalable cloud web applications.

Requirements:
- Strong proficiency in TypeScript, React, Next.js, and Node.js
- Production experience designing REST API and GraphQL endpoints
- Hands-on experience with AWS (EC2, S3, Lambda), Docker, and Kubernetes
- Solid SQL (PostgreSQL) and Redis caching fundamentals
- Experience building CI/CD pipelines using GitHub Actions
- Automated testing with Playwright or Cypress and Jest
- Bonus: Experience integrating LLMs / Generative AI features`
  },

  marketing: {
    resume: `DENİZ KAYA
deniz.kaya@email.com | +90 555 412 8890 | linkedin.com/in/denizkaya

SUMMARY
Growth & Digital Marketing Specialist with 3+ years of experience in performance campaigns and content strategy.

EXPERIENCE
Digital Marketing Specialist — Nova Commerce (2023 – Present)
- Managed Google Ads and Meta Ads campaigns with $25k monthly budget, improving ROAS by 42%.
- Responsible for writing weekly newsletter campaigns in Mailchimp and tracking KPIs in Google Analytics (GA4).
- Worked on landing page copywriting and social media scheduling.

Marketing Assistant — Bright Studio (2021 – 2023)
- Assisted with SEO blog posts and Instagram community management.
- Helped with monthly campaign reporting in Excel.

EDUCATION
B.A. in Business Administration — Istanbul University (2021)

SKILLS
Google Ads, Meta Ads, Google Analytics, GA4, SEO, Content Marketing, Mailchimp, Excel, Social Media`,

    jd: `Growth Marketing Manager (SaaS / B2B)

We are looking for a data-driven Growth Marketing Manager with 3+ years of SaaS experience to scale organic and paid acquisition.

Responsibilities & Requirements:
- Own SEO strategy using Ahrefs, Semrush, and Google Search Console to grow organic traffic
- Manage Paid Acquisition (Google Ads, LinkedIn Ads, Meta Ads) and optimize CAC and ROAS
- Run systematic A/B Testing and Conversion Rate Optimization (CRO) experiments
- Build lifecycle Email Marketing and CRM automation flows in HubSpot or Klaviyo
- Analyze funnel attribution in GA4, Mixpanel, or Amplitude and present KPIs to stakeholders`
  }
};

  Object.assign(window.RP, {
    getStoredLicense,
    clearStoredLicense,
    verifyLicenseKey,
    getSavedScans,
    saveScanEntry,
    deleteScanEntry,
    buildAiTailorPrompt,
    buildAuditMarkdownReport,
    downloadTextFile,
    DEMO_SAMPLES
  });
})();
