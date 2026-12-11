/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
const stylesCss = fs.readFileSync(path.join(root, 'assets', 'styles.css'), 'utf8');
const headersFile = fs.readFileSync(path.join(root, '_headers'), 'utf8');

describe('Site quality guards', () => {
  describe.each(pages)('%s', (page) => {
    const html = fs.readFileSync(path.join(root, page), 'utf8');

    it('encodes spaces in srcset URLs so WebP sources are not discarded', () => {
      document.documentElement.innerHTML = html;
      document.querySelectorAll('[srcset]').forEach(el => {
        el.getAttribute('srcset').split(',').forEach(candidate => {
          const url = candidate.trim().replace(/\s+\d+(\.\d+)?[wx]$/, '');
          expect(url).not.toMatch(/\s/);
        });
      });
    });

    it('encodes spaces in local href and src URLs', () => {
      document.documentElement.innerHTML = html;
      document.querySelectorAll('[href], [src]').forEach(el => {
        const val = el.getAttribute('href') || el.getAttribute('src') || '';
        if (val && !val.startsWith('http') && !val.startsWith('#') && !val.startsWith('mailto:') && !val.startsWith('tel:')) {
          expect(val).not.toMatch(/\s/);
        }
      });
    });

    it('has a skip link and main landmark id', () => {
      document.documentElement.innerHTML = html;
      const skip = document.querySelector('a.skip-link[href="#main"]');
      const main = document.querySelector('main#main');
      expect(skip).not.toBeNull();
      expect(main).not.toBeNull();
    });

    it('does not use inline onload handlers or mismatched aria-label overrides', () => {
      expect(html).not.toMatch(/\bonload=/i);
      document.documentElement.innerHTML = html;
      document.querySelectorAll('.card-link-wrapper, #toggle-3d-controls').forEach(el => {
        expect(el.hasAttribute('aria-label')).toBe(false);
      });
    });

    it('uses Subresource Integrity on all jsDelivr Three.js scripts', () => {
      document.documentElement.innerHTML = html;
      document.querySelectorAll('script[src*="cdn.jsdelivr.net"]').forEach(el => {
        expect(el.getAttribute('integrity')).toMatch(/^sha384-/);
        expect(el.getAttribute('crossorigin')).toBe('anonymous');
      });
    });

    it('has a social preview image and description', () => {
      expect(html).toMatch(/<meta property="og:image" content="https:\/\/[^"]+"/);
      expect(html).toMatch(/<meta name="description"\s+content="[^"]+"/);
    });

    it('does not disable caching with meta tags', () => {
      expect(html).not.toMatch(/http-equiv="(Cache-Control|Pragma|Expires)"/);
    });
  });

  it('honours prefers-reduced-motion in CSS', () => {
    expect(stylesCss).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });

  it('defines @keyframes spin and scroll-margin-top in CSS', () => {
    expect(stylesCss).toMatch(/@keyframes spin\b/);
    expect(stylesCss).toMatch(/scroll-margin-top:/);
  });

  it('configures standard HTTP security headers in _headers', () => {
    expect(headersFile).toContain('Strict-Transport-Security:');
    expect(headersFile).toContain('X-Frame-Options:');
    expect(headersFile).toContain('X-Content-Type-Options:');
    expect(headersFile).toContain('Permissions-Policy:');
    expect(headersFile).toContain('Content-Security-Policy:');
  });

  it('fills project card images without white letterbox bars', () => {
    expect(stylesCss).toMatch(/\.project-hero img\s*\{[^}]*object-fit:\s*cover;/);
    expect(stylesCss).not.toMatch(/\.project-hero img\s*\{[^}]*object-fit:\s*contain;/);
  });

  it('builds hero work card chamfer frames with ::after and .hero-work-body', () => {
    expect(stylesCss).toContain('.hero-work-item::after');
    expect(stylesCss).toContain('.hero-work-body');
  });

  it('does not define circular scrollbar or overlay CSS variables in light mode', () => {
    expect(stylesCss).not.toMatch(/--scrollbar:\s*var\(--scrollbar\)/);
    expect(stylesCss).not.toMatch(/--overlay:\s*var\(--overlay\)/);
  });

  it('omits role timeline phrasing like summer 2027 from index.html and llms.txt', () => {
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const llmsTxt = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8');
    expect(indexHtml).not.toMatch(/summer\s+2027/i);
    expect(llmsTxt).not.toMatch(/summer\s+2027/i);
  });

  it('spaces stacked media figures via flex gap and specific tech-figure--spaced rules', () => {
    expect(stylesCss).toMatch(/\.overview-media[\s\S]*?display:\s*flex;[\s\S]*?gap:\s*1\.75rem;/);
    expect(stylesCss).toMatch(/\.overview-media\s+figure\.tech-figure--spaced/);
  });

  it('removes green palette literals from CSS and hero canvas script', () => {
    const heroCanvasJs = fs.readFileSync(path.join(root, 'assets', 'hero-canvas.js'), 'utf8');
    expect(stylesCss).not.toMatch(/#(4d7030|3d5926|31491e|8bb85a|9cc86b|7aa64b)\b/i);
    expect(heroCanvasJs).not.toMatch(/77,\s*112,\s*48|139,\s*184,\s*90/);
  });

  it('defines structural chassis rails, hex fasteners, glassmorphism bezels, and inset panel tokens', () => {
    expect(stylesCss).toContain('--seam-line:');
    expect(stylesCss).toContain('--hex-fastener:');
    expect(stylesCss).toContain('--bezel-glass:');
    expect(stylesCss).toContain('--glass-frost-texture:');
    expect(stylesCss).toContain('--bezel-glow-core:');
    expect(stylesCss).toContain('--chamfer-xl-collar:');
    expect(stylesCss).toContain('--inset-panel-bg:');
    expect(stylesCss).toContain('--chamfer-xl:');
    expect(stylesCss).toMatch(/\.section::before,\s*\.site-footer::before/);
    expect(stylesCss).toMatch(/\.section::after,\s*\.site-footer::after/);
  });

  it('wraps every home project card metadata block in a contrasting inset spec card without arrow icons', () => {
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    document.documentElement.innerHTML = indexHtml;
    const cards = document.querySelectorAll('.project-card');
    expect(cards.length).toBe(6);
    cards.forEach((card) => {
      expect(card.querySelector('.project-card-spec')).not.toBeNull();
      expect(card.querySelector('.project-card-arrow')).toBeNull();
    });
  });

  it('keeps chassis rails clear of hero sections and the scrolling discipline banner', () => {
    expect(stylesCss).not.toMatch(/\.hero::before\s*\{/);
    expect(stylesCss).toMatch(/\.hero\s*\+\s*\.section::after\s*\{\s*display:\s*none;\s*\}/);
  });

  it('keeps landing hero work cards stationary on hover', () => {
    expect(stylesCss).not.toMatch(/\.hero-work-item:hover\s*\{[^}]*translateY/);
  });

  it('gives each project page an animated shape-constrained inline SVG hero background and flush figure styling', () => {
    const projectHeroClasses = [
      ['sample-subway.html', 'hero--sample-subway'],
      ['Titan65.html', 'hero--titan65'],
      ['lockable.html', 'hero--lockable'],
      ['dachshund70.html', 'hero--dachshund70'],
      ['thesis-project.html', 'hero--thesis'],
      ['ceg3136-summative.html', 'hero--ceg3136']
    ];
    projectHeroClasses.forEach(([file, cls]) => {
      const html = fs.readFileSync(path.join(root, file), 'utf8');
      document.documentElement.innerHTML = html;
      const hero = document.querySelector(`section.hero.${cls}`);
      expect(hero).not.toBeNull();
      expect(hero.querySelector('svg.hero-bg-svg')).not.toBeNull();
    });
    expect(stylesCss).toContain('.hero-bg-svg');
    expect(stylesCss).not.toMatch(/figure\s+picture[\s\S]*?background:\s*var\(--border-bold\)/);
  });

  it('uses one unified bright orange (#e45a1e) across themes, hero canvas, and favicon', () => {
    const heroCanvasJs = fs.readFileSync(path.join(root, 'assets', 'hero-canvas.js'), 'utf8');
    const faviconSvg = fs.readFileSync(path.join(root, 'assets', 'favicon.svg'), 'utf8');
    expect(stylesCss).toMatch(/--terracotta:\s*#e45a1e;/);
    expect(stylesCss).not.toMatch(/--terracotta:\s*#(ad4314|e58a5e);/i);
    expect(heroCanvasJs).toContain("accent: '228, 90, 30'");
    expect(faviconSvg).toContain('#e45a1e');
  });

  it('preserves full 8-sided chamfered outer rims without rectangular inset borders on glass bezels', () => {
    expect(stylesCss).not.toMatch(/\.hero-work-item::after\s*\{[^}]*box-shadow:\s*inset/);
    expect(stylesCss).not.toMatch(/figure::after[^{]*\{[^}]*box-shadow:\s*inset/);
    expect(stylesCss).not.toMatch(/\.model-viewer-stage,\s*\.model-viewer-fallback\s*\{[^}]*border:\s*1px/);
  });

  it('keeps image brightness uniform without multiply dimming, uses clean hex bolts without an extra ring, and defines section part-line gaps', () => {
    expect(stylesCss).not.toMatch(/\.img-matte\s+img\s*\{[^}]*mix-blend-mode:\s*multiply/);
    expect(stylesCss).not.toMatch(/--hex-fastener:[^;]*r='6\.5'/);
    expect(stylesCss).toContain('--part-line-gap:');
  });

  it('animates all five project hero SVG backgrounds smoothly and respects prefers-reduced-motion', () => {
    ['bgSpinCW', 'bgSpinCCW', 'bgFlowFwd', 'bgFlowLine', 'bgSwingCounter'].forEach((kf) => {
      expect(stylesCss).toMatch(new RegExp(`@keyframes\\s+${kf}\\b`));
    });
    expect(stylesCss).toContain('.hero-bg-svg.is-js-animated');
    expect(stylesCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.hero-bg-svg\s+\*/);
  });

  it('uses unified background-image 24px countersunk bolt seams and chamfered hero reticle framing', () => {
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    document.documentElement.innerHTML = indexHtml;
    const status = document.querySelector('.hero-status');
    expect(status).not.toBeNull();
    expect(status.querySelector('.hero-status-dot')).not.toBeNull();
    expect(status.querySelector('[data-role-typewriter]')).not.toBeNull();
    expect(status.querySelector('.hero-status-cursor')).not.toBeNull();
    expect(document.querySelectorAll('.hero-reticle .hero-reticle-corner').length).toBe(4);
    expect(stylesCss).toMatch(/@keyframes\s+statusDotPulse\b/);
    expect(stylesCss).toContain('--part-line-edge:');
    expect(stylesCss).toContain('linear-gradient(to right, var(--part-line-edge)');
    expect(stylesCss).toMatch(/--hex-fastener:[^;]*width='24' height='24'/);
    expect(stylesCss).not.toMatch(/@media\s*\(max-width:\s*1240px\)\s*\{[\s\S]*?display:\s*none/);
  });

  it('defaults unconditionally to light theme without prefers-color-scheme: dark overrides', () => {
    expect(stylesCss).not.toMatch(/@media\s*\(prefers-color-scheme:\s*dark\)/);
    pages.forEach((page) => {
      const html = fs.readFileSync(path.join(root, page), 'utf8');
      document.documentElement.innerHTML = html;
      const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
      expect(themeMetas.length).toBe(1);
      expect(themeMetas[0].getAttribute('content')).toBe('#ebedf0');
      expect(themeMetas[0].hasAttribute('media')).toBe(false);
    });
  });

  it('pulses project card glow on hover/focus, keeps project cards stationary, and adds projects reticle corners', () => {
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    document.documentElement.innerHTML = indexHtml;
    const frame = document.querySelector('.projects-frame');
    expect(frame).not.toBeNull();
    expect(frame.querySelectorAll('.projects-reticle .projects-reticle-corner').length).toBe(4);
    expect(stylesCss).toMatch(/@keyframes\s+projectCardGlowPulse\b/);
    expect(stylesCss).not.toMatch(/\.project-card:hover\s*\{[^}]*translateY/);
    expect(stylesCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.project-card:hover\s+\.card-link-wrapper/);
  });
});
