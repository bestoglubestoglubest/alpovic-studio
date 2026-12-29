/**
 * ResumePulse Client-Side ATS Analysis Engine.
 * 100% deterministic, fast, private, works offline on EN & TR resumes + job descriptions.
 */

(() => {
  'use strict';
  window.RP = window.RP || {};

  // Curated high-signal skill & domain taxonomy with canonical display names + aliases
  const SKILL_TAXONOMY = [
  // Software & Cloud
  ['JavaScript', ['javascript', 'js', 'ecmascript', 'es6']],
  ['TypeScript', ['typescript', 'ts']],
  ['Python', ['python', 'py']],
  ['Java', ['java']],
  ['C#', ['c#', 'csharp', '.net', 'dotnet', 'asp.net']],
  ['C++', ['c++', 'cpp']],
  ['Go', ['golang']],
  ['Rust', ['rust']],
  ['SQL', ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 'mssql', 't-sql']],
  ['NoSQL', ['nosql', 'mongodb', 'dynamodb', 'cassandra', 'firestore', 'redis']],
  ['React', ['react', 'reactjs', 'react.js']],
  ['Next.js', ['next.js', 'nextjs']],
  ['Vue.js', ['vue', 'vuejs', 'vue.js', 'nuxt']],
  ['Angular', ['angular', 'angularjs']],
  ['Node.js', ['node.js', 'nodejs', 'express', 'nestjs']],
  ['HTML/CSS', ['html', 'html5', 'css', 'css3', 'tailwind', 'sass', 'scss']],
  ['REST API', ['rest', 'restful', 'rest api', 'apis', 'api design']],
  ['GraphQL', ['graphql']],
  ['Docker', ['docker', 'containerization', 'containers']],
  ['Kubernetes', ['kubernetes', 'k8s', 'helm']],
  ['AWS', ['aws', 'amazon web services', 'ec2', 's3', 'lambda']],
  ['Azure', ['azure', 'microsoft azure']],
  ['Google Cloud', ['gcp', 'google cloud', 'bigquery']],
  ['CI/CD', ['ci/cd', 'cicd', 'github actions', 'gitlab ci', 'jenkins', 'circleci']],
  ['Git', ['git', 'github', 'gitlab', 'bitbucket']],
  ['Linux', ['linux', 'unix', 'bash', 'shell scripting']],
  ['Microservices', ['microservices', 'distributed systems', 'event-driven']],
  ['Testing & QA', ['unit testing', 'jest', 'cypress', 'playwright', 'selenium', 'pytest', 'tdd', 'qa']],
  ['Machine Learning', ['machine learning', 'ml', 'deep learning', 'pytorch', 'tensorflow', 'scikit-learn']],
  ['LLMs & GenAI', ['llm', 'llms', 'generative ai', 'genai', 'rag', 'prompt engineering', 'openai', 'langchain']],
  ['Data Analysis', ['data analysis', 'data analytics', 'pandas', 'numpy', 'power bi', 'tableau', 'looker', 'excel']],
  ['Cybersecurity', ['security', 'owasp', 'oauth', 'jwt', 'soc2', 'penetration testing', 'iam']],
  ['Mobile Dev', ['react native', 'flutter', 'swift', 'ios', 'kotlin', 'android']],

  // Product, Design & Management
  ['Product Management', ['product management', 'product roadmap', 'roadmap', 'prd', 'product strategy', 'backlog']],
  ['Agile / Scrum', ['agile', 'scrum', 'kanban', 'sprint', 'jira', 'confluence', 'linear']],
  ['UI/UX Design', ['ui/ux', 'ux design', 'ui design', 'user research', 'wireframing', 'prototyping', 'design systems']],
  ['Figma', ['figma', 'sketch', 'adobe xd']],
  ['A/B Testing', ['a/b testing', 'ab testing', 'experimentation', 'conversion rate', 'cro']],
  ['Stakeholder Management', ['stakeholder', 'cross-functional', 'executive communication', 'paydaş']],
  ['Project Management', ['project management', 'pmp', 'risk management', 'budgeting', 'proje yönetimi']],

  // Marketing, Growth & Sales
  ['SEO', ['seo', 'search engine optimization', 'semrush', 'ahrefs', 'google search console', 'organic traffic']],
  ['Paid Ads / SEM', ['google ads', 'meta ads', 'facebook ads', 'ppc', 'sem', 'paid acquisition', 'roas']],
  ['Content Marketing', ['content marketing', 'copywriting', 'editorial', 'storytelling', 'içerik pazarlama']],
  ['Email Marketing', ['email marketing', 'klaviyo', 'mailchimp', 'hubspot', 'lifecycle marketing', 'crm']],
  ['Analytics', ['google analytics', 'ga4', 'mixpanel', 'amplitude', 'attribution', 'kpi', 'kpis']],
  ['Social Media', ['social media', 'linkedin', 'tiktok', 'instagram', 'community management', 'sosyal medya']],
  ['B2B Sales', ['b2b sales', 'saas sales', 'outbound', 'sales pipeline', 'salesforce', 'account executive', 'lead generation']],
  ['Customer Success', ['customer success', 'retention', 'churn', 'onboarding', 'nps', 'account management']],

  // Finance, Ops & HR
  ['Financial Modeling', ['financial modeling', 'forecasting', 'p&l', 'budgeting', 'fp&a', 'valuation', 'bütçe']],
  ['Accounting / ERP', ['sap', 'erp', 'quickbooks', 'gaap', 'ifrs', 'audit', 'muhasebe']],
  ['Supply Chain / Ops', ['supply chain', 'logistics', 'inventory', 'procurement', 'six sigma', 'lean', 'tedarik zinciri']],
  ['Recruiting / HR', ['recruiting', 'talent acquisition', 'ats', 'hris', 'onboarding', 'insan kaynakları']]
];

const STOPWORDS = new Set([
  // English
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have', 'are', 'our', 'you',
  'about', 'into', 'over', 'such', 'their', 'they', 'them', 'been', 'being', 'more', 'most', 'some',
  'than', 'then', 'when', 'where', 'which', 'while', 'what', 'who', 'how', 'can', 'could', 'should',
  'would', 'must', 'may', 'might', 'work', 'working', 'team', 'role', 'position', 'company', 'ability',
  'strong', 'experience', 'years', 'year', 'including', 'across', 'within', 'using', 'used', 'make',
  'build', 'building', 'help', 'join', 'looking', 'ideal', 'candidate', 'skills', 'skill', 'required',
  'preferred', 'plus', 'bonus', 'responsibilities', 'requirements', 'qualifications', 'benefits',
  'salary', 'remote', 'hybrid', 'full', 'time', 'part', 'equal', 'opportunity', 'employer', 'all',
  'new', 'high', 'best', 'good', 'great', 'well', 'also', 'other', 'both', 'each', 'very', 'just',
  'through', 'between', 'under', 'after', 'before', 'during', 'without', 'ensure', 'support', 'drive',
  // Turkish
  've', 'veya', 'ile', 'için', 'olan', 'olarak', 'gibi', 'daha', 'çok', 'en', 'bir', 'bu', 'şu', 'o',
  'da', 'de', 'ki', 'mi', 'mı', 'mu', 'mü', 'ancak', 'fakat', 'ama', 'hem', 'ya', 'her', 'tüm', 'bütün',
  'üzerinde', 'ilgili', 'uygun', 'sahip', 'yıl', 'deneyim', 'deneyimi', 'deneyimli', 'tecrübe',
  'tecrübesi', 'bilgisi', 'bilgi', 'tercihen', 'aranan', 'nitelikler', 'görev', 'tanımı', 'ekip',
  'çalışma', 'şirket', 'pozisyon', 'aday', 'iş', 'ilanı', 'güçlü', 'üretim', 'ortamı', 'kurulumu',
  'uçtan', 'uca', 'yüksek', 'iyi', 'derecede', 'hakim', 'yatkın', 'sorumlu', 'konusunda', 'alanında'
]);

const WEAK_PHRASES = [
  /\bresponsible for\b/i,
  /\bduties included\b/i,
  /\bhelped with\b/i,
  /\bhelped to\b/i,
  /\bassisted with\b/i,
  /\bworked on\b/i,
  /\btasked with\b/i,
  /\bhandled\b/i,
  /\bwas part of\b/i,
  /\binvolved in\b/i,
  /\bgörev aldım\b/i,
  /\byardımcı oldum\b/i,
  /\bsorumluydum\b/i,
  /\bçalışmalar yaptım\b/i,
  /\bdestek verdim\b/i
];

const STRONG_ACTION_VERBS = [
  'led', 'built', 'architected', 'launched', 'scaled', 'reduced', 'increased', 'optimized',
  'delivered', 'engineered', 'designed', 'spearheaded', 'automated', 'drove', 'generated',
  'improved', 'accelerated', 'cut', 'grew', 'shipped', 'migrated', 'mentored', 'negotiated',
  'streamlined', 'pioneered', 'transformed', 'achieved', 'exceeded', 'saved', 'managed',
  'geliştirdim', 'tasarladım', 'yönettim', 'artırdım', 'azalttım', 'optimize', 'kurdum',
  'liderlik', 'otomatikleştirdim', 'yayınladım', 'büyüttüm', 'iyileştirdim'
];

const CLICHE_BUZZWORDS = [
  'synergy', 'rockstar', 'ninja', 'guru', 'hard worker', 'hardworking', 'self-starter',
  'go-getter', 'detail-oriented', 'team player', 'think outside the box', 'results-driven',
  'dinamik', 'takım oyuncusu', 'stres altında çalışabilen', 'esnek çalışma saatlerine uyumlu'
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countTermOccurrences(lowerText, alias) {
  const escaped = escapeRegex(alias);
  // Special handling for symbols like C++, C#, .NET
  const hasSymbol = /[^a-z0-9\s]/i.test(alias);
  const pattern = hasSymbol
    ? new RegExp(`(?:^|[\\s,;/()\\[\\]])${escaped}(?=$|[\\s,.;:/()\\[\\]])`, 'gi')
    : new RegExp(`\\b${escaped}\\b`, 'gi');
  const matches = lowerText.match(pattern);
  return matches ? matches.length : 0;
}

function extractFreeformKeywords(jdText, alreadyCoveredAliases) {
  const lower = normalizeLower(jdText);
  const tokens = lower.match(/[a-zçğıöşü][a-z0-9çğıöşü+#.-]{2,}/gi) || [];
  const freq = new Map();

  for (const raw of tokens) {
    const tok = raw.replace(/^[.-]+|[.-]+$/g, '');
    if (tok.length < 3 || STOPWORDS.has(tok) || /^\d+$/.test(tok)) continue;
    if (alreadyCoveredAliases.has(tok)) continue;
    freq.set(tok, (freq.get(tok) || 0) + 1);
  }

  // Keep domain-meaningful repeated words (count >= 2)
  return Array.from(freq.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([word, count]) => ({
      term: word.charAt(0).toUpperCase() + word.slice(1),
      aliases: [word],
      jdCount: count,
      priority: count >= 3 ? 'high' : 'medium'
    }));
}

function extractYearsRequirement(jdText) {
  const match = jdText.match(/(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2}\s*)?(?:years?|yrs?|yıl)\b/i);
  return match ? Number(match[1]) : null;
}

function estimateResumeYears(resumeText) {
  const yearMatches = Array.from(resumeText.matchAll(/\b(199\d|20[0-2]\d)\b/g)).map((m) => Number(m[1]));
  if (yearMatches.length < 2) return null;
  const minYear = Math.min(...yearMatches);
  const currentYear = new Date().getFullYear();
  const maxYear = /present|current|günümüz|devam/i.test(resumeText) ? currentYear : Math.max(...yearMatches);
  const span = Math.max(0, Math.min(35, maxYear - minYear));
  return span;
}

function countWords(text) {
  return (String(text || '').trim().match(/\S+/g) || []).length;
}

function normalizeLower(text) {
  return String(text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/\u0307/g, '');
}

function analyzeResumeAgainstJd(resumeText, jdText, lang = 'en') {
  const cleanResume = String(resumeText || '').trim();
  const cleanJd = String(jdText || '').trim();
  const resumeLower = normalizeLower(cleanResume);
  const jdLower = normalizeLower(cleanJd);

  // 1. KEYWORD & SKILL MATCH (35 pts)
  const jdSkills = [];
  const coveredAliases = new Set();

  for (const [canonical, aliases] of SKILL_TAXONOMY) {
    let totalJdHits = 0;
    for (const alias of aliases) {
      totalJdHits += countTermOccurrences(jdLower, alias);
    }
    if (totalJdHits > 0) {
      aliases.forEach((a) => coveredAliases.add(a.toLowerCase()));
      coveredAliases.add(canonical.toLowerCase());
      jdSkills.push({
        term: canonical,
        aliases,
        jdCount: totalJdHits,
        priority: totalJdHits >= 2 ? 'high' : 'medium'
      });
    }
  }

  // Supplement with repeated domain-specific words from the JD
  const extraTerms = extractFreeformKeywords(cleanJd, coveredAliases);
  const allTargets = [...jdSkills, ...extraTerms];

  const matchedKeywords = [];
  const missingKeywords = [];

  for (const target of allTargets) {
    let resumeHits = 0;
    for (const alias of target.aliases) {
      resumeHits += countTermOccurrences(resumeLower, alias);
    }
    if (resumeHits > 0) {
      matchedKeywords.push({ ...target, resumeCount: resumeHits });
    } else {
      missingKeywords.push({ ...target, resumeCount: 0 });
    }
  }

  missingKeywords.sort((a, b) => b.jdCount - a.jdCount);
  matchedKeywords.sort((a, b) => b.jdCount - a.jdCount);

  const keywordRatio = allTargets.length > 0 ? matchedKeywords.length / allTargets.length : 0.7;
  const keywordScore = Math.round(Math.min(100, keywordRatio * 105));

  // 2. QUANTIFIED IMPACT & ACTION VERBS (20 pts)
  const lines = cleanResume
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 15);

  const metricRegex = /(?:%\s?\d+(?:[.,]\d+)?|\b\d+(?:[.,]\d+)?\s*(?:%|x\b|k\b|m\b|b\b|ms\b|s\b|\+)|\$\s?\d+|€\s?\d+|₺\s?\d+|\b\d+(?:[.,]\d+)?\+?\s*(?:users|customers|clients|projects|engineers|leads|orders|websites|apps|kullanıcı|müşteri|proje|kurumsal|web|site|kişi|ekip|uygulama|kampanya|satış))/gi;
  const metricTestRegex = new RegExp(metricRegex.source, 'i');
  const metricsMatches = cleanResume.match(metricRegex) || [];
  const metricCount = metricsMatches.length;

  let strongVerbHits = 0;
  for (const verb of STRONG_ACTION_VERBS) {
    if (countTermOccurrences(resumeLower, verb) > 0) strongVerbHits += 1;
  }

  const weakBullets = [];
  for (const line of lines) {
    const matchedWeak = WEAK_PHRASES.find((re) => re.test(line));
    if (matchedWeak) {
      weakBullets.push({
        line: line.replace(/^[-•*▪]\s*/, ''),
        reason: lang === 'tr'
          ? 'Pasif ifade kullanılmış — güçlü bir aksiyon fiili ve ölçülebilir sonuç (%, $, sayı) ekleyin.'
          : 'Uses passive phrasing — replace with a strong action verb and a measurable result (%, $, count).'
      });
    } else if (/^[-•*▪]/.test(line) && line.length > 40 && !metricTestRegex.test(line) && weakBullets.length < 8) {
      weakBullets.push({
        line: line.replace(/^[-•*▪]\s*/, ''),
        reason: lang === 'tr'
          ? 'Ölçülebilir metrik eksik — kapsam, hız artışı, gelir veya zaman tasarrufu sayısı ekleyin.'
          : 'No measurable metric — add scope, speed gain, revenue, or time saved.'
      });
    }
  }

  const metricPoints = Math.min(60, metricCount * 12);
  const verbPoints = Math.min(40, strongVerbHits * 6);
  const impactScore = Math.min(100, Math.round(metricPoints + verbPoints));

  // 3. SECTIONS & CONTACT INFO (15 pts)
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(cleanResume);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2,4}/.test(cleanResume);
  const hasLink = /(?:linkedin\.com|github\.com|https?:\/\/|portfolio)/i.test(cleanResume);
  const hasExperience = /(?:experience|work history|employment|iş deneyimi|deneyim|kariyer)/.test(resumeLower);
  const hasEducation = /(?:education|university|b\.?s\.?|m\.?s\.?|bachelor|master|eğitim|üniversite|lisans)/.test(resumeLower);
  const hasSkillsSection = /(?:skills|technologies|tech stack|competencies|yetenekler|beceriler|teknolojiler)/.test(resumeLower);
  const hasSummary = /(?:summary|profile|objective|about me|özet|hakkımda|profil)/.test(resumeLower);

  const structureChecks = [hasEmail, hasPhone, hasLink, hasExperience, hasEducation, hasSkillsSection, hasSummary];
  const structureScore = Math.round((structureChecks.filter(Boolean).length / structureChecks.length) * 100);

  // 4. ATS FORMATTING & LENGTH (15 pts)
  const wordCount = countWords(cleanResume);
  const goodLength = wordCount >= 260 && wordCount <= 1150;
  const bulletLines = cleanResume.split(/\r?\n/).filter((l) => /^\s*[-•*▪]/.test(l)).length;
  const hasBullets = bulletLines >= 4;
  const foundCliches = CLICHE_BUZZWORDS.filter((c) => resumeLower.includes(c));
  const noCliches = foundCliches.length <= 1;

  let formattingScore = 40;
  if (goodLength) formattingScore += 25;
  else if (wordCount >= 180) formattingScore += 12;
  if (hasBullets) formattingScore += 20;
  if (noCliches) formattingScore += 15;
  formattingScore = Math.min(100, formattingScore);

  // 5. ROLE & EXPERIENCE ALIGNMENT (15 pts)
  const jdFirstLine = cleanJd.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 3) || '';
  const jdTitleWords = jdFirstLine
    .toLowerCase()
    .replace(/[^a-z0-9çğıöşü\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  const titleHits = jdTitleWords.filter((w) => resumeLower.includes(w)).length;
  const titleRatio = jdTitleWords.length > 0 ? titleHits / jdTitleWords.length : 0.6;

  const reqYears = extractYearsRequirement(cleanJd);
  const estYears = estimateResumeYears(cleanResume);
  let expScore = 75;
  if (reqYears !== null && estYears !== null) {
    expScore = estYears >= reqYears ? 100 : Math.max(40, Math.round((estYears / reqYears) * 100));
  }
  const roleScore = Math.round(titleRatio * 55 + (expScore / 100) * 45);

  // WEIGHTED OVERALL SCORE
  const overallScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        keywordScore * 0.35 +
        impactScore * 0.20 +
        structureScore * 0.15 +
        formattingScore * 0.15 +
        roleScore * 0.15
      )
    )
  );

  // Detailed pass/warn checks
  const checks = [
    {
      pass: hasEmail && hasPhone,
      label: lang === 'tr' ? 'İletişim Bilgileri (E-posta & Telefon)' : 'Contact Information (Email & Phone)',
      detail: hasEmail && hasPhone
        ? (lang === 'tr' ? 'E-posta ve telefon net biçimde algılandı.' : 'Email and phone number cleanly detected.')
        : (lang === 'tr' ? 'Eksik iletişim bilgisi (e-posta veya telefon).' : 'Missing email address or phone number.')
    },
    {
      pass: hasLink,
      label: lang === 'tr' ? 'LinkedIn / GitHub / Portföy Bağlantısı' : 'LinkedIn / GitHub / Portfolio Link',
      detail: hasLink
        ? (lang === 'tr' ? 'Profesyonel profil bağlantısı mevcut.' : 'Professional profile URL detected.')
        : (lang === 'tr' ? 'LinkedIn veya portföy bağlantısı eklemeniz önerilir.' : 'Adding a LinkedIn, GitHub, or portfolio link strengthens credibility.')
    },
    {
      pass: hasExperience && hasEducation && hasSkillsSection,
      label: lang === 'tr' ? 'Standart ATS Başlıkları (Deneyim, Eğitim, Beceriler)' : 'Standard ATS Headings (Experience, Education, Skills)',
      detail: hasExperience && hasEducation && hasSkillsSection
        ? (lang === 'tr' ? 'Temel ATS bölümlerinin tamamı mevcut.' : 'Core ATS sections properly detected.')
        : (lang === 'tr' ? 'Deneyim, Eğitim veya Beceriler başlıklarından biri eksik.' : 'One or more standard headings (Experience, Education, Skills) not clearly labeled.')
    },
    {
      pass: goodLength,
      label: lang === 'tr' ? `Kelime Uzunluğu (${wordCount} kelime)` : `Resume Length (${wordCount} words)`,
      detail: goodLength
        ? (lang === 'tr' ? '1–2 sayfalık ideal ATS aralığında (260–1150 kelime).' : 'Right inside the ideal 1–2 page ATS range (260–1150 words).')
        : (lang === 'tr' ? 'Çok kısa veya çok uzun; ideal aralık 350–900 kelimedir.' : 'Too short or too long; aim for 350–900 words.')
    },
    {
      pass: metricCount >= 3,
      label: lang === 'tr' ? `Ölçülebilir Metrikler (${metricCount} adet)` : `Quantified Metrics (${metricCount} found)`,
      detail: metricCount >= 3
        ? (lang === 'tr' ? 'Başarılar sayılarla desteklenmiş.' : 'Accomplishments are backed by measurable numbers.')
        : (lang === 'tr' ? 'En az 3–5 maddede %, sayı veya gelir/zaman etkisi ekleyin.' : 'Add %, $, or numeric impact to at least 3–5 bullet points.')
    },
    {
      pass: noCliches,
      label: lang === 'tr' ? 'Klişe / Boş Sıfat Kontrolü' : 'Cliché Buzzword Check',
      detail: noCliches
        ? (lang === 'tr' ? 'Gereksiz klişe sıfatlar kullanılmamış.' : 'Clean, concrete language without filler clichés.')
        : (lang === 'tr' ? `Bulunan klişeler: ${foundCliches.join(', ')}` : `Clichés found: ${foundCliches.join(', ')}`)
    }
  ];

  return {
    overallScore,
    dimensions: {
      keywords: keywordScore,
      impact: impactScore,
      structure: structureScore,
      formatting: formattingScore,
      role: roleScore
    },
    wordCount,
    metricCount,
    strongVerbHits,
    reqYears,
    estYears,
    targetTitlePreview: jdFirstLine.slice(0, 72) || 'Target Role',
    matchedKeywords,
    missingKeywords,
    weakBullets,
    checks
  };
}

  window.RP.analyzeResumeAgainstJd = analyzeResumeAgainstJd;
})();
