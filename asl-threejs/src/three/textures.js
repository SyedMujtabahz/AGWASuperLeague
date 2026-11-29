import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(canvas, { srgb = true, repeat = [1, 1], anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/* Deterministic pseudo-random helper so procedural grains never flicker */
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Rich polished walnut wood grain (#5C3317 base with #2E1608 and #7C4722 cathedral grain)
 */
export function createWalnutTextures() {
  const size = 256;
  const [cCol, ctxC] = makeCanvas(size, size);
  const [cBmp, ctxB] = makeCanvas(size, size);
  const imgC = ctxC.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const wave =
        Math.sin(nx * Math.PI * 10 + Math.sin(ny * Math.PI * 4) * 1.45) * 0.5 +
        Math.sin(nx * Math.PI * 24 + Math.cos(ny * Math.PI * 6) * 0.8) * 0.25 +
        (hash2(x * 0.25, y * 0.08) - 0.5) * 0.22;
      const t = Math.max(0, Math.min(1, 0.5 + wave * 0.45));

      // Interpolate #2E1608 -> #5C3317 -> #7C4722
      let r, g, b;
      if (t < 0.5) {
        const k = t * 2;
        r = 46 + (92 - 46) * k;
        g = 22 + (51 - 22) * k;
        b = 8 + (23 - 8) * k;
      } else {
        const k = (t - 0.5) * 2;
        r = 92 + (124 - 92) * k;
        g = 51 + (71 - 51) * k;
        b = 23 + (34 - 23) * k;
      }

      const pore = hash2(x, y * 0.25) > 0.94 ? -18 : 0;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, r + pore));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, g + pore * 0.7));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, b + pore * 0.4));
      imgC.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, Math.round(t * 215 + (pore < 0 ? -40 : 20))));
      imgB.data[idx] = bv;
      imgB.data[idx + 1] = bv;
      imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  return {
    map: toTex(cCol, { srgb: true, repeat: [1, 1] }),
    bumpMap: toTex(cBmp, { srgb: false, repeat: [1, 1] }),
  };
}

/**
 * Ornate carved scroll wood texture for the wooden crown cricket ball
 */
export function createCarvedBallWoodTextures() {
  const size = 256;
  const [cCol, ctxC] = makeCanvas(size, size);
  const [cBmp, ctxB] = makeCanvas(size, size);

  ctxC.fillStyle = '#5C3317';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#9a9a9a';
  ctxB.fillRect(0, 0, size, size);

  // Subtle wood grain base streaks
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * size;
    ctxC.strokeStyle = i % 2 === 0 ? 'rgba(46,22,8,0.28)' : 'rgba(124,71,34,0.22)';
    ctxC.lineWidth = 1.5;
    ctxC.beginPath();
    ctxC.moveTo(0, y);
    ctxC.bezierCurveTo(size * 0.3, y + 6, size * 0.7, y - 6, size, y);
    ctxC.stroke();
  }

  // Carved botanical scroll filigree rings
  ctxC.lineCap = 'round';
  ctxB.lineCap = 'round';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const cx = (col + 0.5) * (size / 6);
      const cy = (row + 0.5) * (size / 4);
      const rad = 14 + ((row + col) % 2) * 5;

      ctxC.strokeStyle = 'rgba(34, 15, 5, 0.45)';
      ctxC.lineWidth = 2.2;
      ctxC.beginPath();
      ctxC.arc(cx, cy, rad, 0.2, Math.PI * 1.45);
      ctxC.stroke();

      ctxC.strokeStyle = 'rgba(148, 92, 46, 0.35)';
      ctxC.lineWidth = 1.4;
      ctxC.beginPath();
      ctxC.arc(cx + 2, cy - 2, rad * 0.55, Math.PI * 0.6, Math.PI * 1.8);
      ctxC.stroke();

      ctxB.strokeStyle = '#383838';
      ctxB.lineWidth = 2.6;
      ctxB.beginPath();
      ctxB.arc(cx, cy, rad, 0.2, Math.PI * 1.45);
      ctxB.stroke();

      ctxB.strokeStyle = '#dedede';
      ctxB.lineWidth = 1.4;
      ctxB.beginPath();
      ctxB.arc(cx + 2, cy - 2, rad * 0.55, Math.PI * 0.6, Math.PI * 1.8);
      ctxB.stroke();
    }
  }

  return {
    map: toTex(cCol, { srgb: true }),
    bumpMap: toTex(cBmp, { srgb: false }),
  };
}

/**
 * Brushed championship brass (#C89D3C) horizontal micro-brush texture
 */
export function createBrushedBrassTextures() {
  const size = 256;
  const [cCol, ctxC] = makeCanvas(size, size);
  const [cBmp, ctxB] = makeCanvas(size, size);

  const grad = ctxC.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#C89D3C');
  grad.addColorStop(0.5, '#D7B056');
  grad.addColorStop(1, '#B3872E');
  ctxC.fillStyle = grad;
  ctxC.fillRect(0, 0, size, size);

  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = Math.floor(110 + hash2(y, 17) * 45);
    ctxB.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctxB.fillRect(0, y, size, 1);

    if (hash2(y, 91) > 0.7) {
      ctxC.fillStyle = 'rgba(255, 240, 200, 0.08)';
      ctxC.fillRect(0, y, size, 1);
    }
  }

  return {
    map: toTex(cCol, { srgb: true }),
    bumpMap: toTex(cBmp, { srgb: false }),
  };
}

/**
 * Front engraved brushed-brass "AGWA" nameplate texture + bump map
 */
export function createPlaqueTextures() {
  const w = 512;
  const h = 256;
  const [cCol, ctxC] = makeCanvas(w, h);
  const [cBmp, ctxB] = makeCanvas(w, h);

  // Rich brushed gold gradient
  const grad = ctxC.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#D4AC4E');
  grad.addColorStop(0.35, '#DFBD69');
  grad.addColorStop(0.68, '#C89D3C');
  grad.addColorStop(1, '#AE8228');
  ctxC.fillStyle = grad;
  ctxC.fillRect(0, 0, w, h);

  // Horizontal brushed sheen lines
  ctxB.fillStyle = '#909090';
  ctxB.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) {
    const v = 135 + Math.floor(hash2(y, 7) * 30);
    ctxB.fillStyle = `rgb(${v},${v},${v})`;
    ctxB.fillRect(0, y, w, 1);
    ctxC.fillStyle = y % 4 === 0 ? 'rgba(255,244,210,0.06)' : 'rgba(90,60,15,0.05)';
    ctxC.fillRect(0, y, w, 1);
  }

  // Engraved inner double bevel border
  ctxC.strokeStyle = '#6A4B14';
  ctxC.lineWidth = 4;
  ctxC.strokeRect(14, 14, w - 28, h - 28);
  ctxC.strokeStyle = 'rgba(255,235,175,0.55)';
  ctxC.lineWidth = 2;
  ctxC.strokeRect(19, 19, w - 38, h - 38);

  ctxB.strokeStyle = '#303030';
  ctxB.lineWidth = 5;
  ctxB.strokeRect(14, 14, w - 28, h - 28);

  // Crisp engraved "AGWA" serif lettering
  ctxC.textAlign = 'center';
  ctxC.textBaseline = 'middle';
  ctxC.font = '900 108px Georgia, "Times New Roman", serif';
  // Slight highlight below for engraved depth
  ctxC.fillStyle = 'rgba(255, 240, 190, 0.45)';
  ctxC.fillText('AGWA', w / 2, h / 2 + 5);
  // Deep dark charcoal/bronze etched fill
  ctxC.fillStyle = '#181410';
  ctxC.fillText('AGWA', w / 2, h / 2 + 2);

  ctxB.textAlign = 'center';
  ctxB.textBaseline = 'middle';
  ctxB.font = '900 108px Georgia, "Times New Roman", serif';
  ctxB.fillStyle = '#1d1d1d';
  ctxB.fillText('AGWA', w / 2, h / 2 + 2);

  const map = toTex(cCol, { srgb: true });
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bumpMap = toTex(cBmp, { srgb: false });
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

/**
 * Stitched leather cricket ball (#7A1C18) with fine pebble dimples
 */
export function createLeatherBallTextures() {
  const size = 256;
  const [cCol, ctxC] = makeCanvas(size, size);
  const [cBmp, ctxB] = makeCanvas(size, size);
  const imgC = ctxC.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = hash2(x * 0.7, y * 0.7);
      const grain = (n - 0.5) * 22;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, 122 + grain));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, 28 + grain * 0.35));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, 24 + grain * 0.3));
      imgC.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, Math.round(128 + grain * 2.4)));
      imgB.data[idx] = bv;
      imgB.data[idx + 1] = bv;
      imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  return {
    map: toTex(cCol, { srgb: true }),
    bumpMap: toTex(cBmp, { srgb: false }),
  };
}

/**
 * English willow bat grain (#DFC39D) + rubber cane grip texture
 */
export function createWillowBatTextures() {
  const size = 256;
  const [cCol, ctxC] = makeCanvas(size, size);
  const [cBmp, ctxB] = makeCanvas(size, size);

  ctxC.fillStyle = '#DFC39D';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#909090';
  ctxB.fillRect(0, 0, size, size);

  // Vertical willow wood grain lines
  for (let x = 0; x < size; x += 4) {
    const shade = hash2(x, 12);
    ctxC.strokeStyle =
      shade > 0.5 ? 'rgba(156, 114, 68, 0.32)' : 'rgba(246, 232, 206, 0.36)';
    ctxC.lineWidth = 1 + shade * 1.4;
    ctxC.beginPath();
    ctxC.moveTo(x, 0);
    ctxC.quadraticCurveTo(x + (shade - 0.5) * 5, size * 0.5, x, size);
    ctxC.stroke();

    const bv = Math.round(115 + shade * 60);
    ctxB.strokeStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.lineWidth = 1.5;
    ctxB.beginPath();
    ctxB.moveTo(x, 0);
    ctxB.lineTo(x, size);
    ctxB.stroke();
  }

  // Subtle heritage grip texture (dark turf green + brass stripes)
  const [cGrip, ctxG] = makeCanvas(128, 256);
  ctxG.fillStyle = '#143624';
  ctxG.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 12) {
    ctxG.fillStyle = y % 36 === 0 ? '#C89D3C' : '#0E281A';
    ctxG.fillRect(0, y, 128, 4);
  }

  return {
    map: toTex(cCol, { srgb: true }),
    bumpMap: toTex(cBmp, { srgb: false }),
    gripMap: toTex(cGrip, { srgb: true }),
  };
}

/**
 * Mowed stadium turf disc texture (#143624 / #19422C) with crisp white popping crease
 */
export function createTurfTextures() {
  const size = 256;
  const [cCol, ctxC] = makeCanvas(size, size);

  for (let i = 0; i < 8; i++) {
    ctxC.fillStyle = i % 2 === 0 ? '#143624' : '#1A452E';
    ctxC.fillRect(0, (i * size) / 8, size, size / 8);
  }

  // Subtle grass blade grain
  for (let i = 0; i < 900; i++) {
    const x = hash2(i, 3) * size;
    const y = hash2(i, 19) * size;
    ctxC.fillStyle = i % 2 === 0 ? 'rgba(250, 247, 242, 0.05)' : 'rgba(8, 22, 14, 0.16)';
    ctxC.fillRect(x, y, 2, 2);
  }

  // Crisp ivory popping crease across the center
  ctxC.fillStyle = 'rgba(250, 247, 242, 0.85)';
  ctxC.fillRect(16, size * 0.5 - 3, size - 32, 6);

  return {
    map: toTex(cCol, { srgb: true }),
  };
}

/**
 * Lightweight studio environment map generated once via PMREMGenerator.
 * Strictly warm ivory, brushed gold, and stadium turf tones — zero neon/cyan/purple.
 */
export function createHeritageEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x143624);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  // Warm ivory overhead softbox
  const topPanel = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: 0xfff5e0 })
  );
  topPanel.position.set(0, 6, 1);
  topPanel.scale.set(8, 0.2, 6);
  envScene.add(topPanel);

  // Key warm-gold side reflector
  const keyPanel = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: 0xf6dfaa })
  );
  keyPanel.position.set(6, 2.5, 4);
  keyPanel.scale.set(0.3, 6, 5);
  envScene.add(keyPanel);

  // Soft brass rim reflector
  const rimPanel = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: 0xd9b056 })
  );
  rimPanel.position.set(-6, 3, -3);
  rimPanel.scale.set(0.3, 5, 5);
  envScene.add(rimPanel);

  // Warm turf ground bounce
  const floor = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: 0x1b452e })
  );
  floor.position.set(0, -5, 0);
  floor.scale.set(14, 0.2, 14);
  envScene.add(floor);

  const rt = pmrem.fromScene(envScene, 0.04);
  boxGeo.dispose();
  envScene.traverse((obj) => {
    if (obj.material) obj.material.dispose();
  });
  pmrem.dispose();

  return rt.texture;
}
