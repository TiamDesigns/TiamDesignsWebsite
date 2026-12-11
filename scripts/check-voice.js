// Checks HTML pages against .agents/rules/portfolio-voice-guidelines.md:
//   Hard errors (fail exit code 1):
//     1. Banned corporate jargon, AI-isms, and hype/fluff in visible <main> copy.
//     2. Exclamation marks (!) inside body copy (<p>, <li>, <figcaption>, etc.).
//     3. Third-person self-references (e.g. "Tiam designed...") in <main> prose.
//   Warnings (reported & factored into the 0-10 score; fail only with --strict):
//     4. Sentences > 25 words in <main> prose.
//     5. Paragraphs (<p>) with > 4 sentences.
//     6. Em-dashes (—) inside <main> body prose (notes, titles, and taglines are exempt).
//     7. Semicolons (;) in <main> prose sentences (when > 1 per page or inside prose).
//     8. Uncontracted formal phrases (e.g. "I am", "do not") in <main> prose.
//     9. US-vs-Canadian spelling drift (e.g. "color", "fulfillment", "centered").
//    10. Third-person self-references in meta descriptions, JSON-LD, or Author rows.
const fs = require('fs');
const path = require('path');

function parseDocument(html) {
  if (typeof globalThis.DOMParser === 'function') {
    return new globalThis.DOMParser().parseFromString(html, 'text/html');
  }
  const { JSDOM } = require('jsdom');
  return new JSDOM(html).window.document;
}

const BANNED_RULES = [
  {
    id: 'leverage',
    label: 'leverage',
    regex: /\bleverag(?:e|ed|es|ing)\b/gi,
    exempt: (ctx) => /\b(?:for|mechanical)\s+leverage\b/i.test(ctx)
  },
  { id: 'synergy', label: 'synergy', regex: /\bsynerg(?:y|ies|istic)\b/gi },
  { id: 'spearhead', label: 'spearhead', regex: /\bspearhead(?:ed|ing|s)?\b/gi },
  { id: 'utilize', label: 'utilize', regex: /\butiliz(?:e|ed|es|ing|ation)\b/gi },
  { id: 'facilitate', label: 'facilitate', regex: /\bfacilitat(?:e|ed|es|ing)\b/gi },
  { id: 'optimize', label: 'optimize', regex: /\boptimiz(?:e|ed|es|ing|ation)\b/gi },
  { id: 'streamline', label: 'streamline', regex: /\bstreamlin(?:e|ed|es|ing)\b/gi },
  { id: 'robust', label: 'robust', regex: /\brobust\b/gi },
  { id: 'seamless', label: 'seamless', regex: /\bseamless(?:ly)?\b/gi },
  { id: 'holistic', label: 'holistic', regex: /\bholistic(?:ally)?\b/gi },
  { id: 'delve', label: 'delve', regex: /\bdelv(?:e|ed|es|ing)\b/gi },
  { id: 'tapestry', label: 'tapestry', regex: /\btapestry\b/gi },
  { id: 'testament', label: 'testament', regex: /\btestament\b/gi },
  { id: 'elevate', label: 'elevate', regex: /\belevat(?:e|ed|es|ing)\b/gi },
  { id: 'craft-verb', label: 'craft (verb)', regex: /\b(?:to\s+craft|crafted|crafting)\b/gi },
  { id: 'landscape', label: 'landscape', regex: /\blandscape\b/gi },
  { id: 'game-changer', label: 'game-changer', regex: /\bgame[- ]changer\b/gi },
  {
    id: 'not-just-x-y',
    label: 'not just X, it\'s Y',
    regex: /\bnot\s+just\b[^.!?]{1,80}(?:,\s*(?:it's|it is)|;\s*|\bbut\b)/gi
  },
  { id: 'fast-paced', label: "in today's fast-paced world", regex: /\bin\s+today'?s\s+fast[- ]paced\s+world\b/gi },
  { id: 'intersection-of', label: 'at the intersection of', regex: /\bat\s+the\s+intersection\s+of\b/gi },
  { id: 'passionate', label: 'passionate', regex: /\bpassionate(?:ly)?\b/gi },
  { id: 'ninja', label: 'ninja', regex: /\bninja\b/gi },
  { id: 'guru', label: 'guru', regex: /\bguru\b/gi },
  { id: 'rockstar', label: 'rockstar', regex: /\brockstar\b/gi },
  { id: 'visionary', label: 'visionary', regex: /\bvisionary\b/gi },
  { id: 'cutting-edge', label: 'cutting-edge', regex: /\bcutting[- ]edge\b/gi },
  { id: 'world-class', label: 'world-class', regex: /\bworld[- ]class\b/gi },
  { id: 'revolutionary', label: 'revolutionary', regex: /\brevolutionary\b/gi }
];

const UNCONTRACTED_REGEX = /\b(I am|I have|I will|I would|do not|does not|did not|cannot|can not|could not|would not|should not|it is|that is|there is|they are|we are|we have|was not|were not|is not|are not|has not|have not|will not)\b/g;

const US_SPELLING_RULES = [
  { label: 'color -> colour', regex: /\bcolor(?:s|ed|ing|way|ways)?\b/gi },
  { label: 'fulfillment -> fulfilment', regex: /\bfulfillment\b/gi },
  { label: 'centered -> centred', regex: /\bcentered\b/gi },
  { label: 'behavior -> behaviour', regex: /\bbehavior(?:s|al)?\b/gi }
];

const THIRD_PERSON_PROSE_REGEX = /\bTiam(?:'s)?\s+(?:is|was|has|had|designed|built|led|caught|made|created|works|worked|wrote|ran|runs)\b/g;
const THIRD_PERSON_META_REGEX = /\bTiam(?!\s+Designs\b)(?:'s|\s+(?:Bennett|Morrow-Rogers|is|was|has|had|designed|built|led|caught|made|created|works|worked|wrote|ran|runs|'\w+))?\b/i;

function normalizeText(str) {
  return (str || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function splitSentences(text) {
  const cleaned = normalizeText(text);
  if (!cleaned) return [];
  // Protect common abbreviations/decimals from naive splits
  const protectedText = cleaned
    .replace(/\b(e\.g|i\.e|vs|Dr|Prof|Fig|No|St|Rev)\./gi, '$1__DOT__')
    .replace(/(\d)\.(\d)/g, '$1__DOT__$2');
  return protectedText
    .split(/(?<=[.!?])\s+/)
    .map(s => s.replace(/__DOT__/g, '.').trim())
    .filter(Boolean);
}

function countWords(sentence) {
  return sentence.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
}

function stripNonVisible(node) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll('script, style, svg').forEach(el => el.remove());
  return clone;
}

function isEmDashExempt(el) {
  if (!el) return false;
  if (/^H[1-6]$/.test(el.tagName)) return true;
  if (el.closest('h1, h2, h3, h4, h5, h6')) return true;
  if (el.matches('figcaption, .hero-kicker, .card-tag, .eyebrow, .form-note, .course-desc, .project-tag, .project-credit, .team-label, .eng-card-badge, .arch-tag')) {
    return true;
  }
  if (el.closest('figcaption, .hero-kicker, .card-tag, .eyebrow, .form-note, .course-desc')) {
    return true;
  }
  return false;
}

function analyzeHtml(html, filename = 'page.html') {
  const doc = parseDocument(html);
  const main = doc.querySelector('main');

  const errors = [];
  const warnings = [];
  const counts = {
    bannedWords: 0,
    bodyExclamations: 0,
    thirdPersonProse: 0,
    thirdPersonMeta: 0,
    longSentences: 0,
    longParagraphs: 0,
    bodyEmDashes: 0,
    semicolons: 0,
    uncontracted: 0,
    usSpelling: 0
  };

  if (main) {
    const cleanMain = stripNonVisible(main);
    const mainText = normalizeText(cleanMain.textContent);

    // 1. Banned words / AI clichés
    for (const rule of BANNED_RULES) {
      let match;
      rule.regex.lastIndex = 0;
      while ((match = rule.regex.exec(mainText)) !== null) {
        const start = Math.max(0, match.index - 28);
        const end = Math.min(mainText.length, match.index + match[0].length + 28);
        const snippet = mainText.slice(start, end);
        if (rule.exempt && rule.exempt(snippet)) continue;
        counts.bannedWords += 1;
        errors.push(`${filename}: banned term "${rule.label}" in "...${snippet}..."`);
      }
    }

    // 2. Third-person prose in <main>
    let tpMatch;
    THIRD_PERSON_PROSE_REGEX.lastIndex = 0;
    while ((tpMatch = THIRD_PERSON_PROSE_REGEX.exec(mainText)) !== null) {
      counts.thirdPersonProse += 1;
      errors.push(`${filename}: third-person self-reference "${tpMatch[0]}" in <main>`);
    }

    // Inspect prose blocks inside <main>
    const proseBlocks = cleanMain.querySelectorAll('p, li, .callout-box, .step-text, figcaption');
    const seenBlocks = new Set();
    const semicolonBlocks = [];

    proseBlocks.forEach((el) => {
      // Avoid double-counting nested <p> inside <li> or .callout-box if parent already scanned
      if (el.querySelector('p, li')) return;
      const text = normalizeText(el.textContent);
      if (!text || seenBlocks.has(text)) return;
      seenBlocks.add(text);

      // 3. Exclamation marks in body prose (exempt buttons/CTAs)
      if (!el.closest('a.btn, button')) {
        const exclMatches = text.match(/!/g);
        if (exclMatches) {
          counts.bodyExclamations += exclMatches.length;
          errors.push(`${filename}: exclamation mark in body copy ("${text.slice(0, 80)}")`);
        }
      }

      // 4. Paragraph sentence count (> 4 sentences on <p>)
      const sentences = splitSentences(text);
      if (el.tagName === 'P' && sentences.length > 4) {
        counts.longParagraphs += 1;
        warnings.push(`${filename}: paragraph has ${sentences.length} sentences (max 4): "${text.slice(0, 75)}..."`);
      }

      // 5. Sentences > 25 words
      sentences.forEach((sentence) => {
        const words = countWords(sentence);
        if (words > 25) {
          counts.longSentences += 1;
          warnings.push(`${filename}: ${words}-word sentence (>25w): "${sentence.slice(0, 85)}${sentence.length > 85 ? '...' : ''}"`);
        }
      });

      // 6. Em-dashes in body prose (exempting notes, titles, taglines, captions)
      if (!isEmDashExempt(el) && /\u2014/.test(text)) {
        const emCount = (text.match(/\u2014/g) || []).length;
        counts.bodyEmDashes += emCount;
        warnings.push(`${filename}: em-dash (—) in body prose (${emCount}x): "${text.slice(0, 80)}..."`);
      }

      // 7. Semicolons in prose (skip spec lists / tags where ; is list-like if desired, track all prose ;)
      if (el.tagName === 'P' || el.classList.contains('callout-box') || el.classList.contains('step-text')) {
        const semiMatches = text.match(/;/g);
        if (semiMatches) {
          semicolonBlocks.push({ count: semiMatches.length, preview: text.slice(0, 80) });
        }
      }

      // 8. Uncontracted formal phrasing
      if (!isEmDashExempt(el) || el.tagName === 'P') {
        let uMatch;
        UNCONTRACTED_REGEX.lastIndex = 0;
        while ((uMatch = UNCONTRACTED_REGEX.exec(text)) !== null) {
          counts.uncontracted += 1;
          warnings.push(`${filename}: uncontracted "${uMatch[0]}" in "${text.slice(0, 75)}..."`);
        }
      }

      // 9. US vs Canadian spelling
      for (const sRule of US_SPELLING_RULES) {
        let sMatch;
        sRule.regex.lastIndex = 0;
        while ((sMatch = sRule.regex.exec(text)) !== null) {
          counts.usSpelling += 1;
          warnings.push(`${filename}: US spelling "${sMatch[0]}" (${sRule.label}) in "${text.slice(0, 75)}..."`);
        }
      }
    });

    const totalSemis = semicolonBlocks.reduce((sum, b) => sum + b.count, 0);
    if (totalSemis > 1) {
      counts.semicolons = totalSemis;
      semicolonBlocks.forEach((b) => {
        warnings.push(`${filename}: semicolon in prose (${b.count}x): "${b.preview}..."`);
      });
    }

    // Check Author spec row in <main>
    cleanMain.querySelectorAll('.tech-list li').forEach((li) => {
      const title = normalizeText(li.querySelector('.tech-title')?.textContent);
      const desc = normalizeText(li.querySelector('.tech-desc')?.textContent);
      if (/^author$/i.test(title) && THIRD_PERSON_META_REGEX.test(desc)) {
        counts.thirdPersonMeta += 1;
        warnings.push(`${filename}: third-person Author spec row ("${desc}")`);
      }
    });
  }

  // 10. Third-person self-reference in meta descriptions & JSON-LD
  const metaDesc = doc.querySelector('meta[name="description"]')?.getAttribute('content') || '';
  const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';
  [
    ['meta[name="description"]', metaDesc],
    ['meta[property="og:description"]', ogDesc]
  ].forEach(([tag, val]) => {
    if (THIRD_PERSON_META_REGEX.test(val)) {
      counts.thirdPersonMeta += 1;
      warnings.push(`${filename}: third-person self-reference in ${tag}`);
    }
  });

  doc.querySelectorAll('script[type="application/ld+json"]').forEach((sc) => {
    try {
      const parsed = JSON.parse(sc.textContent);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      items.forEach((item) => {
        if (item && typeof item.description === 'string' && THIRD_PERSON_META_REGEX.test(item.description)) {
          counts.thirdPersonMeta += 1;
          warnings.push(`${filename}: third-person self-reference in JSON-LD description`);
        }
      });
    } catch {
      // Ignore invalid JSON-LD here; html/build checks handle syntax
    }
  });

  // Compute mechanical score (0.0 - 10.0)
  let score = 10.0;
  score -= counts.bannedWords * 2.0;
  score -= counts.bodyExclamations * 1.0;
  score -= counts.thirdPersonProse * 1.0;
  score -= Math.min(0.9, counts.thirdPersonMeta * 0.3);
  score -= Math.min(2.5, counts.longSentences * 0.15);
  score -= counts.longParagraphs * 0.4;
  score -= counts.bodyEmDashes * 0.3;
  score -= Math.min(0.9, counts.semicolons * 0.15);
  score -= Math.min(0.8, counts.uncontracted * 0.2);
  score -= Math.min(0.8, counts.usSpelling * 0.2);
  score = Math.max(0, Math.round(score * 10) / 10);

  return {
    filename,
    score,
    counts,
    errors,
    warnings
  };
}

function analyzeFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  return analyzeHtml(html, path.basename(filePath));
}

function runCli(argv = process.argv.slice(2)) {
  const strict = argv.includes('--strict');
  const jsonOut = argv.includes('--json');
  const fileArgs = argv.filter(a => !a.startsWith('-'));

  const root = path.resolve(__dirname, '..');
  const targets = fileArgs.length
    ? fileArgs.map(f => path.resolve(process.cwd(), f))
    : fs.readdirSync(root).filter(f => f.endsWith('.html')).sort().map(f => path.join(root, f));

  if (!targets.length) {
    console.error('No HTML files found to check.');
    process.exit(1);
  }

  const results = targets.map(analyzeFile);
  const totalErrors = results.reduce((s, r) => s + r.errors.length, 0);
  const totalWarnings = results.reduce((s, r) => s + r.warnings.length, 0);
  const avgScore = Math.round((results.reduce((s, r) => s + r.score, 0) / results.length) * 10) / 10;

  if (jsonOut) {
    console.log(JSON.stringify({ averageScore: avgScore, totalErrors, totalWarnings, pages: results }, null, 2));
  } else {
    console.log('Voice Check Summary (.agents/rules/portfolio-voice-guidelines.md)');
    console.log('Page                 | Score | Errors | Warnings | >25w | Em-dash | Uncontr. | US-Spell | 3rd-Person');
    console.log('---------------------+-------+--------+----------+------+---------+----------+----------+-----------');
    for (const r of results) {
      const c = r.counts;
      const thirdP = c.thirdPersonProse + c.thirdPersonMeta;
      console.log(
        `${r.filename.padEnd(20)} | ${r.score.toFixed(1).padStart(5)} | ${String(r.errors.length).padStart(6)} | ${String(r.warnings.length).padStart(8)} | ${String(c.longSentences).padStart(4)} | ${String(c.bodyEmDashes).padStart(7)} | ${String(c.uncontracted).padStart(8)} | ${String(c.usSpelling).padStart(8)} | ${String(thirdP).padStart(10)}`
      );
    }
    console.log(`Average mechanical voice score: ${avgScore.toFixed(1)}/10 (${results.length} pages, ${totalErrors} errors, ${totalWarnings} warnings)`);
    for (const r of results) {
      for (const e of r.errors) console.log(`::error::${e}`);
      for (const w of r.warnings) console.log(`::warning::${w}`);
    }
  }

  const failed = totalErrors > 0 || (strict && totalWarnings > 0);
  process.exit(failed ? 1 : 0);
}

if (require.main === module) {
  runCli();
}

module.exports = { analyzeHtml, analyzeFile, BANNED_RULES, US_SPELLING_RULES };
