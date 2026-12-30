import * as THREE from 'three';

function createSafetyMatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm spruce-meadow woven mat base
  ctx.fillStyle = '#3b7e63';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven burlap / straw crosshatch
  for (let i = 0; i < 512; i += 16) {
    ctx.fillStyle = i % 32 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(18,46,35,0.08)';
    ctx.fillRect(i, 0, 4, 512);
    ctx.fillRect(0, i, 512, 4);
  }

  // Thick cream/gold safety border frame
  ctx.strokeStyle = '#dfeadf';
  ctx.lineWidth = 18;
  ctx.strokeRect(20, 20, 472, 472);

  ctx.strokeStyle = '#255542';
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, 440, 440);

  // Subtle repeating corner chevrons suggesting "land here safely"
  ctx.strokeStyle = 'rgba(235, 245, 232, 0.42)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const corners: Array<[number, number, number, number]> = [
    [90, 90, 1, 1],
    [422, 90, -1, 1],
    [90, 422, 1, -1],
    [422, 422, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 36);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 36, cy);
    ctx.stroke();
  }

  // Soft target cross in center
  ctx.strokeStyle = 'rgba(235, 245, 232, 0.25)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 12]);
  ctx.strokeRect(140, 140, 232, 232);
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildSafetyMatVisual(
  width: number,
  depth: number,
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const tex = createSafetyMatTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const padGeo = new THREE.BoxGeometry(width, 0.06, depth);
  const pad = new THREE.Mesh(padGeo, mat);
  pad.position.y = 0.03;
  pad.receiveShadow = true;
  group.add(pad);

  // Subtle stitched canvas edging trim
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x224e3d,
    roughness: 0.88,
  });
  const edgeFrontGeo = new THREE.BoxGeometry(width + 0.08, 0.075, 0.09);
  const edgeSideGeo = new THREE.BoxGeometry(0.09, 0.075, depth + 0.08);
  const ef1 = new THREE.Mesh(edgeFrontGeo, trimMat);
  ef1.position.set(0, 0.037, depth / 2);
  const ef2 = new THREE.Mesh(edgeFrontGeo, trimMat);
  ef2.position.set(0, 0.037, -depth / 2);
  const es1 = new THREE.Mesh(edgeSideGeo, trimMat);
  es1.position.set(width / 2, 0.037, 0);
  const es2 = new THREE.Mesh(edgeSideGeo, trimMat);
  es2.position.set(-width / 2, 0.037, 0);
  group.add(ef1, ef2, es1, es2);

  return {
    group,
    dispose() {
      tex.dispose();
      mat.dispose();
      padGeo.dispose();
      trimMat.dispose();
      edgeFrontGeo.dispose();
      edgeSideGeo.dispose();
    },
  };
}

export interface GoatVisual {
  root: THREE.Group;
  headGroup: THREE.Group;
  bellMesh: THREE.Mesh;
  dispose: () => void;
}

/**
 * Grounded composite 3D Farm Goat character (14 parts across 3 silhouette scales).
 * Total bounding box fits Rapier half-extents approx (0.34, 0.46, 0.48),
 * centered vertically so hooves sit cleanly at y = -0.46.
 */
export function buildGoatVisual(): GoatVisual {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const woolMat = new THREE.MeshStandardMaterial({
    color: 0xebe4d6,
    roughness: 0.92,
    metalness: 0.0,
  });
  const darkCoatMat = new THREE.MeshStandardMaterial({
    color: 0x6f5a46,
    roughness: 0.88,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x2a2623,
    roughness: 0.65,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0x8f7a62,
    roughness: 0.55,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x1f5c4e,
    roughness: 0.72,
  });
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xd9a841,
    roughness: 0.28,
    metalness: 0.88,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x1b1a18,
    roughness: 0.25,
  });
  mats.push(woolMat, darkCoatMat, hoofMat, hornMat, collarMat, bellMat, eyeMat);

  // Primary body torso
  const bodyGeo = new THREE.BoxGeometry(0.48, 0.42, 0.78);
  geos.push(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, woolMat);
  body.position.set(0, 0.04, -0.04);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Soft shoulder wool patch
  const ruffGeo = new THREE.BoxGeometry(0.52, 0.36, 0.34);
  geos.push(ruffGeo);
  const ruff = new THREE.Mesh(ruffGeo, woolMat);
  ruff.position.set(0, 0.07, 0.2);
  ruff.castShadow = true;
  root.add(ruff);

  // 4 sturdy legs + dark hooves touching y = -0.46
  const legGeo = new THREE.BoxGeometry(0.12, 0.32, 0.12);
  const hoofGeo = new THREE.BoxGeometry(0.13, 0.09, 0.14);
  geos.push(legGeo, hoofGeo);

  const legOffsets: Array<[number, number]> = [
    [-0.16, 0.22],
    [0.16, 0.22],
    [-0.16, -0.28],
    [0.16, -0.28],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, darkCoatMat);
    leg.position.set(lx, -0.26, lz);
    leg.castShadow = true;
    root.add(leg);

    const hoof = new THREE.Mesh(hoofGeo, hoofMat);
    hoof.position.set(lx, -0.415, lz + 0.01);
    hoof.castShadow = true;
    root.add(hoof);
  }

  // Collar & brass bell (readable color pop against natural materials)
  const collarGeo = new THREE.BoxGeometry(0.32, 0.09, 0.26);
  geos.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.set(0, 0.19, 0.33);
  collar.rotation.x = -0.4;
  root.add(collar);

  const bellGeo = new THREE.CylinderGeometry(0.04, 0.06, 0.08, 10);
  geos.push(bellGeo);
  const bellMesh = new THREE.Mesh(bellGeo, bellMat);
  bellMesh.position.set(0, 0.09, 0.44);
  bellMesh.castShadow = true;
  root.add(bellMesh);

  // Head group (articulated for nervous ear/head motion when stranded)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.32, 0.38);

  const neckGeo = new THREE.BoxGeometry(0.24, 0.24, 0.22);
  const skullGeo = new THREE.BoxGeometry(0.26, 0.24, 0.28);
  const snoutGeo = new THREE.BoxGeometry(0.18, 0.15, 0.2);
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const earGeo = new THREE.BoxGeometry(0.16, 0.07, 0.09);
  const hornGeo = new THREE.ConeGeometry(0.038, 0.22, 8);
  const beardGeo = new THREE.ConeGeometry(0.042, 0.12, 6);
  geos.push(neckGeo, skullGeo, snoutGeo, eyeGeo, earGeo, hornGeo, beardGeo);

  const neck = new THREE.Mesh(neckGeo, woolMat);
  neck.position.set(0, -0.07, -0.04);
  neck.rotation.x = -0.4;
  neck.castShadow = true;
  headGroup.add(neck);

  const skull = new THREE.Mesh(skullGeo, woolMat);
  skull.position.set(0, 0.07, 0.05);
  skull.castShadow = true;
  headGroup.add(skull);

  const snout = new THREE.Mesh(snoutGeo, darkCoatMat);
  snout.position.set(0, 0.01, 0.24);
  snout.castShadow = true;
  headGroup.add(snout);

  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.125, 0.09, 0.12);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.125, 0.09, 0.12);
  headGroup.add(eyeL, eyeR);

  const earL = new THREE.Mesh(earGeo, darkCoatMat);
  earL.position.set(-0.2, 0.08, -0.01);
  earL.rotation.z = 0.45;
  const earR = new THREE.Mesh(earGeo, darkCoatMat);
  earR.position.set(0.2, 0.08, -0.01);
  earR.rotation.z = -0.45;
  headGroup.add(earL, earR);

  const hornL = new THREE.Mesh(hornGeo, hornMat);
  hornL.position.set(-0.08, 0.24, -0.04);
  hornL.rotation.x = -0.58;
  hornL.rotation.z = 0.2;
  const hornR = new THREE.Mesh(hornGeo, hornMat);
  hornR.position.set(0.08, 0.24, -0.04);
  hornR.rotation.x = -0.58;
  hornR.rotation.z = -0.2;
  headGroup.add(hornL, hornR);

  const beard = new THREE.Mesh(beardGeo, woolMat);
  beard.position.set(0, -0.08, 0.23);
  beard.rotation.x = Math.PI;
  headGroup.add(beard);

  root.add(headGroup);

  // Short stubby tail
  const tailGeo = new THREE.BoxGeometry(0.11, 0.14, 0.11);
  geos.push(tailGeo);
  const tail = new THREE.Mesh(tailGeo, darkCoatMat);
  tail.position.set(0, 0.2, -0.46);
  tail.rotation.x = -0.5;
  root.add(tail);

  return {
    root,
    headGroup,
    bellMesh,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface TreasureVisual {
  root: THREE.Group;
  dispose: () => void;
}

export function buildTreasureChestVisual(): TreasureVisual {
  const root = new THREE.Group();
  root.userData.isTreasure = true;

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e22,
    roughness: 0.72,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b43d,
    roughness: 0.24,
    metalness: 0.92,
    emissive: 0x4b3305,
    emissiveIntensity: 0.35,
  });

  const baseGeo = new THREE.BoxGeometry(0.56, 0.32, 0.42);
  const lidGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.56, 12, 1, false, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  const strapGeo = new THREE.BoxGeometry(0.06, 0.48, 0.45);
  const claspGeo = new THREE.BoxGeometry(0.12, 0.14, 0.08);

  const base = new THREE.Mesh(baseGeo, oakMat);
  base.position.y = -0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  base.userData.isTreasure = true;
  root.add(base);

  const lid = new THREE.Mesh(lidGeo, oakMat);
  lid.position.y = 0.12;
  lid.castShadow = true;
  lid.userData.isTreasure = true;
  root.add(lid);

  const s1 = new THREE.Mesh(strapGeo, brassMat);
  s1.position.set(-0.18, 0.04, 0);
  s1.userData.isTreasure = true;
  const s2 = new THREE.Mesh(strapGeo, brassMat);
  s2.position.set(0.18, 0.04, 0);
  s2.userData.isTreasure = true;
  const clasp = new THREE.Mesh(claspGeo, brassMat);
  clasp.position.set(0, 0.05, 0.22);
  clasp.userData.isTreasure = true;
  root.add(s1, s2, clasp);

  return {
    root,
    dispose() {
      baseGeo.dispose();
      lidGeo.dispose();
      strapGeo.dispose();
      claspGeo.dispose();
      oakMat.dispose();
      brassMat.dispose();
    },
  };
}

/**
 * Chunky composite 3D Bull mesh animated across the pile when the Bull tool charges!
 */
export function buildBullVisual(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({
    color: 0x3b261d,
    roughness: 0.8,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xe3d6be,
    roughness: 0.45,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xd9a841,
    roughness: 0.3,
    metalness: 0.9,
  });

  const bodyGeo = new THREE.BoxGeometry(1.35, 0.86, 0.78);
  const humpGeo = new THREE.BoxGeometry(0.66, 0.4, 0.82);
  const headGeo = new THREE.BoxGeometry(0.52, 0.48, 0.56);
  const hornGeo = new THREE.ConeGeometry(0.08, 0.44, 8);
  const legGeo = new THREE.BoxGeometry(0.22, 0.54, 0.22);
  const ringGeo = new THREE.TorusGeometry(0.09, 0.025, 6, 12);

  const body = new THREE.Mesh(bodyGeo, hideMat);
  body.position.set(0, 0.82, 0);
  body.castShadow = true;
  group.add(body);

  const hump = new THREE.Mesh(humpGeo, hideMat);
  hump.position.set(0.32, 1.15, 0);
  hump.castShadow = true;
  group.add(hump);

  const head = new THREE.Mesh(headGeo, hideMat);
  head.position.set(0.86, 0.86, 0);
  head.rotation.z = -0.35;
  head.castShadow = true;
  group.add(head);

  const hL = new THREE.Mesh(hornGeo, hornMat);
  hL.position.set(0.95, 1.15, -0.32);
  hL.rotation.x = -0.8;
  hL.rotation.z = -0.4;
  const hR = new THREE.Mesh(hornGeo, hornMat);
  hR.position.set(0.95, 1.15, 0.32);
  hR.rotation.x = 0.8;
  hR.rotation.z = -0.4;
  group.add(hL, hR);

  const noseRing = new THREE.Mesh(ringGeo, ringMat);
  noseRing.position.set(1.16, 0.72, 0);
  noseRing.rotation.y = Math.PI / 2;
  group.add(noseRing);

  const legPos: Array<[number, number]> = [
    [-0.46, -0.26],
    [-0.46, 0.26],
    [0.44, -0.26],
    [0.44, 0.26],
  ];
  for (const [lx, lz] of legPos) {
    const leg = new THREE.Mesh(legGeo, hideMat);
    leg.position.set(lx, 0.27, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  return {
    group,
    dispose() {
      bodyGeo.dispose();
      humpGeo.dispose();
      headGeo.dispose();
      hornGeo.dispose();
      legGeo.dispose();
      ringGeo.dispose();
      hideMat.dispose();
      hornMat.dispose();
      ringMat.dispose();
    },
  };
}

/**
 * Simple composite Pitchfork visual flashed briefly when flinging a single piece.
 */
export function buildPitchforkVisual(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xa47c52, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b0,
    roughness: 0.28,
    metalness: 0.88,
  });

  const shaftGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.65, 8);
  const headBarGeo = new THREE.BoxGeometry(0.52, 0.06, 0.06);
  const tineGeo = new THREE.CylinderGeometry(0.015, 0.032, 0.56, 6);

  const shaft = new THREE.Mesh(shaftGeo, handleMat);
  shaft.position.y = -0.3;
  group.add(shaft);

  const bar = new THREE.Mesh(headBarGeo, steelMat);
  bar.position.y = 0.54;
  group.add(bar);

  for (const tx of [-0.22, -0.07, 0.07, 0.22]) {
    const tine = new THREE.Mesh(tineGeo, steelMat);
    tine.position.set(tx, 0.82, 0);
    group.add(tine);
  }

  return {
    group,
    dispose() {
      shaftGeo.dispose();
      headBarGeo.dispose();
      tineGeo.dispose();
      handleMat.dispose();
      steelMat.dispose();
    },
  };
}

/**
 * Grounded farmyard perimeter props: weathered timber fence rails and golden hay bales.
 */
export function buildFarmPerimeterProps(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a624a, roughness: 0.9 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd0a856, roughness: 0.96 });
  const twineMat = new THREE.MeshStandardMaterial({ color: 0x6e5438, roughness: 0.85 });

  const postGeo = new THREE.BoxGeometry(0.24, 1.6, 0.24);
  const railGeo = new THREE.BoxGeometry(3.4, 0.14, 0.1);
  const baleGeo = new THREE.BoxGeometry(1.5, 0.82, 0.95);
  const strapGeo = new THREE.BoxGeometry(0.05, 0.85, 0.98);

  // Back rustic pasture fence
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.2;
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(x, 0.08, -7.2);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    if (i < 3) {
      const topRail = new THREE.Mesh(railGeo, woodMat);
      topRail.position.set(x + 1.6, 0.56, -7.2);
      const lowRail = new THREE.Mesh(railGeo, woodMat);
      lowRail.position.set(x + 1.6, 0.08, -7.2);
      group.add(topRail, lowRail);
    }
  }

  // Side decorative hay bale stacks resting on the ground at y = -0.72
  const baleSpots: Array<[number, number, number, number]> = [
    [-6.6, -0.31, -2.5, 0.15],
    [-6.4, -0.31, -1.45, -0.08],
    [-6.55, 0.51, -2.0, 0.06],
    [6.7, -0.31, -2.2, -0.22],
    [6.4, -0.31, 1.6, 0.3],
  ];
  for (const [bx, by, bz, yaw] of baleSpots) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, by, bz);
    bGroup.rotation.y = yaw;
    const bale = new THREE.Mesh(baleGeo, hayMat);
    bale.castShadow = true;
    bale.receiveShadow = true;
    bGroup.add(bale);
    const t1 = new THREE.Mesh(strapGeo, twineMat);
    t1.position.x = -0.45;
    const t2 = new THREE.Mesh(strapGeo, twineMat);
    t2.position.x = 0.45;
    bGroup.add(t1, t2);
    group.add(bGroup);
  }

  return {
    group,
    dispose() {
      woodMat.dispose();
      hayMat.dispose();
      twineMat.dispose();
      postGeo.dispose();
      railGeo.dispose();
      baleGeo.dispose();
      strapGeo.dispose();
    },
  };
}
