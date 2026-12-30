import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createBarkTextures(anisotropy: number) {
  const rand = mulberry32(101);
  const [cCanvas, cCtx] = makeCanvas(256);
  const [rCanvas, rCtx] = makeCanvas(256);

  cCtx.fillStyle = '#755033';
  cCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(0, 0, 256, 256);

  // Longitudinal bark ridges and furrows
  for (let i = 0; i < 64; i++) {
    const x = rand() * 256;
    const w = 2 + rand() * 6;
    const dark = rand() > 0.45;
    cCtx.fillStyle = dark
      ? `rgba(68, 42, 23, ${0.22 + rand() * 0.35})`
      : `rgba(148, 108, 72, ${0.18 + rand() * 0.28})`;
    cCtx.fillRect(x, 0, w, 256);

    rCtx.fillStyle = dark ? 'rgba(235,235,235,0.4)' : 'rgba(170,170,170,0.35)';
    rCtx.fillRect(x, 0, w, 256);
  }

  // Subtle knots & horizontal bark breaks
  for (let i = 0; i < 18; i++) {
    const y = rand() * 256;
    const x = rand() * 256;
    cCtx.fillStyle = 'rgba(54, 34, 18, 0.35)';
    cCtx.fillRect(x, y, 10 + rand() * 24, 2 + rand() * 2);
  }

  return {
    map: finalizeTexture(cCanvas, true, anisotropy),
    roughnessMap: finalizeTexture(rCanvas, false, anisotropy),
  };
}

function createLogEndTexture(anisotropy: number) {
  const rand = mulberry32(202);
  const [canvas, ctx] = makeCanvas(256);
  const cx = 128;
  const cy = 128;

  ctx.fillStyle = '#c89e6c';
  ctx.fillRect(0, 0, 256, 256);

  // Concentric growth rings
  for (let r = 118; r > 6; r -= 5 + Math.floor(rand() * 5)) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle =
      r > 106
        ? 'rgba(84, 54, 30, 0.72)'
        : `rgba(138, 92, 52, ${0.22 + rand() * 0.22})`;
    ctx.lineWidth = r > 106 ? 12 : 2 + rand() * 1.5;
    ctx.stroke();
  }

  // Subtle radial drying check
  ctx.strokeStyle = 'rgba(92, 58, 30, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + 52, cy + 28);
  ctx.stroke();

  return finalizeTexture(canvas, true, anisotropy);
}

function createBrickTextures(anisotropy: number) {
  const rand = mulberry32(303);
  const [cCanvas, cCtx] = makeCanvas(256);
  const [rCanvas, rCtx] = makeCanvas(256);

  cCtx.fillStyle = '#b45a3d';
  cCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, 256, 256);

  // Fired clay speckle & kiln variation
  for (let i = 0; i < 950; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 1 + rand() * 5;
    const pick = rand();
    if (pick < 0.35) {
      cCtx.fillStyle = `rgba(134, 58, 38, ${0.14 + rand() * 0.2})`;
    } else if (pick < 0.72) {
      cCtx.fillStyle = `rgba(205, 118, 84, ${0.12 + rand() * 0.16})`;
    } else {
      cCtx.fillStyle = `rgba(82, 42, 32, ${0.12 + rand() * 0.16})`;
    }
    cCtx.fillRect(x, y, s, s * (0.6 + rand() * 0.8));

    rCtx.fillStyle =
      pick > 0.5 ? 'rgba(245,245,245,0.22)' : 'rgba(180,180,180,0.22)';
    rCtx.fillRect(x, y, s * 1.4, s);
  }

  // Soft mortar edge frosting
  cCtx.strokeStyle = 'rgba(220, 208, 194, 0.36)';
  cCtx.lineWidth = 10;
  cCtx.strokeRect(5, 5, 246, 246);

  return {
    map: finalizeTexture(cCanvas, true, anisotropy),
    roughnessMap: finalizeTexture(rCanvas, false, anisotropy),
  };
}

function createStoneTextures(anisotropy: number) {
  const rand = mulberry32(404);
  const [cCanvas, cCtx] = makeCanvas(256);
  const [rCanvas, rCtx] = makeCanvas(256);

  cCtx.fillStyle = '#7e868d';
  cCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, 256, 256);

  // Broad mineral blotches
  for (let i = 0; i < 65; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 10 + rand() * 28;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    const bright = rand() > 0.5;
    g.addColorStop(
      0,
      bright ? 'rgba(165,172,178,0.24)' : 'rgba(84,90,96,0.28)',
    );
    g.addColorStop(1, 'rgba(126,134,141,0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine granite flecks
  for (let i = 0; i < 1200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 1 + rand() * 2.5;
    cCtx.fillStyle =
      rand() > 0.5
        ? `rgba(218, 224, 228, ${0.15 + rand() * 0.2})`
        : `rgba(52, 58, 64, ${0.18 + rand() * 0.26})`;
    cCtx.fillRect(x, y, s, s);
    rCtx.fillStyle =
      rand() > 0.5 ? 'rgba(145,145,145,0.26)' : 'rgba(240,240,240,0.26)';
    rCtx.fillRect(x, y, s, s);
  }

  return {
    map: finalizeTexture(cCanvas, true, anisotropy),
    roughnessMap: finalizeTexture(rCanvas, false, anisotropy),
  };
}

function createPipeTexture(anisotropy: number) {
  const rand = mulberry32(505);
  const [canvas, ctx] = makeCanvas(256);

  ctx.fillStyle = '#537388';
  ctx.fillRect(0, 0, 256, 256);

  // Brushed metallic horizontal streaks
  for (let i = 0; i < 160; i++) {
    const y = rand() * 256;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(176, 206, 224, ${0.08 + rand() * 0.12})`
        : `rgba(38, 56, 68, ${0.09 + rand() * 0.14})`;
    ctx.fillRect(0, y, 256, 1 + rand() * 2);
  }

  // Subtle flow chevrons indicating pipe direction/rotatability
  ctx.strokeStyle = 'rgba(232, 244, 248, 0.34)';
  ctx.lineWidth = 4;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(96, y + 12);
    ctx.lineTo(128, y - 8);
    ctx.lineTo(160, y + 12);
    ctx.stroke();
  }

  return finalizeTexture(canvas, true, anisotropy);
}

function createPlinthTexture(anisotropy: number) {
  const rand = mulberry32(606);
  const [canvas, ctx] = makeCanvas(512);

  ctx.fillStyle = '#c8ced2';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete aggregate noise
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const s = 1 + rand() * 3;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(240, 244, 246, ${0.12 + rand() * 0.16})`
        : `rgba(130, 140, 148, ${0.1 + rand() * 0.14})`;
    ctx.fillRect(x, y, s, s);
  }

  // Subtle architectural reference grid (1m scale reads)
  ctx.strokeStyle = 'rgba(72, 86, 96, 0.16)';
  ctx.lineWidth = 1.5;
  const step = 64;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Center crosshairs
  ctx.strokeStyle = 'rgba(31, 92, 78, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(256, 226);
  ctx.lineTo(256, 286);
  ctx.moveTo(226, 256);
  ctx.lineTo(286, 256);
  ctx.stroke();

  return finalizeTexture(canvas, true, anisotropy);
}

function createContactShadowTexture() {
  const [canvas, ctx] = makeCanvas(256);
  const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 126);
  grad.addColorStop(0, 'rgba(20, 30, 36, 0.34)');
  grad.addColorStop(0.55, 'rgba(20, 30, 36, 0.16)');
  grad.addColorStop(1, 'rgba(20, 30, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface MaterialLibrary {
  logBark: THREE.MeshStandardMaterial;
  logEnd: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  pipe: THREE.MeshStandardMaterial;
  pipeCollar: THREE.MeshStandardMaterial;
  plinthTop: THREE.MeshStandardMaterial;
  plinthSide: THREE.MeshStandardMaterial;
  timberCurb: THREE.MeshStandardMaterial;
  yardGround: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  highlightValid: THREE.MeshBasicMaterial;
  highlightSmallTool: THREE.MeshBasicMaterial;
  highlightBigTool: THREE.MeshBasicMaterial;
  highlightInvalid: THREE.MeshBasicMaterial;
  highlightPipe: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(anisotropy: number): MaterialLibrary {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const bark = createBarkTextures(anisotropy);
  const logEndTex = createLogEndTexture(anisotropy);
  const brick = createBrickTextures(anisotropy);
  const stone = createStoneTextures(anisotropy);
  const pipeTex = createPipeTexture(anisotropy);
  const plinthTex = createPlinthTexture(anisotropy);
  const shadowTex = createContactShadowTexture();

  textures.push(
    bark.map,
    bark.roughnessMap,
    logEndTex,
    brick.map,
    brick.roughnessMap,
    stone.map,
    stone.roughnessMap,
    pipeTex,
    plinthTex,
    shadowTex,
  );

  const logBark = new THREE.MeshStandardMaterial({
    map: bark.map,
    roughnessMap: bark.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
  });

  const logEnd = new THREE.MeshStandardMaterial({
    map: logEndTex,
    roughness: 0.84,
    metalness: 0.0,
  });

  const brickMat = new THREE.MeshStandardMaterial({
    map: brick.map,
    roughnessMap: brick.roughnessMap,
    roughness: 0.88,
    metalness: 0.0,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stone.map,
    roughnessMap: stone.roughnessMap,
    roughness: 0.82,
    metalness: 0.04,
    flatShading: true,
  });

  const pipeMat = new THREE.MeshStandardMaterial({
    map: pipeTex,
    roughness: 0.36,
    metalness: 0.78,
  });

  const pipeCollar = new THREE.MeshStandardMaterial({
    color: 0x3b4d59,
    roughness: 0.42,
    metalness: 0.84,
  });

  const plinthTop = new THREE.MeshStandardMaterial({
    map: plinthTex,
    roughness: 0.86,
    metalness: 0.02,
  });

  const plinthSide = new THREE.MeshStandardMaterial({
    color: 0x8e98a0,
    roughness: 0.9,
    metalness: 0.02,
  });

  const timberCurb = new THREE.MeshStandardMaterial({
    color: 0x5c4734,
    roughness: 0.88,
    metalness: 0.0,
  });

  const yardGround = new THREE.MeshStandardMaterial({
    color: 0xcbd4da,
    roughness: 0.96,
    metalness: 0.0,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });

  // Highlight ghost overlays render with depthTest: false so occluded cluster
  // pieces remain readable through the pile (accessibility + planning pillar).
  const makeOverlay = (color: number, opacity: number) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: false,
      side: THREE.FrontSide,
    });

  const highlightValid = makeOverlay(0x28b485, 0.34);
  const highlightSmallTool = makeOverlay(0xe5a229, 0.4);
  const highlightBigTool = makeOverlay(0xe05d30, 0.44);
  const highlightInvalid = makeOverlay(0x7c8a96, 0.24);
  const highlightPipe = makeOverlay(0x3ea6d6, 0.36);

  materials.push(
    logBark,
    logEnd,
    brickMat,
    stoneMat,
    pipeMat,
    pipeCollar,
    plinthTop,
    plinthSide,
    timberCurb,
    yardGround,
    contactShadow,
    highlightValid,
    highlightSmallTool,
    highlightBigTool,
    highlightInvalid,
    highlightPipe,
  );

  return {
    logBark,
    logEnd,
    brick: brickMat,
    stone: stoneMat,
    pipe: pipeMat,
    pipeCollar,
    plinthTop,
    plinthSide,
    timberCurb,
    yardGround,
    contactShadow,
    highlightValid,
    highlightSmallTool,
    highlightBigTool,
    highlightInvalid,
    highlightPipe,
    dispose() {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
