import * as THREE from 'three';
import type { DropItemKind, PieceKind, PowerUpKind } from './types';

function createStripeTexture(
  baseHex: string,
  stripeHex: string,
  horizontal = false,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = stripeHex;
  for (let i = 0; i < 128; i += 24) {
    if (horizontal) ctx.fillRect(0, i, 128, 9);
    else ctx.fillRect(i, 0, 9, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLogEndTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#cf9f68';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(110, 68, 32, 0.55)';
  for (let r = 58; r > 6; r -= 10) {
    ctx.lineWidth = r > 50 ? 10 : 3;
    ctx.beginPath();
    ctx.arc(64, 64, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCrateTexture(cracked: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = cracked ? '#9e7047' : '#b8834d';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal planks
  ctx.strokeStyle = '#6c4524';
  ctx.lineWidth = 6;
  for (let y = 64; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Diagonal cross brace + outer frame
  ctx.strokeStyle = cracked ? '#633c1c' : '#7b4e27';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.lineTo(236, 236);
  ctx.stroke();

  if (cracked) {
    ctx.strokeStyle = '#2d1c10';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(90, 22);
    ctx.lineTo(132, 96);
    ctx.lineTo(106, 150);
    ctx.lineTo(176, 220);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PieceVisualLibrary {
  crateMatSolid: THREE.MeshStandardMaterial;
  crateMatCracked: THREE.MeshStandardMaterial;
  buildPiece: (kind: PieceKind, powerUp: PowerUpKind | null) => THREE.Group;
  buildDropItem: (kind: DropItemKind) => THREE.Group;
  buildCrateMesh: (hp: number) => THREE.Mesh;
  buildBullActor: () => THREE.Group;
  dispose: () => void;
}

/**
 * High-contrast, unmistakable 3D beveled farm pieces designed for fast
 * Royal Match-style readability by BOTH silhouette AND surface finish!
 * - Log: warm cedar horizontal cylinder with concentric cut rings
 * - Brick: rich terracotta-red chamfered masonry block
 * - Stone: faceted slate-blue-gray quarry gem/boulder
 * - Hay: golden rounded straw bale tied with brown twine
 * - Melon: deep emerald striped farm watermelon sphere with stem
 */
export function createPieceVisualLibrary(): PieceVisualLibrary {
  const textures: THREE.Texture[] = [];
  const mats: THREE.Material[] = [];
  const geos: THREE.BufferGeometry[] = [];

  const logEndTex = createLogEndTexture();
  const melonTex = createStripeTexture('#24754a', '#164d31', false);
  const hayTex = createStripeTexture('#e5b443', '#c8932b', true);
  const crateSolidTex = createCrateTexture(false);
  const crateCrackedTex = createCrateTexture(true);
  textures.push(logEndTex, melonTex, hayTex, crateSolidTex, crateCrackedTex);

  const logBarkMat = new THREE.MeshStandardMaterial({
    color: 0x8b572f,
    roughness: 0.85,
  });
  const logEndMat = new THREE.MeshStandardMaterial({
    map: logEndTex,
    roughness: 0.78,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xc84b36,
    roughness: 0.72,
  });
  const brickCapMat = new THREE.MeshStandardMaterial({
    color: 0xe36b54,
    roughness: 0.68,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x627c92,
    roughness: 0.56,
    metalness: 0.08,
    flatShading: true,
  });
  const hayMat = new THREE.MeshStandardMaterial({
    map: hayTex,
    roughness: 0.92,
  });
  const twineMat = new THREE.MeshStandardMaterial({
    color: 0x6f4a24,
    roughness: 0.8,
  });
  const melonMat = new THREE.MeshStandardMaterial({
    map: melonTex,
    roughness: 0.42,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x4f3822,
    roughness: 0.82,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ec,
    roughness: 0.22,
    metalness: 0.92,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c43f,
    roughness: 0.24,
    metalness: 0.88,
    emissive: 0x6e4704,
    emissiveIntensity: 0.42,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f35,
    roughness: 0.38,
    metalness: 0.82,
  });
  const fuseMat = new THREE.MeshStandardMaterial({
    color: 0xff6e2b,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  const crateMatSolid = new THREE.MeshStandardMaterial({
    map: crateSolidTex,
    roughness: 0.86,
  });
  const crateMatCracked = new THREE.MeshStandardMaterial({
    map: crateCrackedTex,
    roughness: 0.9,
  });
  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf3ede2, roughness: 0.9 });
  const goatDarkMat = new THREE.MeshStandardMaterial({ color: 0x664f3c, roughness: 0.86 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x1f5c4e, roughness: 0.72 });
  const bullHideMat = new THREE.MeshStandardMaterial({ color: 0x3b2319, roughness: 0.76 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.75 });

  mats.push(
    logBarkMat,
    logEndMat,
    brickMat,
    brickCapMat,
    stoneMat,
    hayMat,
    twineMat,
    melonMat,
    stemMat,
    steelMat,
    goldMat,
    ironMat,
    fuseMat,
    crateMatSolid,
    crateMatCracked,
    woolMat,
    goatDarkMat,
    collarMat,
    bullHideMat,
    oakMat,
  );

  // Shared geometries
  const logGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.74, 16);
  const brickBaseGeo = new THREE.BoxGeometry(0.76, 0.56, 0.48);
  const brickTopGeo = new THREE.BoxGeometry(0.62, 0.14, 0.38);
  const stoneGeo = new THREE.DodecahedronGeometry(0.4, 0);
  const hayGeo = new THREE.BoxGeometry(0.74, 0.62, 0.5);
  const twineGeo = new THREE.BoxGeometry(0.06, 0.66, 0.54);
  const melonGeo = new THREE.SphereGeometry(0.38, 16, 14);
  const stemGeo = new THREE.CylinderGeometry(0.03, 0.045, 0.16, 6);
  const crateGeo = new THREE.BoxGeometry(0.92, 0.92, 0.74);

  const arrowConeGeo = new THREE.ConeGeometry(0.14, 0.28, 8);
  const arrowShaftGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.68, 8);
  const bombGeo = new THREE.SphereGeometry(0.28, 14, 12);
  const bombRingGeo = new THREE.TorusGeometry(0.27, 0.055, 8, 16);
  const fuseSparkGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const bullBadgeGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.16, 20);
  const bullHornGeo = new THREE.ConeGeometry(0.08, 0.3, 8);

  geos.push(
    logGeo,
    brickBaseGeo,
    brickTopGeo,
    stoneGeo,
    hayGeo,
    twineGeo,
    melonGeo,
    stemGeo,
    crateGeo,
    arrowConeGeo,
    arrowShaftGeo,
    bombGeo,
    bombRingGeo,
    fuseSparkGeo,
    bullBadgeGeo,
    bullHornGeo,
  );

  function addPowerUpOverlay(group: THREE.Group, powerUp: PowerUpKind) {
    if (powerUp === 'row' || powerUp === 'col') {
      const arrow = new THREE.Group();
      const shaft = new THREE.Mesh(arrowShaftGeo, steelMat);
      arrow.add(shaft);
      const tipA = new THREE.Mesh(arrowConeGeo, goldMat);
      tipA.position.y = 0.42;
      arrow.add(tipA);
      const tipB = new THREE.Mesh(arrowConeGeo, goldMat);
      tipB.position.y = -0.42;
      tipB.rotation.z = Math.PI;
      arrow.add(tipB);

      if (powerUp === 'row') {
        arrow.rotation.z = Math.PI / 2;
      }
      arrow.position.z = 0.34;
      arrow.userData.isPowerBadge = true;
      group.add(arrow);
    } else if (powerUp === 'bomb') {
      const bomb = new THREE.Group();
      const core = new THREE.Mesh(bombGeo, ironMat);
      bomb.add(core);
      const ring = new THREE.Mesh(bombRingGeo, goldMat);
      bomb.add(ring);
      const spark = new THREE.Mesh(fuseSparkGeo, fuseMat);
      spark.position.set(0.06, 0.31, 0.08);
      bomb.add(spark);
      bomb.position.z = 0.24;
      bomb.userData.isPowerBadge = true;
      group.add(bomb);
    } else if (powerUp === 'bull') {
      const badge = new THREE.Group();
      const disc = new THREE.Mesh(bullBadgeGeo, bullHideMat);
      disc.rotation.x = Math.PI / 2;
      badge.add(disc);
      const rim = new THREE.Mesh(bombRingGeo, goldMat);
      rim.scale.setScalar(1.32);
      rim.position.z = 0.04;
      badge.add(rim);
      const hL = new THREE.Mesh(bullHornGeo, steelMat);
      hL.position.set(-0.2, 0.16, 0.12);
      hL.rotation.z = 0.65;
      const hR = new THREE.Mesh(bullHornGeo, steelMat);
      hR.position.set(0.2, 0.16, 0.12);
      hR.rotation.z = -0.65;
      badge.add(hL, hR);
      badge.position.z = 0.22;
      badge.userData.isPowerBadge = true;
      group.add(badge);
    }
  }

  function buildPiece(kind: PieceKind, powerUp: PowerUpKind | null): THREE.Group {
    const group = new THREE.Group();

    if (powerUp === 'bull') {
      // Bull Crest stands on its own with dramatic horned silhouette!
      addPowerUpOverlay(group, 'bull');
      return group;
    }

    if (kind === 'log') {
      const mesh = new THREE.Mesh(logGeo, [logBarkMat, logEndMat, logEndMat]);
      mesh.rotation.x = Math.PI / 2 - 0.35;
      mesh.rotation.z = Math.PI / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    } else if (kind === 'brick') {
      const base = new THREE.Mesh(brickBaseGeo, brickMat);
      base.castShadow = true;
      base.receiveShadow = true;
      const cap = new THREE.Mesh(brickTopGeo, brickCapMat);
      cap.position.y = 0.31;
      group.add(base, cap);
    } else if (kind === 'stone') {
      const rock = new THREE.Mesh(stoneGeo, stoneMat);
      rock.scale.set(1.02, 0.94, 0.78);
      rock.rotation.set(0.3, 0.5, 0.15);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    } else if (kind === 'hay') {
      const bale = new THREE.Mesh(hayGeo, hayMat);
      bale.castShadow = true;
      bale.receiveShadow = true;
      const t1 = new THREE.Mesh(twineGeo, twineMat);
      t1.position.x = -0.2;
      const t2 = new THREE.Mesh(twineGeo, twineMat);
      t2.position.x = 0.2;
      group.add(bale, t1, t2);
    } else {
      const melon = new THREE.Mesh(melonGeo, melonMat);
      melon.scale.set(1.05, 0.96, 0.92);
      melon.castShadow = true;
      melon.receiveShadow = true;
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.set(0.02, 0.36, 0);
      stem.rotation.z = -0.2;
      group.add(melon, stem);
    }

    if (powerUp) {
      addPowerUpOverlay(group, powerUp);
    }
    return group;
  }

  function buildDropItem(kind: DropItemKind): THREE.Group {
    const group = new THREE.Group();
    if (kind === 'goat') {
      // Chunky front-facing farm goat framed clearly inside its slot
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.46), woolMat);
      body.position.set(0, -0.06, -0.02);
      body.castShadow = true;
      group.add(body);

      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.36), collarMat);
      collar.position.set(0, 0.12, 0.12);
      group.add(collar);

      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.1, 10), goldMat);
      bell.position.set(0, 0.02, 0.28);
      group.add(bell);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.32), woolMat);
      head.position.set(0, 0.24, 0.12);
      head.castShadow = true;
      group.add(head);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), goatDarkMat);
      snout.position.set(0, 0.18, 0.28);
      group.add(snout);

      const eyeGeo = new THREE.SphereGeometry(0.036, 8, 8);
      const eyeL = new THREE.Mesh(eyeGeo, ironMat);
      eyeL.position.set(-0.1, 0.28, 0.285);
      const eyeR = new THREE.Mesh(eyeGeo, ironMat);
      eyeR.position.set(0.1, 0.28, 0.285);
      group.add(eyeL, eyeR);

      const earGeo = new THREE.BoxGeometry(0.18, 0.08, 0.08);
      const earL = new THREE.Mesh(earGeo, goatDarkMat);
      earL.position.set(-0.24, 0.28, 0.08);
      earL.rotation.z = 0.4;
      const earR = new THREE.Mesh(earGeo, goatDarkMat);
      earR.position.set(0.24, 0.28, 0.08);
      earR.rotation.z = -0.4;
      group.add(earL, earR);

      const hornGeo = new THREE.ConeGeometry(0.048, 0.22, 8);
      const hL = new THREE.Mesh(hornGeo, goatDarkMat);
      hL.position.set(-0.11, 0.46, 0.06);
      hL.rotation.z = 0.25;
      const hR = new THREE.Mesh(hornGeo, goatDarkMat);
      hR.position.set(0.11, 0.46, 0.06);
      hR.rotation.z = -0.25;
      group.add(hL, hR);

      const legGeo = new THREE.BoxGeometry(0.13, 0.22, 0.13);
      for (const lx of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(legGeo, goatDarkMat);
        leg.position.set(lx, -0.34, 0.06);
        group.add(leg);
      }
      return group;
    }

    // Gleaming brass-bound treasure chest drop item
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.48), oakMat);
    base.position.y = -0.1;
    base.castShadow = true;
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.68, 12, 1, false, 0, Math.PI),
      oakMat,
    );
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.08;
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.52), goldMat);
    strapL.position.set(-0.2, 0.02, 0);
    const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.52), goldMat);
    strapR.position.set(0.2, 0.02, 0);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.1), goldMat);
    clasp.position.set(0, 0.03, 0.25);
    group.add(base, lid, strapL, strapR, clasp);
    return group;
  }

  function buildCrateMesh(hp: number): THREE.Mesh {
    const mesh = new THREE.Mesh(crateGeo, hp >= 2 ? crateMatSolid : crateMatCracked);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function buildBullActor(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.66), bullHideMat);
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.5), bullHideMat);
    head.position.set(0.68, 0.08, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 6, 12), goldMat);
    ring.position.set(0.94, -0.04, 0);
    ring.rotation.y = Math.PI / 2;
    const hL = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 8), steelMat);
    hL.position.set(0.75, 0.38, -0.24);
    hL.rotation.x = -0.6;
    const hR = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 8), steelMat);
    hR.position.set(0.75, 0.38, 0.24);
    hR.rotation.x = 0.6;
    g.add(body, head, ring, hL, hR);
    return g;
  }

  return {
    crateMatSolid,
    crateMatCracked,
    buildPiece,
    buildDropItem,
    buildCrateMesh,
    buildBullActor,
    dispose() {
      textures.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
      geos.forEach((g) => g.dispose());
    },
  };
}
