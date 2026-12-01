/* Sample Subway 3D viewer
   - Mouse/trackpad: drag to rotate straight away. The scroll wheel keeps
     scrolling the page, so the viewer never traps someone reading.
   - Touch: the model stays locked until "Tap to rotate" is pressed, so a
     swipe over the hero still scrolls the page.
   - Toolbar: pause/resume spin, reset view, full screen (zoom is enabled
     in full screen, where there is no page to scroll). */
function init3dViewer() {
  const container = document.getElementById('3d-container');
  if (!container) return;
  const wrapper = container.closest('.model-viewer') || container.parentElement;

  if (typeof THREE === 'undefined' || typeof THREE.OrbitControls === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
    init3dViewer.tries = (init3dViewer.tries || 0) + 1;
    if (init3dViewer.tries > 100) {
      wrapper.classList.add('is-failed');
      return;
    }
    setTimeout(init3dViewer, 100);
    return;
  }

  const reduceMotion = typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine)').matches;

  const loaderEl = document.getElementById('model-loader');
  const progressEl = wrapper.querySelector('[data-progress]');
  const hintEl = wrapper.querySelector('.model-viewer-hint');
  const toggleBtn = document.getElementById('toggle-3d-controls');
  const spinBtn = wrapper.querySelector('[data-action="spin"]');
  const resetBtn = wrapper.querySelector('[data-action="reset"]');
  const fullBtn = wrapper.querySelector('[data-action="fullscreen"]');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch (err) {
    console.warn('WebGL unavailable, showing the static render instead:', err);
    wrapper.classList.add('is-failed');
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 50000);

  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  // Studio lighting: a cool key, a soft fill and a rim so the white body
  // keeps its edges against both the light and dark stage.
  scene.add(new THREE.HemisphereLight(0xf4f6fa, 0x3a4252, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(6, 10, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb4cc, 0.45);
  rim.position.set(-6, 3, -8);
  scene.add(rim);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.rotateSpeed = 0.8;
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 1.2;

  let touchUnlocked = false;
  const setInteractive = (on) => {
    controls.enabled = on;
    container.style.pointerEvents = on ? 'auto' : 'none';
    container.classList.toggle('interactive', on);
    wrapper.classList.toggle('is-interactive', on);
  };
  // Touch screens start locked; mouse users can drag right away.
  setInteractive(finePointer);

  let spinning = controls.autoRotate;
  const setSpin = (on) => {
    spinning = on;
    controls.autoRotate = on;
    if (spinBtn) {
      spinBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const label = on ? 'Pause rotation' : 'Resume rotation';
      spinBtn.setAttribute('aria-label', label);
      spinBtn.title = label;
    }
  };
  setSpin(spinning);

  let home = null;
  const resetView = () => {
    if (!home) return;
    camera.position.copy(home.position);
    controls.target.copy(home.target);
    camera.updateProjectionMatrix();
    controls.update();
  };

  const hideHint = () => {
    if (hintEl) hintEl.classList.add('is-hidden');
  };
  controls.addEventListener('start', () => {
    hideHint();
    controls.autoRotate = false;
  });
  controls.addEventListener('end', () => {
    controls.autoRotate = spinning;
  });

  const finishLoading = () => {
    wrapper.classList.add('is-loaded');
    if (loaderEl) {
      loaderEl.classList.add('hidden');
      setTimeout(() => loaderEl.remove(), 600);
    }
  };

  const setupModel = (gltf) => {
    const model = gltf.scene;

    model.traverse((child) => {
      if (!child.isMesh) return;
      const parentName = child.parent ? child.parent.name : '';
      const name = (child.name + ' ' + parentName).replace(/_/g, ' ');

      let color = 0xe6e8eb;
      let metalness = 0.2;
      let roughness = 0.45;
      let transparent = false;
      let opacity = 1;

      if (/608 Bearing|Nickel Strip|Hex socket|SHAFT|CONNECTION/.test(name)) {
        color = 0xb8bece; metalness = 0.6; roughness = 0.25;
      } else if (/Part 16|Part 14|Part 18|Part 21|COVER/.test(name)) {
        color = 0xd85e28; metalness = 0.1; roughness = 0.5;
      } else if (/Panel Cover|Lid/.test(name)) {
        color = 0x9099a3; transparent = true; opacity = 0.45; metalness = 0.3; roughness = 0.15;
      } else if (/Molicel|Cell/.test(name)) {
        color = 0x9e9891; metalness = 0.3;
      } else if (/ContainerInterior|ContainerBody|Frame|load cell/.test(name)) {
        color = 0xdcdfe3;
      }

      child.material = new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent, opacity });
    });

    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);

    const pivot = new THREE.Group();
    pivot.add(model);
    pivot.rotation.set(-Math.PI / 6, -Math.PI / 4, 0);
    scene.add(pivot);

    const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
    camera.near = Math.max(0.1, radius * 0.01);
    camera.far = radius * 20;
    const distance = radius * 2.9;
    camera.position.set(distance * 0.75, distance * 0.45, distance * 0.75);
    controls.target.set(0, 0, 0);
    controls.minDistance = radius * 0.8;
    controls.maxDistance = radius * 4;
    camera.updateProjectionMatrix();
    controls.update();
    home = { position: camera.position.clone(), target: controls.target.clone() };

    finishLoading();
  };

  const onProgress = (event) => {
    if (!progressEl || !event.lengthComputable || !event.total) return;
    const pct = Math.round((event.loaded / event.total) * 100);
    progressEl.style.setProperty('--progress', pct + '%');
    progressEl.setAttribute('aria-valuenow', String(pct));
  };

  const fail = (error) => {
    console.error('3D model failed to load, showing the static render instead:', error);
    wrapper.classList.add('is-failed');
    if (loaderEl) loaderEl.remove();
  };

  const dracoLoader = new THREE.DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
  const loader = new THREE.GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  loader.load('assets/SampleSubway/SampleSubwayExtremeCompress.glb', setupModel, onProgress, (error) => {
    console.warn('Draco model failed, trying the uncompressed file:', error);
    new THREE.GLTFLoader().load('assets/SampleSubway/SampleSubway.glb', setupModel, onProgress, fail);
  });

  // Touch lock toggle
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      touchUnlocked = !touchUnlocked;
      setInteractive(touchUnlocked);
      controls.enableZoom = touchUnlocked || isFullscreen();
      toggleBtn.setAttribute('aria-pressed', touchUnlocked ? 'true' : 'false');
      toggleBtn.classList.toggle('active', touchUnlocked);
      const btnText = toggleBtn.querySelector('.btn-text');
      if (btnText) btnText.textContent = touchUnlocked ? 'Done' : 'Tap to rotate';
      if (touchUnlocked) hideHint();
    });
  }

  if (spinBtn) spinBtn.addEventListener('click', () => setSpin(!spinning));
  if (resetBtn) resetBtn.addEventListener('click', resetView);

  const isFullscreen = () => document.fullscreenElement === wrapper || wrapper.classList.contains('is-expanded');
  const syncFullscreen = () => {
    const full = isFullscreen();
    controls.enableZoom = full || touchUnlocked;
    if (full) setInteractive(true);
    else if (!finePointer && !touchUnlocked) setInteractive(false);
    if (fullBtn) {
      const label = full ? 'Exit full screen' : 'Full screen';
      fullBtn.setAttribute('aria-label', label);
      fullBtn.title = label;
      fullBtn.setAttribute('aria-pressed', full ? 'true' : 'false');
    }
    setTimeout(onResize, 50);
  };

  if (fullBtn) {
    fullBtn.addEventListener('click', () => {
      if (wrapper.requestFullscreen) {
        if (document.fullscreenElement) document.exitFullscreen();
        else wrapper.requestFullscreen().catch(() => {
          wrapper.classList.toggle('is-expanded');
          syncFullscreen();
        });
      } else {
        // iOS Safari has no element full screen: fill the window instead.
        wrapper.classList.toggle('is-expanded');
        document.documentElement.classList.toggle('model-viewer-open', wrapper.classList.contains('is-expanded'));
        syncFullscreen();
      }
    });
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrapper.classList.contains('is-expanded')) {
        wrapper.classList.remove('is-expanded');
        document.documentElement.classList.remove('model-viewer-open');
        syncFullscreen();
      }
    });
  }

  function onResize() {
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', onResize);
  setTimeout(onResize, 100);

  // Render loop pauses off-screen and in hidden tabs.
  let rafId = null;
  let isInView = true;

  const animate = () => {
    rafId = null;
    if (!isInView || document.hidden) return;
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  };
  const startLoop = () => {
    if (rafId === null && isInView && !document.hidden) rafId = requestAnimationFrame(animate);
  };
  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isInView = entry.isIntersecting;
        if (isInView) startLoop();
        else stopLoop();
      });
    }, { threshold: 0 }).observe(container);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  startLoop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init3dViewer);
} else {
  init3dViewer();
}
