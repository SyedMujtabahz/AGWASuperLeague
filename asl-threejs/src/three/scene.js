import * as THREE from 'three';
import {
  createWalnutTextures,
  createCarvedBallWoodTextures,
  createBrushedBrassTextures,
  createPlaqueTextures,
  createLeatherBallTextures,
  createWillowBatTextures,
  createTurfTextures,
  createHeritageEnvMap,
} from './textures.js';
import {
  buildAGWATrophy,
  buildLeatherCricketBall,
  buildWillowCricketBat,
  buildWicketsAndBails,
} from './models.js';

function countSceneTriangles(root) {
  let tris = 0;
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      const g = obj.geometry;
      const count = g.index ? g.index.count : g.attributes.position.count;
      const mult = obj.isInstancedMesh ? obj.count : 1;
      tris += Math.round((count / 3) * mult);
    }
  });
  return tris;
}

/**
 * Convert a DOM element's viewport rect center into 3D world coordinates at plane z = targetZ
 */
function rectCenterToWorld(rect, vw, vh, camera, targetZ = 0) {
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const ndcX = (cx / vw) * 2 - 1;
  const ndcY = -(cy / vh) * 2 + 1;

  const dist = camera.position.z - targetZ;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const worldH = 2 * Math.tan(vFov * 0.5) * dist;
  const worldW = worldH * camera.aspect;

  return {
    x: ndcX * (worldW * 0.5),
    y: ndcY * (worldH * 0.5),
    widthWorld: (rect.width / vw) * worldW,
    heightWorld: (rect.height / vh) * worldH,
  };
}

export function initCricketScene({
  canvas,
  trophyZone,
  equipmentZone,
  wicketsZone,
  onReady,
  onFallback,
}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    if (onFallback) onFallback(err);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x143624, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x143624);

  const envTex = createHeritageEnvMap(renderer);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 0, 10.5);

  // Warm studio heritage lighting (no neon, no cold blue/purple)
  const hemi = new THREE.HemisphereLight(0xfff4df, 0x163826, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
  keyLight.position.set(4.5, 6.5, 6.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe5b95c, 1.05);
  rimLight.position.set(-5.0, 3.0, -3.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xfaf2e4, 0.55);
  fillLight.position.set(-3.0, -1.5, 4.5);
  scene.add(fillLight);

  // Procedural materials
  const walnutTex = createWalnutTextures();
  const carvedBallTex = createCarvedBallWoodTextures();
  const brassTex = createBrushedBrassTextures();
  const plaqueTex = createPlaqueTextures();
  const leatherTex = createLeatherBallTextures();
  const willowTex = createWillowBatTextures();
  const turfTex = createTurfTextures();

  const mats = {
    walnut: new THREE.MeshStandardMaterial({
      map: walnutTex.map,
      bumpMap: walnutTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.34,
      metalness: 0.08,
      envMapIntensity: 0.9,
    }),
    walnutDark: new THREE.MeshStandardMaterial({
      color: 0x2c1408,
      roughness: 0.48,
      metalness: 0.05,
    }),
    carvedBallWood: new THREE.MeshStandardMaterial({
      map: carvedBallTex.map,
      bumpMap: carvedBallTex.bumpMap,
      bumpScale: 0.045,
      roughness: 0.32,
      metalness: 0.10,
      envMapIntensity: 1.05,
    }),
    brass: new THREE.MeshStandardMaterial({
      map: brassTex.map,
      bumpMap: brassTex.bumpMap,
      bumpScale: 0.01,
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 1.25,
    }),
    brassBright: new THREE.MeshStandardMaterial({
      color: 0xdab254,
      roughness: 0.22,
      metalness: 0.92,
      envMapIntensity: 1.35,
    }),
    plaque: new THREE.MeshStandardMaterial({
      map: plaqueTex.map,
      bumpMap: plaqueTex.bumpMap,
      bumpScale: 0.018,
      roughness: 0.26,
      metalness: 0.86,
      envMapIntensity: 1.2,
    }),
    leather: new THREE.MeshStandardMaterial({
      map: leatherTex.map,
      bumpMap: leatherTex.bumpMap,
      bumpScale: 0.02,
      roughness: 0.38,
      metalness: 0.05,
      envMapIntensity: 0.85,
    }),
    ivoryThread: new THREE.MeshStandardMaterial({
      color: 0xfaf7f2,
      roughness: 0.65,
      metalness: 0.02,
    }),
    willow: new THREE.MeshStandardMaterial({
      map: willowTex.map,
      bumpMap: willowTex.bumpMap,
      bumpScale: 0.016,
      roughness: 0.45,
      metalness: 0.04,
      envMapIntensity: 0.75,
    }),
    grip: new THREE.MeshStandardMaterial({
      map: willowTex.gripMap,
      roughness: 0.75,
      metalness: 0.05,
    }),
    turf: new THREE.MeshStandardMaterial({
      map: turfTex.map,
      roughness: 0.88,
      metalness: 0.0,
    }),
  };

  // Build 3D models
  const trophy = buildAGWATrophy(mats);
  const leatherBall = buildLeatherCricketBall(mats);
  const willowBat = buildWillowCricketBat(mats);
  const wickets = buildWicketsAndBails(mats);

  scene.add(trophy.group);
  scene.add(leatherBall);
  scene.add(willowBat);
  scene.add(wickets.group);

  // Subtle decorative turf/brass ground ring under hero trophy
  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.62, 48),
    new THREE.MeshBasicMaterial({
      color: 0xc89d3c,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = -2.14;
  trophy.group.add(haloRing);

  const totalTriangles = countSceneTriangles(scene);
  canvas.dataset.triangles = String(totalTriangles);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Responsive viewport sizing
  let vw = window.innerWidth;
  let vh = window.innerHeight;

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    // Widen FOV slightly on narrow portrait screens so 3D geometry never clips
    camera.fov = vw < 520 ? 44 : 38;
    camera.position.z = vw < 520 ? 11.4 : 10.5;
    camera.updateProjectionMatrix();
  }
  resize();

  // Touch / pointer drag state for Hero AGWA Trophy
  let isDragging = false;
  let dragLastX = 0;
  let dragYawOffset = -0.18; // slight hero three-quarter angle showing pillars + AGWA plaque
  let dragYawVelocity = 0;
  let autoSpinPhase = 0;

  if (trophyZone) {
    trophyZone.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragLastX = e.clientX;
      dragYawVelocity = 0;
      trophyZone.setPointerCapture?.(e.pointerId);
    });
    trophyZone.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragLastX;
      dragLastX = e.clientX;
      const delta = dx * 0.011;
      dragYawOffset += delta;
      dragYawVelocity = delta;
    });
    const endDrag = (e) => {
      isDragging = false;
      trophyZone.releasePointerCapture?.(e.pointerId);
    };
    trophyZone.addEventListener('pointerup', endDrag);
    trophyZone.addEventListener('pointercancel', endDrag);
  }

  // Bail pop physics state
  const bailPhysics = {
    active: false,
    t: 0,
    rattle: 0,
    left: { x: -0.26, y: wickets.bailRestY, z: 0, vx: -0.55, vy: 2.8, vz: 0.45, rx: 0, rz: 0 },
    right: { x: 0.26, y: wickets.bailRestY, z: 0, vx: 0.62, vy: 3.15, vz: -0.35, rx: 0, rz: 0 },
  };

  function triggerWicketsPop() {
    bailPhysics.active = true;
    bailPhysics.t = 0;
    bailPhysics.rattle = 1.0;
    bailPhysics.left = {
      x: -0.26,
      y: wickets.bailRestY,
      z: 0,
      vx: -0.45,
      vy: 2.75,
      vz: 0.32,
      rx: 0,
      rz: 0,
    };
    bailPhysics.right = {
      x: 0.26,
      y: wickets.bailRestY,
      z: 0,
      vx: 0.52,
      vy: 3.1,
      vz: -0.26,
      rx: 0,
      rz: 0,
    };
  }

  // Throttled raycasting for hover / tap on wickets
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let lastRaycastAt = 0;
  let lastScrollAt = 0;
  let hoveredWickets = false;

  if (wicketsZone) {
    wicketsZone.addEventListener('pointerenter', () => triggerWicketsPop());
    wicketsZone.addEventListener('click', () => triggerWicketsPop());
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      const now = performance.now();
      if (now - lastRaycastAt < 70 || now - lastScrollAt < 90) return;
      lastRaycastAt = now;
      if (!wickets.group.visible) return;

      pointerNdc.x = (e.clientX / vw) * 2 - 1;
      pointerNdc.y = -(e.clientY / vh) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(wickets.group, true);
      if (hits.length > 0 && !hoveredWickets) {
        hoveredWickets = true;
        triggerWicketsPop();
      } else if (hits.length === 0) {
        hoveredWickets = false;
      }
    },
    { passive: true }
  );

  // Scroll tracking (lightweight passive listener)
  let scrollProgress = 0;
  let smoothScroll = 0;
  window.addEventListener(
    'scroll',
    () => {
      lastScrollAt = performance.now();
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      scrollProgress = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
    },
    { passive: true }
  );

  window.addEventListener('resize', resize, { passive: true });

  // Pause loop automatically when tab is hidden
  let rafId = 0;
  let running = true;
  let prevTime = performance.now();
  let firstFrameSent = false;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      running = true;
      prevTime = performance.now();
      if (!rafId) rafId = requestAnimationFrame(animate);
    }
  });

  function updateBailPhysics(dt) {
    if (!bailPhysics.active) return;

    bailPhysics.t += dt;
    const g = -11.5;

    for (const side of ['left', 'right']) {
      const b = bailPhysics[side];
      b.vy += g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += (side === 'left' ? 7.5 : -8.5) * dt;
      b.rz += (side === 'left' ? 9.2 : -9.8) * dt;

      // Return cleanly to rest groove after the crisp arc
      if (b.y <= wickets.bailRestY && b.vy < 0) {
        b.y = wickets.bailRestY;
        const restX = side === 'left' ? -0.26 : 0.26;
        b.x = THREE.MathUtils.lerp(b.x, restX, 0.55);
        b.z = THREE.MathUtils.lerp(b.z, 0, 0.55);
        if (Math.abs(b.vy) > 0.7) {
          b.vy = -b.vy * 0.28;
          b.vx *= 0.35;
          b.vz *= 0.35;
        } else {
          b.x = restX;
          b.z = 0;
          b.vy = 0;
          b.vx = 0;
          b.vz = 0;
          b.rx = 0;
          b.rz = 0;
        }
      }
    }

    wickets.bailLeft.position.set(bailPhysics.left.x, bailPhysics.left.y, bailPhysics.left.z);
    wickets.bailLeft.rotation.set(bailPhysics.left.rx, 0, bailPhysics.left.rz);

    wickets.bailRight.position.set(bailPhysics.right.x, bailPhysics.right.y, bailPhysics.right.z);
    wickets.bailRight.rotation.set(bailPhysics.right.rx, 0, bailPhysics.right.rz);

    // Subtle stump rattle
    if (bailPhysics.rattle > 0.01) {
      bailPhysics.rattle = Math.max(0, bailPhysics.rattle - dt * 2.4);
      const vib = Math.sin(bailPhysics.t * 48) * 0.055 * bailPhysics.rattle;
      wickets.stumps[0].rotation.z = vib;
      wickets.stumps[1].rotation.z = -vib * 0.8;
      wickets.stumps[2].rotation.z = vib * 1.1;
    } else {
      wickets.stumps.forEach((s) => {
        s.rotation.z = 0;
      });
    }

    if (
      bailPhysics.left.vy === 0 &&
      bailPhysics.right.vy === 0 &&
      bailPhysics.rattle === 0
    ) {
      bailPhysics.active = false;
    }
  }

  function animate(now) {
    if (!running) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
    prevTime = now;

    smoothScroll += (scrollProgress - smoothScroll) * Math.min(1, dt * 8);

    // 1. Hero Trophy positioning anchored cleanly to #trophy-touch-zone
    if (trophyZone) {
      const r = trophyZone.getBoundingClientRect();
      const inView = r.bottom > -80 && r.top < vh + 80;
      trophy.group.visible = inView;

      if (inView) {
        const worldPos = rectCenterToWorld(r, vw, vh, camera, 0);
        // Fit cleanly inside both width and height of the trophy stage on all screens
        const scaleH = (worldPos.heightWorld * 0.78) / 4.35;
        const scaleW = (worldPos.widthWorld * 0.80) / 2.85;
        const desiredScale = THREE.MathUtils.clamp(Math.min(scaleH, scaleW), 0.18, 0.96);
        trophy.group.scale.setScalar(desiredScale);
        trophy.group.position.set(worldPos.x, worldPos.y + 0.06 * desiredScale, 0);
      }
    }

    // Smooth trophy turntable + touch drag inertia
    if (!isDragging) {
      dragYawOffset += dragYawVelocity;
      dragYawVelocity *= 0.92;
      if (!reduceMotion) {
        autoSpinPhase += dt * 0.34;
      }
    }
    const gentleYaw = reduceMotion ? 0 : Math.sin(autoSpinPhase) * 0.24;
    trophy.group.rotation.y = dragYawOffset + gentleYaw;
    trophy.group.rotation.x = THREE.MathUtils.lerp(0.04, -0.06, Math.min(1, smoothScroll * 3));

    // 2. Leather Cricket Ball & Willow Bat choreography
    // Anchored inside #equipment-stage when visible, and gently orbiting in margins on wide desktop
    if (equipmentZone) {
      const er = equipmentZone.getBoundingClientRect();
      const isMobile = vw < 860;
      const eqVisible = er.bottom > 0 && er.top < vh;

      if (eqVisible) {
        const wPos = rectCenterToWorld(er, vw, vh, camera, -0.4);
        const spreadX = Math.min(wPos.widthWorld * 0.24, 1.85);
        const batScale = THREE.MathUtils.clamp(
          Math.min((wPos.heightWorld * 0.74) / 2.6, (wPos.widthWorld * 0.38) / 2.0),
          0.26,
          0.60
        );
        const ballScale = THREE.MathUtils.clamp(
          Math.min((wPos.heightWorld * 0.60) / 1.15, (wPos.widthWorld * 0.26) / 1.15),
          0.32,
          0.82
        );

        willowBat.visible = true;
        leatherBall.visible = true;

        willowBat.scale.setScalar(batScale);
        willowBat.position.set(
          wPos.x - spreadX,
          wPos.y + Math.sin(now * 0.0014) * 0.04,
          -0.4
        );
        willowBat.rotation.set(0.18, 0.45 + smoothScroll * 1.4, -0.78);

        leatherBall.scale.setScalar(ballScale);
        leatherBall.position.set(
          wPos.x + spreadX,
          wPos.y - Math.sin(now * 0.0014) * 0.05,
          -0.1
        );
        leatherBall.rotation.set(smoothScroll * 6.0, now * 0.0008, smoothScroll * 3.5);
      } else if (!isMobile && smoothScroll > 0.22 && smoothScroll < 0.85) {
        // Subtle far-margin float on wide desktop viewports without touching text cards
        const marginX = (vw / vh) * 2.95;
        willowBat.visible = true;
        leatherBall.visible = true;
        willowBat.scale.setScalar(0.68);
        willowBat.position.set(-marginX, Math.sin(smoothScroll * Math.PI) * 0.5, -1.6);
        willowBat.rotation.set(0.2, smoothScroll * 2.2, -0.35);

        leatherBall.scale.setScalar(0.76);
        leatherBall.position.set(marginX, -Math.cos(smoothScroll * Math.PI) * 0.6, -1.2);
        leatherBall.rotation.set(smoothScroll * 8.0, now * 0.001, 0.4);
      } else {
        willowBat.visible = false;
        leatherBall.visible = false;
      }
    }

    // 3. Wooden Wickets & Bails anchored to #wickets-stage in the Perks header
    if (wicketsZone) {
      const wr = wicketsZone.getBoundingClientRect();
      const wVisible = wr.bottom > 0 && wr.top < vh;
      wickets.group.visible = wVisible;
      if (wVisible) {
        const wPos = rectCenterToWorld(wr, vw, vh, camera, 0.2);
        const scaleH = (wPos.heightWorld * 0.60) / 2.65;
        const scaleW = (wPos.widthWorld * 0.78) / 2.48;
        const wScale = THREE.MathUtils.clamp(Math.min(scaleH, scaleW), 0.18, 0.78);
        wickets.group.scale.setScalar(wScale);
        wickets.group.position.set(wPos.x, wPos.y, 0.2);
        wickets.group.rotation.y = reduceMotion ? -0.22 : Math.sin(now * 0.0007) * 0.22 - 0.12;
        wickets.group.rotation.x = 0.14;
      }
    }

    updateBailPhysics(dt);

    // Keep camera aligned to y=0 so projected DOM stage coordinates stay exact
    camera.position.y = 0;

    renderer.render(scene, camera);

    if (!firstFrameSent) {
      firstFrameSent = true;
      if (onReady) onReady({ triangles: totalTriangles });
    }
  }

  rafId = requestAnimationFrame(animate);

  return {
    triggerWicketsPop,
    getTriangleCount: () => totalTriangles,
    dispose() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      envTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
