// Copies only the public site into dist/ so tooling (tests, package files,
// configs) and unreferenced source assets are not deployed. Every linked
// downloadable (CAD, spreadsheets, PDFs, 3D GLBs) and page asset is kept.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outDir = path.resolve(root, process.argv[2] || 'dist');

const ROOT_FILES = ['robots.txt', 'sitemap.xml', '_headers', '_redirects', 'llms.txt', 'manifest.webmanifest', '404.html'];
const ROOT_DIRS = ['.well-known'];
const SITE_ORIGIN = 'https://tiamdesigns.com/';

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function normalizeAssetPath(raw) {
  let clean = raw.trim();
  if (clean.startsWith(SITE_ORIGIN)) {
    clean = clean.slice(SITE_ORIGIN.length);
  }
  clean = clean.split('?')[0].split('#')[0];
  try {
    clean = decodeURIComponent(clean);
  } catch (e) {
    // Keep as-is if malformed URI encoding
  }
  return clean.replace(/\\/g, '/').replace(/^\/+/, '');
}

function collectReferencedAssets(pages) {
  const referenced = new Set();

  const textInputs = [
    ...pages.map(p => ({ file: p, base: '' })),
    ...['llms.txt', 'manifest.webmanifest']
      .filter(f => fs.existsSync(path.join(root, f)))
      .map(f => ({ file: f, base: '' })),
    { file: 'assets/styles.css', base: 'assets/' }
  ];

  const assetsDir = path.join(root, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.js') && entry.name !== 'anime.min.js') {
        textInputs.push({ file: `assets/${entry.name}`, base: '' });
      }
    }
  }

  for (const { file, base } of textInputs) {
    const fullPath = path.join(root, file);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, 'utf8');

    // 1. Direct assets/... references (HTML, JS, JSON, Markdown, CSS)
    const directMatches = content.matchAll(/(?:https:\/\/tiamdesigns\.com\/)?(assets\/[^\s"'`),>]+)/g);
    for (const m of directMatches) {
      referenced.add(normalizeAssetPath(m[1]));
    }

    // 2. Quoted assets/... paths that may contain literal spaces
    const quotedMatches = content.matchAll(/["']((?:https:\/\/tiamdesigns\.com\/)?assets\/[^"']+)["']/g);
    for (const m of quotedMatches) {
      referenced.add(normalizeAssetPath(m[1]));
    }

    // 3. CSS url(...) relative to assets/
    if (base === 'assets/') {
      const urlMatches = content.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g);
      for (const m of urlMatches) {
        const ref = m[1].trim();
        if (!ref || ref.startsWith('data:') || ref.startsWith('http')) continue;
        const resolved = ref.startsWith('assets/') ? ref : `assets/${ref.replace(/^\.?\//, '')}`;
        referenced.add(normalizeAssetPath(resolved));
      }
    }
  }

  // Always include social preview images and tailored resume PDFs
  const ogDir = path.join(root, 'assets', 'og');
  if (fs.existsSync(ogDir)) {
    for (const entry of fs.readdirSync(ogDir, { withFileTypes: true })) {
      if (entry.isFile()) referenced.add(`assets/og/${entry.name}`);
    }
  }
  if (fs.existsSync(assetsDir)) {
    for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
      if (entry.isFile() && /^TiamBennett_Resume.*\.pdf$/i.test(entry.name)) {
        referenced.add(`assets/${entry.name}`);
      }
    }
  }

  return referenced;
}

function minifyCss(css) {
  const strings = [];
  let out = '';
  let i = 0;

  while (i < css.length) {
    const ch = css[i];
    const next = css[i + 1];

    // Strip /* ... */ comments outside string literals
    if (ch === '/' && next === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) break;
      i = end + 2;
      continue;
    }

    // Preserve quoted strings verbatim
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < css.length) {
        if (css[j] === '\\') {
          j += 2;
          continue;
        }
        if (css[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      const token = `__STR_${strings.length}__`;
      strings.push(css.slice(i, j));
      out += token;
      i = j;
      continue;
    }

    out += ch;
    i += 1;
  }

  out = out
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .trim();

  return out.replace(/__STR_(\d+)__/g, (_, idx) => strings[Number(idx)]);
}

function build() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
  const rootFiles = new Set([...pages, ...ROOT_FILES]);
  for (const file of rootFiles) {
    const from = path.join(root, file);
    if (fs.existsSync(from)) fs.copyFileSync(from, path.join(outDir, file));
  }

  for (const dir of ROOT_DIRS) {
    copyDir(path.join(root, dir), path.join(outDir, dir));
  }

  const referencedAssets = collectReferencedAssets(pages);
  let copiedAssets = 0;
  for (const relPath of referencedAssets) {
    const from = path.join(root, relPath);
    const to = path.join(outDir, relPath);
    if (!fs.existsSync(from) || !fs.statSync(from).isFile()) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (relPath === 'assets/styles.css') {
      const rawCss = fs.readFileSync(from, 'utf8');
      fs.writeFileSync(to, minifyCss(rawCss), 'utf8');
    } else {
      fs.copyFileSync(from, to);
    }
    copiedAssets += 1;
  }

  console.log(`Built ${pages.length} pages and ${copiedAssets} referenced assets into ${path.relative(root, outDir) || outDir}`);
}

if (require.main === module) build();

module.exports = { build, minifyCss, collectReferencedAssets };
