/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { analyzeHtml, analyzeFile } = require('../scripts/check-voice');

const root = path.join(__dirname, '..');
const guidelinesPath = path.join(root, '.agents', 'rules', 'portfolio-voice-guidelines.md');

describe('Portfolio voice guidelines & checker', () => {
  it('stores portfolio-voice-guidelines.md in .agents/rules/ with required rules', () => {
    expect(fs.existsSync(guidelinesPath)).toBe(true);
    const md = fs.readFileSync(guidelinesPath, 'utf8');
    expect(md).toContain('## 1. Core Voice Identity');
    expect(md).toContain('Pragmatic & Realist');
    expect(md).toContain('### Banned Words & AI Clichés');
    expect(md).toContain('Canadian English');
  });

  it('flags banned corporate jargon and AI-isms as hard errors', () => {
    const html = '<main><p>We delve into a revolutionary, passionate design at the intersection of hardware.</p></main>';
    const res = analyzeHtml(html, 'bad.html');
    expect(res.errors.length).toBeGreaterThanOrEqual(4);
    expect(res.counts.bannedWords).toBeGreaterThanOrEqual(4);
    expect(res.score).toBeLessThan(5);
  });

  it('exempts literal mechanical leverage while catching corporate leverage', () => {
    const literal = analyzeHtml('<main><p>We used a 35 mm knob for leverage.</p></main>', 'ok.html');
    expect(literal.counts.bannedWords).toBe(0);

    const jargon = analyzeHtml('<main><p>We leverage global synergies to ship faster.</p></main>', 'bad.html');
    expect(jargon.counts.bannedWords).toBeGreaterThanOrEqual(2);
  });

  it('allows em-dashes in titles, taglines, and notes while warning in body prose', () => {
    const allowed = analyzeHtml(
      '<main><h1>Titan65 &mdash; Keyboard</h1><p class="hero-kicker">ID &mdash; EE</p><p class="course-desc">Thesis &mdash; Dance</p></main>',
      'allowed.html'
    );
    expect(allowed.counts.bodyEmDashes).toBe(0);

    const prose = analyzeHtml('<main><p>We built four boards&mdash;and tested two of them.</p></main>', 'prose.html');
    expect(prose.counts.bodyEmDashes).toBe(1);
  });

  it('flags US spelling drift when Canadian spelling is expected', () => {
    const res = analyzeHtml('<main><p>We checked the color samples before fulfillment.</p></main>', 'us.html');
    expect(res.counts.usSpelling).toBe(2);
  });

  it('passes all current portfolio HTML pages with zero hard voice errors', () => {
    const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
    expect(pages.length).toBeGreaterThan(0);
    pages.forEach((page) => {
      const res = analyzeFile(path.join(root, page));
      expect(res.errors).toEqual([]);
    });
  });

  it('runs the CLI checker cleanly with exit code 0', () => {
    const out = execFileSync('node', [path.join(root, 'scripts', 'check-voice.js')], { encoding: 'utf8' });
    expect(out).toContain('Average mechanical voice score:');
    expect(out).toContain('0 errors');
  });
});
