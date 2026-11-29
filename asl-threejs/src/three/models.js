import * as THREE from 'three';

/**
 * Helper to create a curved pillar swept along a 3D Catmull-Rom path.
 * Uses a rectangular rounded cross-section so each pillar has crisp architectural bevels.
 */
function buildCurvedPillarGeometry(curve, segments, width, depth) {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const profile = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ];

  const frames = curve.computeFrenetFrames(segments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Slight graceful taper near base/crown
    const taper = 1.0 - Math.sin(t * Math.PI) * 0.06;

    for (let j = 0; j < 4; j++) {
      const lx = profile[j][0] * taper;
      const ly = profile[j][1] * taper;
      const vx = p.x + B.x * lx + N.x * ly;
      const vy = p.y + B.y * lx + N.y * ly;
      const vz = p.z + B.z * lx + N.z * ly;
      positions.push(vx, vy, vz);
      uvs.push(j / 3, t * 2);
    }
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (let j = 0; j < 4; j++) {
      const jn = (j + 1) % 4;
      indices.push(a + j, b + j, b + jn);
      indices.push(a + j, b + jn, a + jn);
    }
  }

  // Top & bottom caps
  const baseIdx = positions.length / 3;
  const p0 = curve.getPointAt(0);
  const p1 = curve.getPointAt(1);
  for (let k = 0; k < 4; k++) {
    positions.push(positions[k * 3], positions[k * 3 + 1], positions[k * 3 + 2]);
    uvs.push(k / 3, 0);
  }
  indices.push(baseIdx, baseIdx + 2, baseIdx + 1, baseIdx, baseIdx + 3, baseIdx + 2);

  const topStart = segments * 4;
  const topCapIdx = positions.length / 3;
  for (let k = 0; k < 4; k++) {
    const idx = (topStart + k) * 3;
    positions.push(positions[idx], positions[idx + 1], positions[idx + 2]);
    uvs.push(k / 3, 1);
  }
  indices.push(topCapIdx, topCapIdx + 1, topCapIdx + 2, topCapIdx, topCapIdx + 2, topCapIdx + 3);
  void p0;
  void p1;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds a raised stitched seam ring around a sphere (used on both the wooden trophy ball
 * and the crimson leather match ball).
 */
function buildSeamAssembly(radius, tiltRad, seamMat, stitchMat) {
  const seamGroup = new THREE.Group();
  seamGroup.rotation.z = tiltRad;
  seamGroup.rotation.x = 0.22;

  const ridgeGeo = new THREE.TorusGeometry(radius + 0.006, 0.015, 8, 48);
  for (const offset of [-0.042, 0.042]) {
    const ridge = new THREE.Mesh(ridgeGeo, seamMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.y = offset;
    seamGroup.add(ridge);
  }

  // Instanced stitch beads along twin parallel tracks (single draw call)
  const stitchCount = 32;
  const stitchGeo = new THREE.CapsuleGeometry(0.01, 0.022, 3, 6);
  const inst = new THREE.InstancedMesh(stitchGeo, stitchMat, stitchCount * 2);
  const dummy = new THREE.Object3D();
  let idx = 0;

  for (const side of [-1, 1]) {
    const yOff = side * 0.022;
    const r = Math.sqrt(Math.max(0.01, radius * radius - yOff * yOff)) + 0.008;
    for (let i = 0; i < stitchCount; i++) {
      const a = (i / stitchCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * r, yOff, Math.sin(a) * r);
      dummy.rotation.set(0, -a, side * 0.45);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  seamGroup.add(inst);

  return seamGroup;
}

/**
 * Procedural 3D AGWA Championship Trophy matching the reference silhouette:
 * - Tiered circular walnut base + gold accent trim rings
 * - Curved front brushed-brass plaque displaying "AGWA" + 4 corner rivets
 * - Three upward-curving walnut pillars with brushed-gold inner bevel strips
 * - Ornate carved wooden cricket ball with raised stitched seam at the crown
 */
export function buildAGWATrophy(mats) {
  const root = new THREE.Group();
  root.name = 'AGWATrophy';

  // 1. Tiered circular walnut base (LatheGeometry)
  const lathePoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.42, 0.0),
    new THREE.Vector2(1.42, 0.11),
    new THREE.Vector2(1.32, 0.16),
    new THREE.Vector2(1.28, 0.24),
    new THREE.Vector2(1.18, 0.30),
    new THREE.Vector2(1.06, 0.34),
    // Tapered drum housing the AGWA plaque
    new THREE.Vector2(0.98, 0.92),
    // Upper stepped collar
    new THREE.Vector2(0.86, 0.98),
    new THREE.Vector2(0.82, 1.07),
    new THREE.Vector2(0.66, 1.12),
    new THREE.Vector2(0.62, 1.18),
    new THREE.Vector2(0.0, 1.18),
  ];
  const baseGeo = new THREE.LatheGeometry(lathePoints, 40);
  const baseMesh = new THREE.Mesh(baseGeo, mats.walnut);
  root.add(baseMesh);

  // Gold accent trim rings on the base collar
  const trimLower = new THREE.Mesh(
    new THREE.TorusGeometry(1.07, 0.018, 8, 40),
    mats.brass
  );
  trimLower.rotation.x = Math.PI / 2;
  trimLower.position.y = 0.345;
  root.add(trimLower);

  const trimUpper = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.016, 8, 36),
    mats.brass
  );
  trimUpper.rotation.x = Math.PI / 2;
  trimUpper.position.y = 0.985;
  root.add(trimUpper);

  // 2. Curved front brushed-brass plaque ("AGWA") + 4 corner rivets
  const plaqueRadius = 1.032;
  const plaqueHeight = 0.44;
  const plaqueSpan = 1.12; // radians across front face
  const plaqueGeo = new THREE.CylinderGeometry(
    plaqueRadius * 0.985,
    plaqueRadius * 1.025,
    plaqueHeight,
    24,
    1,
    true,
    -plaqueSpan / 2,
    plaqueSpan
  );
  const plaqueMesh = new THREE.Mesh(plaqueGeo, mats.plaque);
  plaqueMesh.position.y = 0.63;
  root.add(plaqueMesh);

  // Backing lip behind plaque for crisp metallic edge thickness
  const backingGeo = new THREE.CylinderGeometry(
    plaqueRadius * 0.975,
    plaqueRadius * 1.012,
    plaqueHeight + 0.02,
    24,
    1,
    true,
    -plaqueSpan / 2 - 0.02,
    plaqueSpan + 0.04
  );
  const backingMesh = new THREE.Mesh(backingGeo, mats.brass);
  backingMesh.position.y = 0.63;
  root.add(backingMesh);

  // 4 corner brass rivets on plaque
  const rivetGeo = new THREE.SphereGeometry(0.022, 8, 8);
  const rivetOffsets = [
    [-plaqueSpan * 0.42, 0.63 + plaqueHeight * 0.36],
    [plaqueSpan * 0.42, 0.63 + plaqueHeight * 0.36],
    [-plaqueSpan * 0.42, 0.63 - plaqueHeight * 0.36],
    [plaqueSpan * 0.42, 0.63 - plaqueHeight * 0.36],
  ];
  for (const [ang, ry] of rivetOffsets) {
    const rAtY = ry > 0.63 ? plaqueRadius * 0.992 : plaqueRadius * 1.018;
    const rivet = new THREE.Mesh(rivetGeo, mats.brassBright);
    rivet.position.set(Math.sin(ang) * rAtY, ry, Math.cos(ang) * rAtY);
    root.add(rivet);
  }

  // 3. Three upward-curving walnut pillars with brushed-gold inner bevels
  // Angles arranged at -105°, 180°, +105° so the front (+Z) view silhouettes all 3 clearly
  const pillarAngles = [(-105 * Math.PI) / 180, Math.PI, (105 * Math.PI) / 180];
  const crownCenterY = 3.55;

  for (const angle of pillarAngles) {
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);

    // Base brass collar socket at foot of each pillar
    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.07, 16),
      mats.brass
    );
    socket.position.set(dirX * 0.42, 1.20, dirZ * 0.42);
    root.add(socket);

    const walnutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirX * 0.42, 1.18, dirZ * 0.42),
      new THREE.Vector3(dirX * 0.66, 2.00, dirZ * 0.66),
      new THREE.Vector3(dirX * 0.85, 2.95, dirZ * 0.85),
      new THREE.Vector3(dirX * 0.82, 3.74, dirZ * 0.82),
    ]);

    const pillarGeo = buildCurvedPillarGeometry(walnutCurve, 18, 0.25, 0.18);
    const pillarMesh = new THREE.Mesh(pillarGeo, mats.walnut);
    root.add(pillarMesh);

    // Companion inner brushed-gold bevel strip hugging the inside edge of each pillar
    const bevelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirX * 0.34, 1.22, dirZ * 0.34),
      new THREE.Vector3(dirX * 0.57, 2.00, dirZ * 0.57),
      new THREE.Vector3(dirX * 0.76, 2.95, dirZ * 0.76),
      new THREE.Vector3(dirX * 0.73, 3.72, dirZ * 0.73),
    ]);
    const bevelGeo = buildCurvedPillarGeometry(bevelCurve, 18, 0.07, 0.15);
    const bevelMesh = new THREE.Mesh(bevelGeo, mats.brass);
    root.add(bevelMesh);
  }

  // 4. Ornate carved wooden cricket ball nestled at the crown
  const crownBallRadius = 0.76;
  const ballGroup = new THREE.Group();
  ballGroup.position.set(0, crownCenterY, 0);

  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(crownBallRadius, 36, 28),
    mats.carvedBallWood
  );
  ballGroup.add(ballMesh);

  const crownSeam = buildSeamAssembly(
    crownBallRadius,
    (38 * Math.PI) / 180,
    mats.walnutDark,
    mats.brassBright
  );
  ballGroup.add(crownSeam);
  root.add(ballGroup);

  // Center pivot around vertical midpoint so rotation & framing stay balanced
  const wrapper = new THREE.Group();
  root.position.y = -2.1;
  wrapper.add(root);

  return { group: wrapper, inner: root, crownBall: ballGroup };
}

/**
 * Stitched Crimson Leather Match Ball
 */
export function buildLeatherCricketBall(mats) {
  const group = new THREE.Group();
  group.name = 'LeatherCricketBall';

  const r = 0.56;
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 24),
    mats.leather
  );
  group.add(sphere);

  const seam = buildSeamAssembly(r, (32 * Math.PI) / 180, mats.ivoryThread, mats.brassBright);
  group.add(seam);

  return group;
}

/**
 * English Willow Cricket Bat (peaked spine, flat face, cane handle + heritage grip)
 */
export function buildWillowCricketBat(mats) {
  const group = new THREE.Group();
  group.name = 'WillowCricketBat';

  // Blade cross-section extruded vertically (flat face on +Z, peaked spine on -Z)
  const bladeWidth = 0.58;
  const hw = bladeWidth / 2;
  const crossSection = new THREE.Shape();
  crossSection.moveTo(-hw, 0.03);
  crossSection.lineTo(hw, 0.03);
  crossSection.lineTo(hw * 0.94, -0.05);
  crossSection.lineTo(0, -0.15); // central spine peak
  crossSection.lineTo(-hw * 0.94, -0.05);
  crossSection.closePath();

  const bladeLen = 2.2;
  const bladeGeo = new THREE.ExtrudeGeometry(crossSection, {
    depth: bladeLen,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
    steps: 6,
  });

  // Taper shoulders near the top and round toe slightly
  const pos = bladeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i); // 0..bladeLen
    const x = pos.getX(i);
    if (z > bladeLen * 0.82) {
      const k = (z - bladeLen * 0.82) / (bladeLen * 0.18);
      pos.setX(i, x * (1 - k * 0.68));
    } else if (z < 0.14) {
      const k = (0.14 - z) / 0.14;
      pos.setX(i, x * (1 - k * 0.16));
    }
  }
  bladeGeo.computeVertexNormals();

  const bladeMesh = new THREE.Mesh(bladeGeo, mats.willow);
  // Orient extrusion along +Y
  bladeMesh.rotation.x = -Math.PI / 2;
  bladeMesh.position.y = -1.25;
  group.add(bladeMesh);

  // Brass splice badge on bat face
  const sticker = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.48, 0.012),
    mats.brass
  );
  sticker.position.set(0, -0.15, 0.055);
  group.add(sticker);

  // Cane handle + turf/brass rubber grip
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.078, 1.05, 16),
    mats.grip
  );
  handle.position.y = 1.44;
  group.add(handle);

  // Brass top cap & collar
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.074, 0.072, 0.06, 16),
    mats.brass
  );
  cap.position.y = 1.98;
  group.add(cap);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.015, 8, 18),
    mats.brass
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.95;
  group.add(collar);

  // Center bat around its vertical midpoint (-1.25..+2.01 -> mid +0.38)
  const centered = new THREE.Group();
  group.position.y = -0.38;
  centered.add(group);
  return centered;
}

/**
 * Minimal Stadium Turf Disc + Three Wooden Stumps & Independently Animatable Bails
 */
export function buildWicketsAndBails(mats) {
  const group = new THREE.Group();
  group.name = 'WicketsAndBails';

  // Turf pitch disc + brass trim ring
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.24, 0.14, 36),
    mats.turf
  );
  disc.position.y = -0.07;
  group.add(disc);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.21, 0.025, 8, 40),
    mats.brass
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.02;
  group.add(rim);

  // Three wooden stumps
  const stumps = [];
  const stumpOffsets = [-0.52, 0, 0.52];
  const stumpHeight = 2.35;
  const stumpGeo = new THREE.CylinderGeometry(0.068, 0.074, stumpHeight, 14);
  const domeGeo = new THREE.SphereGeometry(0.068, 12, 8);
  const ferruleGeo = new THREE.CylinderGeometry(0.082, 0.086, 0.09, 14);

  for (const sx of stumpOffsets) {
    const stumpPivot = new THREE.Group();
    stumpPivot.position.set(sx, 0, 0);

    const pole = new THREE.Mesh(stumpGeo, mats.willow);
    pole.position.y = stumpHeight / 2;
    stumpPivot.add(pole);

    const dome = new THREE.Mesh(domeGeo, mats.brass);
    dome.position.y = stumpHeight;
    stumpPivot.add(dome);

    const ferrule = new THREE.Mesh(ferruleGeo, mats.brass);
    ferrule.position.y = 0.045;
    stumpPivot.add(ferrule);

    group.add(stumpPivot);
    stumps.push(stumpPivot);
  }

  // Two removable bails spanning left->center and center->right stumps
  function createBail(xCenter) {
    const bailGroup = new THREE.Group();
    bailGroup.position.set(xCenter, stumpHeight + 0.065, 0);

    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.50, 12),
      mats.brassBright
    );
    bar.rotation.z = Math.PI / 2;
    bailGroup.add(bar);

    const centerBead = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      mats.walnut
    );
    bailGroup.add(centerBead);

    for (const endX of [-0.18, 0.18]) {
      const spigot = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        mats.brass
      );
      spigot.position.x = endX;
      bailGroup.add(spigot);
    }

    group.add(bailGroup);
    return bailGroup;
  }

  const bailLeft = createBail(-0.26);
  const bailRight = createBail(0.26);

  // Center vertically inside wrapper so scene positioning preserves the -1.15 offset
  const wrapper = new THREE.Group();
  group.position.y = -1.15;
  wrapper.add(group);

  return {
    group: wrapper,
    stumps,
    bailLeft,
    bailRight,
    bailRestY: stumpHeight + 0.065,
  };
}
