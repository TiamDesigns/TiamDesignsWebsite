// Mobile nav toggle & smooth scroll lock
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

let isManualScrolling = false;
let manualScrollTimer = null;

if (navToggle && navLinks) {
  navToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = navLinks.classList.toggle('open');
    navLinks.classList.toggle('active', isOpen);
    navToggle.classList.toggle('active', isOpen);
    navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  // Close when clicking outside the navigation menu
  document.addEventListener('click', (e) => {
    if (!navToggle.contains(e.target) && !navLinks.contains(e.target)) {
      navLinks.classList.remove('open', 'active');
      navToggle.classList.remove('active');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  // Close on Escape key press
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) {
      navLinks.classList.remove('open', 'active');
      navToggle.classList.remove('active');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.focus();
    }
  });

  navLinks.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (link) {
      navLinks.classList.remove('open', 'active');
      navToggle.classList.remove('active');
      navToggle.setAttribute('aria-expanded', 'false');
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        const id = href.substring(1);
        
        // Immediately set active link
        document.querySelectorAll('.nav-links a').forEach(l => {
          const isMatch = l.getAttribute('href') === href;
          l.classList.toggle('active', isMatch);
          if (isMatch) l.setAttribute('aria-current', 'location');
          else l.removeAttribute('aria-current');
        });

        // Set manual scrolling lock
        isManualScrolling = true;
        if (manualScrollTimer) clearTimeout(manualScrollTimer);

        const unlock = () => {
          isManualScrolling = false;
          window.removeEventListener('scrollend', unlock);
        };

        if ('onscrollend' in window) {
          window.addEventListener('scrollend', unlock, { once: true });
        }
        manualScrollTimer = setTimeout(unlock, 800);
      }
    }
  });
}

// Active section indicator (scroll throttled with requestAnimationFrame)
const navLinkElements = document.querySelectorAll('.nav-links a');
let scrollTicking = false;

const setActiveNav = (activeHref) => {
  navLinkElements.forEach((link) => {
    const isMatch = activeHref !== null && link.getAttribute('href') === activeHref;
    link.classList.toggle('active', isMatch);
    if (isMatch) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
};

const handleScrollEffect = () => {
  scrollTicking = false;
  if (isManualScrolling) return;

  // Top of page / Hero section check (< 150px)
  if (window.scrollY < 150) {
    setActiveNav(null);
    return;
  }

  // Contact Section Fallback Calculation
  const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50;
  if (isAtBottom && navLinkElements.length > 0) {
    setActiveNav('#contact');
  }
};

window.addEventListener('scroll', () => {
  if (!scrollTicking) {
    scrollTicking = true;
    window.requestAnimationFrame(handleScrollEffect);
  }
}, { passive: true });
handleScrollEffect();

// Active section observer
if ('IntersectionObserver' in window && navLinkElements.length > 0) {
  const observerOptions = {
    root: null,
    rootMargin: '-30% 0px -50% 0px',
    threshold: [0.1, 0.25, 0.5, 0.75]
  };

  const visibleSectionsMap = {};

  const observer = new IntersectionObserver((entries) => {
    if (isManualScrolling) return;

    if (window.scrollY < 150) {
      setActiveNav(null);
      return;
    }

    const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50;
    if (isAtBottom) return;

    entries.forEach((entry) => {
      visibleSectionsMap[entry.target.id] = entry;
    });

    const activeEntries = Object.values(visibleSectionsMap).filter(entry => entry.isIntersecting);

    if (activeEntries.length > 0) {
      const mostVisible = activeEntries.reduce((prev, current) =>
        current.intersectionRatio > prev.intersectionRatio ? current : prev
      );

      if (mostVisible && mostVisible.target) {
        const id = mostVisible.target.getAttribute('id');
        setActiveNav(`#${id}`);
      }
    }
  }, observerOptions);

  document.querySelectorAll('section[id]').forEach((sec) => {
    observer.observe(sec);
  });
}

// Dynamic year in footer
const yearSpan = document.getElementById('year');
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

// Prevent extension editing overlays (Grammarly) without disabling native browser spellcheck
(() => {
  try {
    document.querySelectorAll('textarea, [contenteditable]').forEach((el) => {
      el.setAttribute('data-gramm', 'false');
      el.setAttribute('data-gramm_editor', 'false');
    });

    document.body.setAttribute('data-gramm', 'false');
    document.body.setAttribute('data-gramm_editor', 'false');
  } catch (e) {
    // Ignore if document is unavailable
  }
})();

// Animations (native CSS + IntersectionObserver; above-the-fold content stays visible for fast LCP)
function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function initAnimations() {
  // Above-the-fold hero elements stay immediately visible so LCP is never delayed.
}

function initScrollAnimations() {
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) return;

  const scrollSelectors = [
    '.project-card',
    '.section h2',
    '.feature-item',
    '.gallery-grid img',
    '.process-step',
    '.project-intro-text',
    '.two-col-grid > div',
    '.research-gallery h3',
    '.analysis-table-img',
    '.carousel-container'
  ];

  const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
  const targets = [];

  document.querySelectorAll(scrollSelectors.join(', ')).forEach((el) => {
    const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (rect && rect.top <= viewportHeight) return;
    el.classList.add('reveal-ready');
    targets.push(el);
  });

  if (!targets.length) return;

  const animateOnScroll = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { root: null, rootMargin: '0px', threshold: 0.1 });

  targets.forEach((el) => animateOnScroll.observe(el));
}

// --- Lightbox Gallery Implementation ---
function initLightbox() {
  // Prevent duplicate lightbox elements
  const existingLightbox = document.getElementById('lightbox');
  if (existingLightbox) {
    existingLightbox.remove();
  }

  // 1. Create Lightbox HTML Structure
  const lightbox = document.createElement('div');
  lightbox.id = 'lightbox';
  lightbox.className = 'lightbox-overlay';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Image Lightbox');

  const content = document.createElement('div');
  content.className = 'lightbox-content';

  const img = document.createElement('img');
  img.id = 'lightbox-img';
  img.src = '';
  img.alt = 'Zoomed Image';

  const controls = document.createElement('div');
  controls.className = 'lightbox-controls';

  const svgNS = 'http://www.w3.org/2000/svg';

  // Zoom Out Button
  const zoomOutBtnElement = document.createElement('button');
  zoomOutBtnElement.id = 'lightbox-zoom-out';
  zoomOutBtnElement.setAttribute('type', 'button');
  zoomOutBtnElement.setAttribute('aria-label', 'Zoom Out');
  const svgZoomOut = document.createElementNS(svgNS, 'svg');
  svgZoomOut.setAttribute('width', '20');
  svgZoomOut.setAttribute('height', '20');
  svgZoomOut.setAttribute('viewBox', '0 0 24 24');
  svgZoomOut.setAttribute('fill', 'none');
  svgZoomOut.setAttribute('stroke', 'currentColor');
  svgZoomOut.setAttribute('stroke-width', '2');
  svgZoomOut.setAttribute('stroke-linecap', 'round');
  svgZoomOut.setAttribute('stroke-linejoin', 'round');
  const circleOut = document.createElementNS(svgNS, 'circle');
  circleOut.setAttribute('cx', '11');
  circleOut.setAttribute('cy', '11');
  circleOut.setAttribute('r', '8');
  const lineOut1 = document.createElementNS(svgNS, 'line');
  lineOut1.setAttribute('x1', '21');
  lineOut1.setAttribute('y1', '21');
  lineOut1.setAttribute('x2', '16.65');
  lineOut1.setAttribute('y2', '16.65');
  const lineOut2 = document.createElementNS(svgNS, 'line');
  lineOut2.setAttribute('x1', '8');
  lineOut2.setAttribute('y1', '11');
  lineOut2.setAttribute('x2', '14');
  lineOut2.setAttribute('y2', '11');
  svgZoomOut.append(circleOut, lineOut1, lineOut2);
  zoomOutBtnElement.appendChild(svgZoomOut);

  // Zoom In Button
  const zoomInBtnElement = document.createElement('button');
  zoomInBtnElement.id = 'lightbox-zoom-in';
  zoomInBtnElement.setAttribute('type', 'button');
  zoomInBtnElement.setAttribute('aria-label', 'Zoom In');
  const svgZoomIn = document.createElementNS(svgNS, 'svg');
  svgZoomIn.setAttribute('width', '20');
  svgZoomIn.setAttribute('height', '20');
  svgZoomIn.setAttribute('viewBox', '0 0 24 24');
  svgZoomIn.setAttribute('fill', 'none');
  svgZoomIn.setAttribute('stroke', 'currentColor');
  svgZoomIn.setAttribute('stroke-width', '2');
  svgZoomIn.setAttribute('stroke-linecap', 'round');
  svgZoomIn.setAttribute('stroke-linejoin', 'round');
  const circleIn = document.createElementNS(svgNS, 'circle');
  circleIn.setAttribute('cx', '11');
  circleIn.setAttribute('cy', '11');
  circleIn.setAttribute('r', '8');
  const lineIn1 = document.createElementNS(svgNS, 'line');
  lineIn1.setAttribute('x1', '21');
  lineIn1.setAttribute('y1', '21');
  lineIn1.setAttribute('x2', '16.65');
  lineIn1.setAttribute('y2', '16.65');
  const lineIn2 = document.createElementNS(svgNS, 'line');
  lineIn2.setAttribute('x1', '11');
  lineIn2.setAttribute('y1', '8');
  lineIn2.setAttribute('x2', '11');
  lineIn2.setAttribute('y2', '14');
  const lineIn3 = document.createElementNS(svgNS, 'line');
  lineIn3.setAttribute('x1', '8');
  lineIn3.setAttribute('y1', '11');
  lineIn3.setAttribute('x2', '14');
  lineIn3.setAttribute('y2', '11');
  svgZoomIn.append(circleIn, lineIn1, lineIn2, lineIn3);
  zoomInBtnElement.appendChild(svgZoomIn);

  // Close Button
  const closeBtnElement = document.createElement('button');
  closeBtnElement.id = 'lightbox-close';
  closeBtnElement.className = 'lightbox-close-btn';
  closeBtnElement.setAttribute('type', 'button');
  closeBtnElement.setAttribute('aria-label', 'Close Lightbox');
  const svgClose = document.createElementNS(svgNS, 'svg');
  svgClose.setAttribute('width', '20');
  svgClose.setAttribute('height', '20');
  svgClose.setAttribute('viewBox', '0 0 24 24');
  svgClose.setAttribute('fill', 'none');
  svgClose.setAttribute('stroke', 'currentColor');
  svgClose.setAttribute('stroke-width', '2');
  svgClose.setAttribute('stroke-linecap', 'round');
  svgClose.setAttribute('stroke-linejoin', 'round');
  const lineClose1 = document.createElementNS(svgNS, 'line');
  lineClose1.setAttribute('x1', '18');
  lineClose1.setAttribute('y1', '6');
  lineClose1.setAttribute('x2', '6');
  lineClose1.setAttribute('y2', '18');
  const lineClose2 = document.createElementNS(svgNS, 'line');
  lineClose2.setAttribute('x1', '6');
  lineClose2.setAttribute('y1', '6');
  lineClose2.setAttribute('x2', '18');
  lineClose2.setAttribute('y2', '18');
  svgClose.append(lineClose1, lineClose2);
  closeBtnElement.appendChild(svgClose);

  controls.append(zoomOutBtnElement, zoomInBtnElement, closeBtnElement);

  const caption = document.createElement('div');
  caption.id = 'lightbox-caption';
  caption.className = 'lightbox-caption';

  content.append(img, controls, caption);
  lightbox.appendChild(content);
  document.body.appendChild(lightbox);

  let currentZoom = 1;
  let isDragging = false;
  let startX = 0, startY = 0, translateX = 0, translateY = 0;
  let lastLightboxTrigger = null;

  function resolveLightboxSrc(sourceImg) {
    const picture = sourceImg.closest && sourceImg.closest('picture');
    if (picture) {
      const sources = Array.from(picture.querySelectorAll('source[type="image/webp"]'));
      const desktopSource = sources.find((s) => !s.getAttribute('media'));
      if (desktopSource) {
        const srcset = desktopSource.getAttribute('srcset') || '';
        const candidates = srcset.split(',').map((c) => c.trim().split(/\s+/)[0]).filter(Boolean);
        if (candidates.length) return candidates[candidates.length - 1];
      }
    }
    return sourceImg.currentSrc || sourceImg.src || sourceImg.getAttribute('src') || '';
  }

  // 2. Select Images
  const images = document.querySelectorAll('.gallery-grid figure img, .two-col-grid figure img, .feature-image, .analysis-table-img, .tech-figure img, figure img');

  images.forEach(imageEl => {
    if (imageEl.closest('a')) return;
    imageEl.style.cursor = 'zoom-in';
    imageEl.setAttribute('tabindex', '0');
    imageEl.setAttribute('role', 'button');
    imageEl.setAttribute('aria-label', `Zoom image: ${imageEl.getAttribute('alt') || 'view larger'}`);
    imageEl.addEventListener('click', () => {
      openLightbox(imageEl);
    });
    imageEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(imageEl);
      }
    });
  });

  function updateTransform() {
    img.style.transform = `translate(${translateX}px, ${translateY}px) scale(${currentZoom})`;
    img.style.cursor = currentZoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default';
  }

  // 3. Open Lightbox
  function openLightbox(sourceImg) {
    lastLightboxTrigger = document.activeElement;
    currentZoom = 1;
    translateX = 0;
    translateY = 0;
    updateTransform();

    img.src = resolveLightboxSrc(sourceImg);
    img.alt = sourceImg.alt || sourceImg.getAttribute('alt') || 'Zoomed Image';

    // Try to find caption
    const figcaption = sourceImg.closest('figure')?.querySelector('figcaption');
    if (figcaption && figcaption.textContent.trim()) {
      caption.textContent = figcaption.textContent.trim();
      caption.style.display = 'block';
    } else if (sourceImg.alt && sourceImg.alt.trim()) {
      caption.textContent = sourceImg.alt.trim();
      caption.style.display = 'block';
    } else {
      caption.textContent = '';
      caption.style.display = 'none';
    }

    document.body.style.overflow = 'hidden';
    lightbox.classList.add('active');
    lightbox.style.pointerEvents = 'auto';

    if (typeof anime !== 'undefined') {
      anime({
        targets: lightbox,
        opacity: [0, 1],
        duration: 300,
        easing: 'easeOutQuad',
        begin: () => {
          lightbox.style.display = 'flex';
        }
      });
    } else {
      lightbox.style.display = 'flex';
      lightbox.style.opacity = '1';
    }

    closeBtnElement.focus();
  }

  // 4. Close Lightbox
  function closeLightbox() {
    document.body.style.overflow = '';
    currentZoom = 1;
    translateX = 0;
    translateY = 0;
    updateTransform();

    const finishClose = () => {
      lightbox.style.display = 'none';
      lightbox.classList.remove('active');
      lightbox.style.pointerEvents = 'none';
      img.removeAttribute('src');
      if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
        lastLightboxTrigger.focus();
      }
      lastLightboxTrigger = null;
    };

    if (typeof anime !== 'undefined') {
      anime({
        targets: lightbox,
        opacity: 0,
        duration: 250,
        easing: 'easeOutQuad',
        complete: finishClose
      });
    } else {
      lightbox.style.opacity = '0';
      finishClose();
    }
  }

  // Event Listeners for controls
  closeBtnElement.addEventListener('click', (e) => {
    e.stopPropagation();
    closeLightbox();
  });

  zoomInBtnElement.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentZoom < 4) {
      currentZoom = Math.min(4, Math.round((currentZoom + 0.5) * 10) / 10);
      updateTransform();
    }
  });

  zoomOutBtnElement.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentZoom > 1) {
      currentZoom = Math.max(1, Math.round((currentZoom - 0.5) * 10) / 10);
      if (currentZoom === 1) {
        translateX = 0;
        translateY = 0;
      }
      updateTransform();
    }
  });

  // Backdrop click closes lightbox
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target === content) {
      closeLightbox();
    }
  });

  // Stop clicks inside controls from closing
  controls.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  // Escape & Tab focus trap inside lightbox
  const lightboxFocusables = [zoomOutBtnElement, zoomInBtnElement, closeBtnElement];
  document.addEventListener('keydown', (e) => {
    const isOpen = lightbox.classList.contains('active') || lightbox.style.display === 'flex';
    if (!isOpen) return;
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'Tab') {
      const first = lightboxFocusables[0];
      const last = lightboxFocusables[lightboxFocusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Pan / Drag Logic (Mouse)
  img.addEventListener('mousedown', (e) => {
    if (currentZoom <= 1) return;
    isDragging = true;
    startX = e.clientX - translateX;
    startY = e.clientY - translateY;
    img.style.cursor = 'grabbing';
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    translateX = e.clientX - startX;
    translateY = e.clientY - startY;
    updateTransform();
  });

  window.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      updateTransform();
    }
  });

  // Touch Pan / Drag Logic
  let touchStartX = 0, touchStartY = 0;
  img.addEventListener('touchstart', (e) => {
    if (currentZoom <= 1 || e.touches.length !== 1) return;
    isDragging = true;
    touchStartX = e.touches[0].clientX - translateX;
    touchStartY = e.touches[0].clientY - translateY;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    translateX = e.touches[0].clientX - touchStartX;
    translateY = e.touches[0].clientY - touchStartY;
    updateTransform();
  }, { passive: true });

  window.addEventListener('touchend', () => {
    if (isDragging) {
      isDragging = false;
    }
  }, { passive: true });
}

// --- Masonry Grid Logic ---
let masonryRafId = null;

function performMasonryLayout() {
  const allItems = document.querySelectorAll(".gallery-grid figure");
  const updates = [];
  const gridStyleCache = new Map();

  // READ PHASE
  allItems.forEach(item => {
    const grid = item.closest('.gallery-grid');
    if (!grid) return;

    let gridStyle = gridStyleCache.get(grid);
    if (!gridStyle) {
      const computedStyle = window.getComputedStyle(grid);
      gridStyle = {
        rowHeight: parseInt(computedStyle.getPropertyValue('grid-auto-rows')) || 0,
        rowGap: parseInt(computedStyle.getPropertyValue('grid-row-gap')) || parseInt(computedStyle.getPropertyValue('gap')) || 0
      };
      gridStyleCache.set(grid, gridStyle);
    }

    const { rowHeight, rowGap } = gridStyle;

    const content = item.querySelector('img');
    const caption = item.querySelector('figcaption');

    if (!content || rowHeight === 0) return;

    let totalHeight = content.offsetHeight;
    if (caption) {
      totalHeight += caption.offsetHeight;
    }

    const rowSpan = Math.ceil((totalHeight + rowGap) / (rowHeight + rowGap));
    updates.push({ item, rowSpan });
  });

  // WRITE PHASE
  updates.forEach(({ item, rowSpan }) => {
    item.style.gridRowEnd = "span " + rowSpan;
  });
}

function resizeAllGridItems() {
  if (masonryRafId) {
    cancelAnimationFrame(masonryRafId);
  }
  masonryRafId = requestAnimationFrame(performMasonryLayout);
}

function resizeGridItem(item) {
  // To avoid thrashing, even single item resizes will trigger a full batched resize
  resizeAllGridItems();
}

// Initial calculation and lazy-load handling (runs only when a masonry grid uses grid-auto-rows)
function initMasonryGrid() {
  const grids = Array.from(document.querySelectorAll('.gallery-grid'));
  const hasMasonry = grids.some((grid) => {
    const rowHeight = parseInt(window.getComputedStyle(grid).getPropertyValue('grid-auto-rows')) || 0;
    return rowHeight > 0;
  });
  if (!hasMasonry) return;

  window.addEventListener('resize', resizeAllGridItems);
  resizeAllGridItems();

  const allImages = document.querySelectorAll('.gallery-grid figure img');
  allImages.forEach(img => {
    if (img.complete) {
      resizeGridItem(img.closest('figure'));
    } else {
      img.addEventListener('load', () => {
        resizeGridItem(img.closest('figure'));
      });
    }
  });
}

// --- Resume Picker Modal ---
function initResumeModal() {
  const modal = document.getElementById('resume-modal');
  if (!modal) return;

  const dialog = modal.querySelector('.resume-modal-dialog');
  const triggers = document.querySelectorAll('[data-resume-modal]');
  const closeTargets = modal.querySelectorAll('[data-resume-close]');
  const closeBtn = modal.querySelector('.resume-modal-close');
  const bgLandmarks = Array.from(document.querySelectorAll('header.site-header, main, footer.site-footer'));
  let lastTrigger = null;

  function setBackgroundInert(isInert) {
    bgLandmarks.forEach((el) => {
      if ('inert' in el) el.inert = isInert;
    });
  }

  function openModal(trigger) {
    lastTrigger = trigger || document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    setBackgroundInert(true);
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    setBackgroundInert(false);
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(trigger);
    });
  });

  closeTargets.forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') {
      closeModal();
    } else if (e.key === 'Tab' && dialog) {
      const focusable = Array.from(
        dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

// --- Contact Form Pending Feedback ---
function initContactForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;
  const submitBtn = form.querySelector('button[type="submit"]');
  if (!submitBtn) return;
  const labelEl = submitBtn.querySelector('.btn-text') || submitBtn;
  const defaultLabel = labelEl.textContent;

  form.addEventListener('submit', () => {
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    labelEl.textContent = 'Sending...';
  });

  window.addEventListener('pageshow', () => {
    submitBtn.disabled = false;
    submitBtn.removeAttribute('aria-busy');
    labelEl.textContent = defaultLabel;
  });
}

// --- Weighted-Inertia Hero SVG Motion ---
function initHeroBgMotion() {
  const svg = document.querySelector('.hero-bg-svg');
  if (!svg || prefersReducedMotion() || typeof window.requestAnimationFrame !== 'function') return;

  svg.classList.add('is-js-animated');
  const rand = (min, max) => min + Math.random() * (max - min);

  const radialItems = Array.from(svg.querySelectorAll('.bg-spin, .bg-swing')).map((el) => {
    const cl = el.classList;
    const isSpin = cl.contains('bg-spin');
    let cfg;
    if (cl.contains('bg-spin-cw-slow')) {
      cfg = { mode: 'spin', dir: 1, maxSpeed: 2.5, minSpeed: 0.5, inertia: 0.42 };
    } else if (cl.contains('bg-spin-ccw-slow')) {
      cfg = { mode: 'spin', dir: -1, maxSpeed: 2.5, minSpeed: 0.5, inertia: 0.42 };
    } else if (cl.contains('bg-spin-cw-med')) {
      cfg = { mode: 'spin', dir: 1, maxSpeed: 4.0, minSpeed: 0.85, inertia: 0.48 };
    } else if (cl.contains('bg-spin-ccw-med')) {
      cfg = { mode: 'spin', dir: -1, maxSpeed: 4.0, minSpeed: 0.85, inertia: 0.48 };
    } else if (cl.contains('bg-swing-encoder')) {
      cfg = { mode: 'swing', dir: 1, maxAngle: 34, maxSpeed: 2.6, minSpeed: 0.65, inertia: 0.55 };
    } else if (cl.contains('bg-swing-counter-fast')) {
      cfg = { mode: 'swing', dir: -1, maxAngle: 9, maxSpeed: 1.9, minSpeed: 0.5, inertia: 0.55 };
    } else if (cl.contains('bg-swing-wide')) {
      cfg = { mode: 'swing', dir: 1, maxAngle: 8, maxSpeed: 1.35, minSpeed: 0.35, inertia: 0.45 };
    } else {
      cfg = { mode: 'swing', dir: -1, maxAngle: 8, maxSpeed: 1.35, minSpeed: 0.35, inertia: 0.45 };
    }

    const scaleAmpAttr = parseFloat(el.getAttribute('data-scale-amp'));
    const scaleAmp = Number.isFinite(scaleAmpAttr) ? scaleAmpAttr : 0.055;
    const startAngle = isSpin ? 0 : rand(-cfg.maxAngle * 0.4, cfg.maxAngle * 0.4);

    return {
      el,
      mode: cfg.mode,
      maxAngle: cfg.maxAngle || 0,
      maxSpeed: cfg.maxSpeed,
      minSpeed: cfg.minSpeed,
      inertia: cfg.inertia,
      angle: startAngle,
      vel: cfg.dir * rand(cfg.minSpeed, cfg.maxSpeed * 0.65),
      targetVel: cfg.dir * rand(cfg.minSpeed, cfg.maxSpeed),
      nextVelIn: rand(2.5, 8.5),
      scaleAmp,
      scale: 1,
      scaleVel: 0,
      targetScale: 1,
      nextScaleIn: rand(2.5, 9.5)
    };
  });

  const flowItems = Array.from(
    svg.querySelectorAll('.bg-flow-line, .bg-flow-line-d1, .bg-flow-line-d2, .bg-flow-loop-cw, .bg-flow-loop-ccw')
  ).map((el) => {
    const cl = el.classList;
    const isLoop = cl.contains('bg-flow-loop-cw') || cl.contains('bg-flow-loop-ccw');
    const period = isLoop ? 100 : 138;
    const maxSpeed = isLoop ? 4.2 : 4.6;
    const minSpeed = 1.0;
    const initialDir = cl.contains('bg-flow-loop-ccw') ? 1 : -1;

    return {
      el,
      period,
      maxSpeed,
      minSpeed,
      inertia: 0.5,
      offset: rand(0, period),
      vel: initialDir * rand(minSpeed, maxSpeed * 0.65),
      targetVel: initialDir * rand(minSpeed, maxSpeed),
      nextVelIn: rand(3.0, 9.5)
    };
  });

  if (!radialItems.length && !flowItems.length) return;

  let rafId = null;
  let lastTime = null;
  let inViewport = true;

  function step(now) {
    rafId = null;
    if (document.hidden || !inViewport) return;

    const current = typeof now === 'number' ? now : performance.now();
    if (lastTime === null) lastTime = current;
    const dt = Math.min(0.05, Math.max(0.001, (current - lastTime) / 1000));
    lastTime = current;

    for (let i = 0; i < radialItems.length; i++) {
      const item = radialItems[i];
      item.nextVelIn -= dt;
      if (item.nextVelIn <= 0) {
        const currentDir = item.vel >= 0 ? 1 : -1;
        const roll = Math.random();
        if (roll < 0.62) {
          item.targetVel = -currentDir * rand(item.minSpeed, item.maxSpeed);
          item.nextVelIn = rand(4.5, 11.5);
        } else if (roll < 0.90) {
          item.targetVel = currentDir * rand(item.minSpeed * 0.7, item.maxSpeed);
          item.nextVelIn = rand(4.5, 11.5);
        } else {
          item.targetVel = currentDir * item.minSpeed * 0.25;
          item.nextVelIn = rand(2.5, 4.5);
        }
      }

      if (item.mode === 'swing') {
        if (item.angle > item.maxAngle * 0.78 && item.targetVel > 0) {
          item.targetVel = -rand(item.minSpeed, item.maxSpeed);
          item.nextVelIn = rand(4.5, 10.5);
        } else if (item.angle < -item.maxAngle * 0.78 && item.targetVel < 0) {
          item.targetVel = rand(item.minSpeed, item.maxSpeed);
          item.nextVelIn = rand(4.5, 10.5);
        }
      }

      item.vel += (item.targetVel - item.vel) * (1 - Math.exp(-item.inertia * dt));
      item.angle += item.vel * dt;

      if (item.mode === 'swing') {
        const clampLimit = item.maxAngle * 1.15;
        if (item.angle > clampLimit) item.angle = clampLimit;
        else if (item.angle < -clampLimit) item.angle = -clampLimit;
      }

      item.nextScaleIn -= dt;
      if (item.nextScaleIn <= 0) {
        if (Math.abs(item.targetScale - 1) > 0.005) {
          item.targetScale = 1;
          item.nextScaleIn = rand(4.5, 11.0);
        } else {
          const sign = Math.random() < 0.5 ? 1 : -1;
          item.targetScale = 1 + sign * rand(item.scaleAmp * 0.55, item.scaleAmp);
          item.nextScaleIn = rand(4.5, 10.5);
        }
      }

      const scaleAccel = (item.targetScale - item.scale) * 1.15 - item.scaleVel * 2.1;
      item.scaleVel += scaleAccel * dt;
      item.scale += item.scaleVel * dt;

      item.el.style.transform = `rotate(${item.angle.toFixed(3)}deg) scale(${item.scale.toFixed(4)})`;
    }

    for (let i = 0; i < flowItems.length; i++) {
      const item = flowItems[i];
      item.nextVelIn -= dt;
      if (item.nextVelIn <= 0) {
        const currentDir = item.vel >= 0 ? 1 : -1;
        const roll = Math.random();
        if (roll < 0.58) {
          item.targetVel = -currentDir * rand(item.minSpeed, item.maxSpeed);
          item.nextVelIn = rand(4.5, 11.5);
        } else if (roll < 0.88) {
          item.targetVel = currentDir * rand(item.minSpeed * 0.7, item.maxSpeed);
          item.nextVelIn = rand(4.5, 11.5);
        } else {
          item.targetVel = currentDir * item.minSpeed * 0.25;
          item.nextVelIn = rand(2.5, 4.5);
        }
      }

      item.vel += (item.targetVel - item.vel) * (1 - Math.exp(-item.inertia * dt));
      item.offset = ((item.offset + item.vel * dt) % item.period + item.period) % item.period;
      item.el.style.strokeDashoffset = item.offset.toFixed(2);
    }

    rafId = window.requestAnimationFrame(step);
  }

  function start() {
    if (rafId !== null || document.hidden || !inViewport) return;
    lastTime = null;
    rafId = window.requestAnimationFrame(step);
  }

  function stop() {
    if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId);
    }
    rafId = null;
    lastTime = null;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  if ('IntersectionObserver' in window) {
    const heroEl = svg.closest('.hero') || svg;
    const io = new IntersectionObserver((entries) => {
      inViewport = entries.some((entry) => entry.isIntersecting);
      if (inViewport) start();
      else stop();
    }, { threshold: 0.02 });
    io.observe(heroEl);
  }

  start();
}

// --- Open-to-Roles Typewriter ---
function initRoleTypewriter() {
  const el = document.querySelector('[data-role-typewriter]');
  if (!el || prefersReducedMotion()) return;

  const roles = (el.getAttribute('data-roles') || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  if (roles.length < 2) return;

  let roleIndex = 0;
  let charIndex = roles[0].length;
  let phase = 'pause-full';
  let timerId = null;

  el.textContent = roles[0];

  function schedule(delay) {
    if (timerId !== null) clearTimeout(timerId);
    timerId = setTimeout(tick, delay);
  }

  function tick() {
    timerId = null;
    if (document.hidden) return;

    const currentRole = roles[roleIndex];

    if (phase === 'pause-full') {
      phase = 'deleting';
      schedule(36);
      return;
    }

    if (phase === 'deleting') {
      if (charIndex > 0) {
        charIndex -= 1;
        el.textContent = currentRole.slice(0, charIndex);
        schedule(36);
      } else {
        phase = 'pause-empty';
        schedule(380);
      }
      return;
    }

    if (phase === 'pause-empty') {
      roleIndex = (roleIndex + 1) % roles.length;
      charIndex = 0;
      phase = 'typing';
      schedule(70);
      return;
    }

    const nextRole = roles[roleIndex];
    if (charIndex < nextRole.length) {
      charIndex += 1;
      el.textContent = nextRole.slice(0, charIndex);
      const typingDelay = 58 + Math.floor(Math.random() * 25);
      schedule(typingDelay);
    } else {
      phase = 'pause-full';
      schedule(2400);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    } else if (timerId === null) {
      schedule(phase === 'deleting' ? 36 : phase === 'typing' ? 70 : 1200);
    }
  });

  schedule(2400);
}

// --- Card Reticle Microinteraction ---
function bindReticle({ reticleSelector, frameSelector, listSelector, itemSelector, cornerPrefix, pad }) {
  const reticle = document.querySelector(reticleSelector);
  const frame = reticle && reticle.closest(frameSelector);
  const list = frame && frame.querySelector(listSelector);
  if (!reticle || !frame || !list) return;

  const tl = reticle.querySelector(`.${cornerPrefix}--tl`);
  const tr = reticle.querySelector(`.${cornerPrefix}--tr`);
  const bl = reticle.querySelector(`.${cornerPrefix}--bl`);
  const br = reticle.querySelector(`.${cornerPrefix}--br`);
  if (!tl || !tr || !bl || !br) return;

  const cards = Array.from(list.querySelectorAll(itemSelector));
  if (!cards.length) return;

  let activeCard = null;

  function lockTo(card) {
    const vRect = frame.getBoundingClientRect();
    const cRect = card.getBoundingClientRect();
    const tLeft = cRect.left - vRect.left - pad;
    const tTop = cRect.top - vRect.top - pad;
    const tRight = vRect.right - cRect.right - pad;
    const tBottom = vRect.bottom - cRect.bottom - pad;

    tl.style.transform = `translate3d(${tLeft.toFixed(1)}px, ${tTop.toFixed(1)}px, 0)`;
    tr.style.transform = `translate3d(${(-tRight).toFixed(1)}px, ${tTop.toFixed(1)}px, 0)`;
    bl.style.transform = `translate3d(${tLeft.toFixed(1)}px, ${(-tBottom).toFixed(1)}px, 0)`;
    br.style.transform = `translate3d(${(-tRight).toFixed(1)}px, ${(-tBottom).toFixed(1)}px, 0)`;
    reticle.classList.add('is-locked');
  }

  function reset() {
    activeCard = null;
    tl.style.transform = '';
    tr.style.transform = '';
    bl.style.transform = '';
    br.style.transform = '';
    reticle.classList.remove('is-locked');
  }

  cards.forEach((card) => {
    card.addEventListener('mouseenter', () => {
      activeCard = card;
      lockTo(card);
    });
    card.addEventListener('focusin', () => {
      activeCard = card;
      lockTo(card);
    });
  });

  list.addEventListener('mouseleave', reset);
  list.addEventListener('focusout', (e) => {
    if (!list.contains(e.relatedTarget)) reset();
  });
  list.addEventListener('transitionend', (e) => {
    if (activeCard && e.target === activeCard && e.propertyName === 'transform') {
      lockTo(activeCard);
    }
  });
  window.addEventListener('resize', () => {
    if (activeCard) lockTo(activeCard);
  }, { passive: true });
}

function initHeroReticle() {
  bindReticle({
    reticleSelector: '.hero-reticle',
    frameSelector: '.hero-visual',
    listSelector: '.hero-work',
    itemSelector: '.hero-work-item',
    cornerPrefix: 'hero-reticle-corner',
    pad: 6
  });
}

function initProjectsReticle() {
  bindReticle({
    reticleSelector: '.projects-reticle',
    frameSelector: '.projects-frame',
    listSelector: '.projects-grid',
    itemSelector: '.project-card',
    cornerPrefix: 'projects-reticle-corner',
    pad: 7
  });
}

// --- Initialize All Features ---
document.addEventListener('DOMContentLoaded', () => {
  initAnimations();
  initScrollAnimations();
  initHeroBgMotion();
  initRoleTypewriter();
  initHeroReticle();
  initProjectsReticle();
  initLightbox();
  initMasonryGrid();
  initResumeModal();
  initContactForm();
});


// Theme toggle: light is always the default; dark is opt-in via the header
// toggle and saved per browser.
(function initThemeToggle() {
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;
  const root = document.documentElement;

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function sync() {
    const theme = currentTheme();
    const next = theme === 'dark' ? 'light' : 'dark';
    toggle.setAttribute('aria-label', `Switch to ${next} theme`);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#12161f' : '#ebedf0');
    }
  }

  toggle.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('td-theme', next); } catch (e) { /* storage blocked */ }
    sync();
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
  });

  sync();
})();
