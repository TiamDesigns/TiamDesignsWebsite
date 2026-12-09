// Hero Canvas: Interactive Node Particle Network
// A subtle dark particle network that connects dots and reacts to the cursor

function _updateParticlesLogic(particles, width, height, mouse, config) {
    const repelDistSq = config.mouseRepelDistance * config.mouseRepelDistance;
    const targetSpeedSq = config.particleSpeed * config.particleSpeed;
    const minSpeedSq = (config.particleSpeed * 0.5) * (config.particleSpeed * 0.5);

    for (let i = 0; i < particles.length; i++) {
        let p = particles[i];

        // Move particle
        p.x += p.vx;
        p.y += p.vy;

        // Bounce off edges
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        // Keep within bounds just in case
        p.x = Math.max(0, Math.min(width, p.x));
        p.y = Math.max(0, Math.min(height, p.y));

        // Mouse interaction: Repulse
        if (mouse.isActive) {
            let dx = p.x - mouse.x;
            let dy = p.y - mouse.y;
            let distSq = dx * dx + dy * dy;

            if (distSq < repelDistSq && distSq > 0) {
                let dist = Math.sqrt(distSq);
                let forceDirectionX = dx / dist;
                let forceDirectionY = dy / dist;
                let force = (config.mouseRepelDistance - dist) / config.mouseRepelDistance;

                p.vx += forceDirectionX * force * config.mouseForce;
                p.vy += forceDirectionY * force * config.mouseForce;
            }
        }

        // Apply friction/damping to return to base speed
        let currentSpeedSq = p.vx * p.vx + p.vy * p.vy;
        if (currentSpeedSq > targetSpeedSq) {
            p.vx *= 0.98;
            p.vy *= 0.98;
        } else if (currentSpeedSq < minSpeedSq) {
            // Gentle nudge if too slow
            p.vx *= 1.02;
            p.vy *= 1.02;
        }
    }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { _updateParticlesLogic };
}

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });

    // Palette follows the design system theme: ink nodes and terracotta mouse links.
    const PALETTES = {
        light: { node: '18, 22, 31', link: '18, 22, 31', accent: '173, 67, 20' },
        dark: { node: '230, 234, 240', link: '230, 234, 240', accent: '229, 138, 94' }
    };
    const colorSchemeMedia = typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    function currentPalette() {
        const forced = document.documentElement.getAttribute('data-theme');
        if (forced === 'dark' || forced === 'light') return PALETTES[forced];
        return colorSchemeMedia && colorSchemeMedia.matches ? PALETTES.dark : PALETTES.light;
    }

    let palette = currentPalette();

    const config = {
        particleCount: 150, // Number of particles
        particleRadius: 1.5,
        backgroundColor: 'transparent',
        linkDistance: 120, // Max distance to draw a line between particles
        mouseLinkDistance: 150, // Max distance to draw a line to the mouse
        mouseRepelDistance: 100, // Distance mouse repels particles
        mouseForce: 0.03, // Speed of repel
        particleSpeed: 0.3 // Base speed of particles
    };

    const LINK_BINS = 5;
    const linkBins = Array.from({ length: LINK_BINS }, () => []);
    const MOUSE_BINS = 3;
    const mouseBins = Array.from({ length: MOUSE_BINS }, () => []);

    let width, height;
    let particles = [];
    let mouse = { x: -1000, y: -1000, isActive: false };

    // Initialize Particles
    function initParticles() {
        width = canvas.parentElement.clientWidth;
        height = canvas.parentElement.clientHeight;
        const dpr = window.devicePixelRatio || 1;

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        ctx.scale(dpr, dpr);

        // Adjust particle count based on screen size to keep density consistent
        const area = width * height;
        const targetParticles = Math.floor(area / 12000);
        config.particleCount = Math.min(Math.max(50, targetParticles), 300);

        particles = [];

        for (let i = 0; i < config.particleCount; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * config.particleSpeed * 2,
                vy: (Math.random() - 0.5) * config.particleSpeed * 2,
                baseX: 0,
                baseY: 0,
                radius: Math.random() * 1 + config.particleRadius
            });
        }
    }

    // Update Particles physics
    function updateParticles() {
        if (typeof _updateParticlesLogic === 'function') {
            _updateParticlesLogic(particles, width, height, mouse, config);
        }
    }

    // Render loop (batched by opacity bins to minimize Canvas2D state changes and stroke() calls)
    function render() {
        ctx.clearRect(0, 0, width, height);
        ctx.lineWidth = 1;

        for (let b = 0; b < LINK_BINS; b++) linkBins[b].length = 0;
        for (let b = 0; b < MOUSE_BINS; b++) mouseBins[b].length = 0;

        const linkDist = config.linkDistance;
        const linkDistanceSq = linkDist * linkDist;
        const linkDistanceInv = 1 / linkDist;
        const mouseDist = config.mouseLinkDistance;
        const mouseLinkDistanceSq = mouseDist * mouseDist;
        const mouseLinkDistanceInv = 1 / mouseDist;
        const n = particles.length;

        for (let i = 0; i < n; i++) {
            const p1 = particles[i];

            for (let j = i + 1; j < n; j++) {
                const p2 = particles[j];
                const dx = p1.x - p2.x;
                if (dx >= linkDist || dx <= -linkDist) continue;
                const dy = p1.y - p2.y;
                if (dy >= linkDist || dy <= -linkDist) continue;

                const distSq = dx * dx + dy * dy;
                if (distSq < linkDistanceSq) {
                    const opacity = 1 - (Math.sqrt(distSq) * linkDistanceInv);
                    const bin = Math.min(LINK_BINS - 1, (opacity * LINK_BINS) | 0);
                    linkBins[bin].push(p1.x, p1.y, p2.x, p2.y);
                }
            }

            if (mouse.isActive) {
                const mdx = p1.x - mouse.x;
                if (mdx >= mouseDist || mdx <= -mouseDist) continue;
                const mdy = p1.y - mouse.y;
                if (mdy >= mouseDist || mdy <= -mouseDist) continue;

                const mDistSq = mdx * mdx + mdy * mdy;
                if (mDistSq < mouseLinkDistanceSq) {
                    const opacity = 1 - (Math.sqrt(mDistSq) * mouseLinkDistanceInv);
                    const bin = Math.min(MOUSE_BINS - 1, (opacity * MOUSE_BINS) | 0);
                    mouseBins[bin].push(p1.x, p1.y, mouse.x, mouse.y);
                }
            }
        }

        for (let b = 0; b < LINK_BINS; b++) {
            const pts = linkBins[b];
            if (!pts.length) continue;
            const alpha = ((b + 0.5) / LINK_BINS) * 0.14;
            ctx.beginPath();
            for (let k = 0; k < pts.length; k += 4) {
                ctx.moveTo(pts[k], pts[k + 1]);
                ctx.lineTo(pts[k + 2], pts[k + 3]);
            }
            ctx.strokeStyle = `rgba(${palette.link}, ${alpha.toFixed(3)})`;
            ctx.stroke();
        }

        if (mouse.isActive) {
            for (let b = 0; b < MOUSE_BINS; b++) {
                const pts = mouseBins[b];
                if (!pts.length) continue;
                const alpha = ((b + 0.5) / MOUSE_BINS) * 0.65;
                ctx.beginPath();
                for (let k = 0; k < pts.length; k += 4) {
                    ctx.moveTo(pts[k], pts[k + 1]);
                    ctx.lineTo(pts[k + 2], pts[k + 3]);
                }
                ctx.strokeStyle = `rgba(${palette.accent}, ${alpha.toFixed(3)})`;
                ctx.stroke();
            }
        }

        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            const p = particles[i];
            ctx.moveTo(p.x + p.radius, p.y);
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        }
        ctx.fillStyle = `rgba(${palette.node}, 0.4)`;
        ctx.fill();
    }

    // Animation Loop
    let animationId = null;
    let isVisible = true;

    // Draw a single static frame when the OS asks for reduced motion
    const reduceMotion = typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function stopLoop() {
        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }

    function animate() {
        animationId = null;
        if (!isVisible || document.hidden) return;
        if (reduceMotion) {
            render();
            return;
        }
        updateParticles();
        render();
        animationId = requestAnimationFrame(animate);
    }

    function scheduleAnimate() {
        if (animationId === null && isVisible && !document.hidden) {
            animationId = requestAnimationFrame(animate);
        }
    }

    // Setup Intersection Observer to pause when off-screen
    const canvasObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                if (!isVisible) {
                    isVisible = true;
                    scheduleAnimate();
                }
            } else {
                isVisible = false;
                stopLoop();
            }
        });
    }, { threshold: 0 });

    canvasObserver.observe(canvas);

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopLoop();
        } else if (isVisible) {
            scheduleAnimate();
        }
    });

    // Resize handler
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            initParticles();
            if (reduceMotion) render();
        }, 200);
    });

    // Mouse Tracking
    window.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
        mouse.isActive = true;
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
        mouse.isActive = false;
        mouse.x = -1000;
        mouse.y = -1000;
    });

    // Update cached palette when theme changes
    document.addEventListener('themechange', () => {
        palette = currentPalette();
        if (reduceMotion) render();
    });

    if (colorSchemeMedia && typeof colorSchemeMedia.addEventListener === 'function') {
        colorSchemeMedia.addEventListener('change', () => {
            palette = currentPalette();
            if (reduceMotion) render();
        });
    }

    // Initialize particles synchronously (lightweight math) and schedule first paint via rAF
    initParticles();
    animationId = requestAnimationFrame(animate);
});
