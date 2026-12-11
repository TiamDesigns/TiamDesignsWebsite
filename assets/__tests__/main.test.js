/**
 * @jest-environment jsdom
 */

describe('openLightbox functionality', () => {
  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = `
      <div class="gallery-grid">
        <figure>
          <img id="test-img" src="test.jpg" alt="Test Alt Text" class="feature-image">
          <figcaption>Test Caption Text</figcaption>
        </figure>
      </div>
      <div class="gallery-grid">
        <figure>
          <img id="test-img-no-caption" src="test-nocaption.jpg" alt="Test Alt Text No Caption" class="feature-image">
        </figure>
      </div>
    `;

    // Global mocks
    window.IntersectionObserver = jest.fn().mockImplementation(() => ({
      observe: jest.fn(),
      unobserve: jest.fn(),
      disconnect: jest.fn()
    }));
    window.requestAnimationFrame = jest.fn();
    window.cancelAnimationFrame = jest.fn();

    // Force script to reload and bind events
    jest.resetModules();
  });

  it('should call anime if available and set image source and caption correctly', () => {
    // Mock anime
    window.anime = jest.fn((config) => {
      // Simulate the begin callback immediately for lightbox
      if (config.begin) {
        config.begin();
      }
    });
    window.anime.stagger = jest.fn();
    window.anime.set = jest.fn();
    window.anime.timeline = jest.fn(() => ({ add: jest.fn().mockReturnThis() }));
    window.anime.random = jest.fn();
    window.anime.remove = jest.fn();

    // Load main.js
    require('../main.js');

    // Trigger DOMContentLoaded so that main.js creates the lightbox
    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImg = document.getElementById('test-img');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const captionText = document.getElementById('lightbox-caption');

    // Clear previous anime calls during init
    window.anime.mockClear();

    // Click the image to open lightbox
    testImg.click();

    expect(window.anime).toHaveBeenCalledWith(expect.objectContaining({
      targets: lightbox,
      opacity: [0, 1]
    }));

    expect(lightbox.style.display).toBe('flex');
    expect(lightboxImg.src).toContain('test.jpg');
    expect(lightboxImg.alt).toBe('Test Alt Text');
    expect(captionText.textContent).toBe('Test Caption Text');
  });

  it('should fallback to direct DOM manipulation if anime is undefined', () => {
    // Remove anime
    window.anime = undefined;

    // Load main.js
    require('../main.js');

    // Trigger DOMContentLoaded
    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImgNoCaption = document.getElementById('test-img-no-caption');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const captionText = document.getElementById('lightbox-caption');

    testImgNoCaption.click();

    expect(lightbox.style.display).toBe('flex');
    expect(lightbox.style.opacity).toBe('1');
    expect(lightboxImg.src).toContain('test-nocaption.jpg');
    expect(lightboxImg.alt).toBe('Test Alt Text No Caption');
    expect(captionText.textContent).toBe('Test Alt Text No Caption'); // Fallback to alt
  });

  it('should set active class, pointerEvents, and lock body scroll on open', () => {
    window.anime = undefined;
    require('../main.js');

    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImg = document.getElementById('test-img');
    const lightbox = document.getElementById('lightbox');

    testImg.click();

    expect(lightbox.classList.contains('active')).toBe(true);
    expect(lightbox.style.pointerEvents).toBe('auto');
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('should close on close button click and unlock body scroll', () => {
    window.anime = undefined;
    require('../main.js');

    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImg = document.getElementById('test-img');
    const lightbox = document.getElementById('lightbox');
    const closeBtn = document.getElementById('lightbox-close');

    testImg.click();
    expect(lightbox.style.display).toBe('flex');
    expect(lightbox.classList.contains('active')).toBe(true);

    closeBtn.click();
    expect(lightbox.style.display).toBe('none');
    expect(lightbox.classList.contains('active')).toBe(false);
    expect(lightbox.style.pointerEvents).toBe('none');
    expect(document.body.style.overflow).toBe('');
  });

  it('should close on backdrop click outside content', () => {
    window.anime = undefined;
    require('../main.js');

    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImg = document.getElementById('test-img');
    const lightbox = document.getElementById('lightbox');

    testImg.click();
    expect(lightbox.style.display).toBe('flex');

    // Clicking directly on lightbox backdrop
    lightbox.click();
    expect(lightbox.style.display).toBe('none');
    expect(lightbox.classList.contains('active')).toBe(false);
  });

  it('should close when pressing the Escape key', () => {
    window.anime = undefined;
    require('../main.js');

    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImg = document.getElementById('test-img');
    const lightbox = document.getElementById('lightbox');

    testImg.click();
    expect(lightbox.style.display).toBe('flex');

    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    document.dispatchEvent(escapeEvent);

    expect(lightbox.style.display).toBe('none');
    expect(lightbox.classList.contains('active')).toBe(false);
  });

  it('should zoom in and out with zoom controls', () => {
    window.anime = undefined;
    require('../main.js');

    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImg = document.getElementById('test-img');
    const lightboxImg = document.getElementById('lightbox-img');
    const zoomInBtn = document.getElementById('lightbox-zoom-in');
    const zoomOutBtn = document.getElementById('lightbox-zoom-out');

    testImg.click();
    expect(lightboxImg.style.transform).toBe('translate(0px, 0px) scale(1)');

    // Zoom in once -> 1.5
    zoomInBtn.click();
    expect(lightboxImg.style.transform).toBe('translate(0px, 0px) scale(1.5)');
    expect(lightboxImg.style.cursor).toBe('grab');

    // Zoom in again -> 2
    zoomInBtn.click();
    expect(lightboxImg.style.transform).toBe('translate(0px, 0px) scale(2)');

    // Zoom out -> 1.5
    zoomOutBtn.click();
    expect(lightboxImg.style.transform).toBe('translate(0px, 0px) scale(1.5)');

    // Zoom out -> 1
    zoomOutBtn.click();
    expect(lightboxImg.style.transform).toBe('translate(0px, 0px) scale(1)');
    expect(lightboxImg.style.cursor).toBe('default');

    // Further zoom out should not decrease below 1
    zoomOutBtn.click();
    expect(lightboxImg.style.transform).toBe('translate(0px, 0px) scale(1)');
  });

  it('should pan image when dragging if zoomed in', () => {
    window.anime = undefined;
    require('../main.js');

    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);

    const testImg = document.getElementById('test-img');
    const lightboxImg = document.getElementById('lightbox-img');
    const zoomInBtn = document.getElementById('lightbox-zoom-in');

    testImg.click();

    // Try to drag without zoom -> should not drag
    const mousedownEvent1 = new MouseEvent('mousedown', { clientX: 100, clientY: 100, bubbles: true });
    lightboxImg.dispatchEvent(mousedownEvent1);
    expect(lightboxImg.style.cursor).toBe('default');

    // Zoom in
    zoomInBtn.click();
    expect(lightboxImg.style.cursor).toBe('grab');

    // Drag when zoomed
    const mousedownEvent2 = new MouseEvent('mousedown', { clientX: 100, clientY: 100, bubbles: true });
    lightboxImg.dispatchEvent(mousedownEvent2);
    expect(lightboxImg.style.cursor).toBe('grabbing');

    const mousemoveEvent = new MouseEvent('mousemove', { clientX: 150, clientY: 120, bubbles: true });
    window.dispatchEvent(mousemoveEvent);
    expect(lightboxImg.style.transform).toBe('translate(50px, 20px) scale(1.5)');

    const mouseupEvent = new MouseEvent('mouseup', { bubbles: true });
    window.dispatchEvent(mouseupEvent);
    expect(lightboxImg.style.cursor).toBe('grab');
  });
});

describe('initElasticOverscroll functionality', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div style="height: 2000px;">Content</div>`;
    Object.defineProperty(window, 'innerHeight', { value: 600, configurable: true });
    Object.defineProperty(document.body, 'scrollHeight', { value: 2000, configurable: true });
    Object.defineProperty(document.body, 'offsetHeight', { value: 2000, configurable: true });
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 2000, configurable: true });
    Object.defineProperty(document.documentElement, 'offsetHeight', { value: 2000, configurable: true });
    window.scrollY = 0;

    window.IntersectionObserver = jest.fn().mockImplementation(() => ({
      observe: jest.fn(),
      unobserve: jest.fn(),
      disconnect: jest.fn()
    }));
    window.requestAnimationFrame = jest.fn((cb) => cb());
    window.cancelAnimationFrame = jest.fn();

    jest.resetModules();
    require('../main.js');

    const event = document.createEvent('Event');
    event.initEvent('DOMContentLoaded', true, true);
    document.dispatchEvent(event);
  });

  it('should preserve native scrolling without blocking wheel events', () => {
    const wheelEvent = new WheelEvent('wheel', { deltaY: 50, cancelable: true });
    const preventDefaultSpy = jest.spyOn(wheelEvent, 'preventDefault');

    document.dispatchEvent(wheelEvent);

    expect(preventDefaultSpy).not.toHaveBeenCalled();
    expect(document.body.style.transform).toBe('');
  });
});

describe('initHeroBgMotion and initRoleTypewriter', () => {
  const originalMatchMedia = window.matchMedia;
  const originalRaf = window.requestAnimationFrame;
  const originalCancelRaf = window.cancelAnimationFrame;

  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = originalMatchMedia;
    window.requestAnimationFrame = originalRaf;
    window.cancelAnimationFrame = originalCancelRaf;
  });

  it('cycles roles with the typewriter and respects prefers-reduced-motion', () => {
    jest.useFakeTimers();
    window.matchMedia = jest.fn().mockImplementation(() => ({ matches: false }));
    document.body.innerHTML = `
      <p class="hero-status">
        <span class="hero-status-dot"></span>
        <span class="hero-status-label">Open to roles:</span>
        <span class="hero-status-role" data-role-typewriter data-roles="Alpha|Beta">Alpha</span>
        <span class="hero-status-cursor"></span>
      </p>
    `;

    jest.resetModules();
    require('../main.js');
    document.dispatchEvent(new Event('DOMContentLoaded'));

    const roleEl = document.querySelector('[data-role-typewriter]');
    expect(roleEl.textContent).toBe('Alpha');

    jest.advanceTimersByTime(4500);
    expect(roleEl.textContent).toBe('Beta');

    window.matchMedia = jest.fn().mockImplementation((q) => ({
      matches: q === '(prefers-reduced-motion: reduce)'
    }));
    document.body.innerHTML = `
      <p class="hero-status">
        <span class="hero-status-role" data-role-typewriter data-roles="Alpha|Beta">Alpha</span>
      </p>
    `;
    jest.resetModules();
    require('../main.js');
    document.dispatchEvent(new Event('DOMContentLoaded'));
    jest.advanceTimersByTime(4500);
    expect(document.querySelector('[data-role-typewriter]').textContent).toBe('Alpha');
  });

  it('drives weighted radial and flow transforms on hero SVGs when motion is allowed', () => {
    const rafCallbacks = [];
    window.matchMedia = jest.fn().mockImplementation(() => ({ matches: false }));
    window.requestAnimationFrame = jest.fn((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    window.cancelAnimationFrame = jest.fn();
    window.IntersectionObserver = jest.fn().mockImplementation(() => ({
      observe: jest.fn(),
      unobserve: jest.fn(),
      disconnect: jest.fn()
    }));

    document.body.innerHTML = `
      <section class="hero hero--sample-subway">
        <svg class="hero-bg-svg" viewBox="0 0 1440 820">
          <line x1="0" y1="220" x2="1040" y2="220" class="bg-flow bg-flow-line" />
          <g class="bg-spin bg-spin-cw-med"></g>
        </svg>
      </section>
    `;

    jest.resetModules();
    require('../main.js');
    document.dispatchEvent(new Event('DOMContentLoaded'));

    const svg = document.querySelector('.hero-bg-svg');
    const spinGroup = svg.querySelector('.bg-spin');
    const flowLine = svg.querySelector('.bg-flow-line');

    expect(svg.classList.contains('is-js-animated')).toBe(true);
    expect(rafCallbacks.length).toBeGreaterThan(0);

    rafCallbacks.shift()(100);
    rafCallbacks.shift()(250);

    expect(spinGroup.style.transform).toMatch(/^rotate\([-0-9.]+deg\) scale\([0-9.]+\)$/);
    expect(flowLine.style.strokeDashoffset).not.toBe('');

    window.matchMedia = jest.fn().mockImplementation((q) => ({
      matches: q === '(prefers-reduced-motion: reduce)'
    }));
    document.body.innerHTML = `
      <section class="hero hero--sample-subway">
        <svg class="hero-bg-svg" viewBox="0 0 1440 820">
          <g class="bg-spin bg-spin-cw-med"></g>
        </svg>
      </section>
    `;
    jest.resetModules();
    require('../main.js');
    document.dispatchEvent(new Event('DOMContentLoaded'));
    expect(document.querySelector('.hero-bg-svg').classList.contains('is-js-animated')).toBe(false);
  });

  it('locks chamfered hero reticle corners onto hovered work card and resets on mouseleave', () => {
    document.body.innerHTML = `
      <div class="hero-visual">
        <div class="hero-reticle" aria-hidden="true">
          <svg class="hero-reticle-corner hero-reticle-corner--tl" viewBox="0 0 28 28"></svg>
          <svg class="hero-reticle-corner hero-reticle-corner--tr" viewBox="0 0 28 28"></svg>
          <svg class="hero-reticle-corner hero-reticle-corner--bl" viewBox="0 0 28 28"></svg>
          <svg class="hero-reticle-corner hero-reticle-corner--br" viewBox="0 0 28 28"></svg>
        </div>
        <div class="hero-work">
          <a href="#a" class="hero-work-item">A</a>
          <a href="#b" class="hero-work-item">B</a>
        </div>
      </div>
    `;

    const visual = document.querySelector('.hero-visual');
    const work = document.querySelector('.hero-work');
    const cards = document.querySelectorAll('.hero-work-item');

    visual.getBoundingClientRect = () => ({ left: 100, top: 100, right: 580, bottom: 520, width: 480, height: 420 });
    cards[0].getBoundingClientRect = () => ({ left: 114, top: 114, right: 566, bottom: 300, width: 452, height: 186 });
    cards[1].getBoundingClientRect = () => ({ left: 114, top: 314, right: 334, bottom: 506, width: 220, height: 192 });

    jest.resetModules();
    require('../main.js');
    document.dispatchEvent(new Event('DOMContentLoaded'));

    const reticle = document.querySelector('.hero-reticle');
    const tl = document.querySelector('.hero-reticle-corner--tl');
    const tr = document.querySelector('.hero-reticle-corner--tr');
    const bl = document.querySelector('.hero-reticle-corner--bl');
    const br = document.querySelector('.hero-reticle-corner--br');

    cards[1].dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));

    expect(reticle.classList.contains('is-locked')).toBe(true);
    expect(tl.style.transform).toBe('translate3d(8.0px, 208.0px, 0)');
    expect(tr.style.transform).toBe('translate3d(-240.0px, 208.0px, 0)');
    expect(bl.style.transform).toBe('translate3d(8.0px, -8.0px, 0)');
    expect(br.style.transform).toBe('translate3d(-240.0px, -8.0px, 0)');

    work.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    expect(reticle.classList.contains('is-locked')).toBe(false);
    expect(tl.style.transform).toBe('');
    expect(br.style.transform).toBe('');
  });

  it('defaults to light theme regardless of OS dark preference and toggles to dark', () => {
    document.documentElement.removeAttribute('data-theme');
    localStorage.removeItem('td-theme');

    window.matchMedia = jest.fn().mockImplementation((q) => ({
      matches: q === '(prefers-color-scheme: dark)',
      addEventListener: jest.fn()
    }));

    document.head.innerHTML = `<meta name="theme-color" content="#ebedf0">`;
    document.body.innerHTML = `
      <button class="theme-toggle" type="button" aria-label="Switch to dark theme"></button>
    `;

    jest.resetModules();
    require('../main.js');

    const toggle = document.querySelector('.theme-toggle');
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
    expect(toggle.getAttribute('aria-label')).toBe('Switch to dark theme');
    expect(themeMeta.getAttribute('content')).toBe('#ebedf0');

    toggle.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('td-theme')).toBe('dark');
    expect(toggle.getAttribute('aria-label')).toBe('Switch to light theme');
    expect(themeMeta.getAttribute('content')).toBe('#12161f');

    toggle.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('td-theme')).toBe('light');
    expect(toggle.getAttribute('aria-label')).toBe('Switch to dark theme');
    expect(themeMeta.getAttribute('content')).toBe('#ebedf0');
  });

  it('locks projects reticle corners onto hovered or focused project card and resets on leave', () => {
    document.body.innerHTML = `
      <div class="projects-frame">
        <div class="projects-reticle" aria-hidden="true">
          <svg class="projects-reticle-corner projects-reticle-corner--tl" viewBox="0 0 34 34"></svg>
          <svg class="projects-reticle-corner projects-reticle-corner--tr" viewBox="0 0 34 34"></svg>
          <svg class="projects-reticle-corner projects-reticle-corner--bl" viewBox="0 0 34 34"></svg>
          <svg class="projects-reticle-corner projects-reticle-corner--br" viewBox="0 0 34 34"></svg>
        </div>
        <div class="projects-grid">
          <article class="project-card"><a href="#p1" class="card-link-wrapper">P1</a></article>
          <article class="project-card"><a href="#p2" class="card-link-wrapper">P2</a></article>
        </div>
      </div>
    `;

    const frame = document.querySelector('.projects-frame');
    const grid = document.querySelector('.projects-grid');
    const cards = document.querySelectorAll('.project-card');

    frame.getBoundingClientRect = () => ({ left: 50, top: 200, right: 1050, bottom: 700, width: 1000, height: 500 });
    cards[0].getBoundingClientRect = () => ({ left: 64, top: 214, right: 534, bottom: 686, width: 470, height: 472 });
    cards[1].getBoundingClientRect = () => ({ left: 566, top: 214, right: 1036, bottom: 686, width: 470, height: 472 });

    jest.resetModules();
    require('../main.js');
    document.dispatchEvent(new Event('DOMContentLoaded'));

    const reticle = document.querySelector('.projects-reticle');
    const tl = document.querySelector('.projects-reticle-corner--tl');
    const tr = document.querySelector('.projects-reticle-corner--tr');
    const bl = document.querySelector('.projects-reticle-corner--bl');
    const br = document.querySelector('.projects-reticle-corner--br');

    cards[1].dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));

    expect(reticle.classList.contains('is-locked')).toBe(true);
    expect(tl.style.transform).toBe('translate3d(509.0px, 7.0px, 0)');
    expect(tr.style.transform).toBe('translate3d(-7.0px, 7.0px, 0)');
    expect(bl.style.transform).toBe('translate3d(509.0px, -7.0px, 0)');
    expect(br.style.transform).toBe('translate3d(-7.0px, -7.0px, 0)');

    grid.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    expect(reticle.classList.contains('is-locked')).toBe(false);
    expect(tl.style.transform).toBe('');
    expect(br.style.transform).toBe('');

    cards[0].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(reticle.classList.contains('is-locked')).toBe(true);
    expect(tl.style.transform).toBe('translate3d(7.0px, 7.0px, 0)');

    grid.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    expect(reticle.classList.contains('is-locked')).toBe(false);
    expect(tl.style.transform).toBe('');
  });
});

