import type { PieceMaterial, PileLayout } from './types';

export interface SpawnSpec {
  id: number;
  material: PieceMaterial;
  position: [number, number, number];
  rotation: [number, number, number]; // Euler XYZ
  seed: number;
  shade: number;
  halfExtents: [number, number, number];
  radius: number;
  length: number;
}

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

function pickClusteredMaterial(
  layout: PileLayout,
  gx: number,
  gy: number,
  gz: number,
  rand: () => number,
): PieceMaterial {
  if (layout === 'timber-wall') {
    // Distinct brick lower wall zones + log upper timber stack + stone buttresses
    if (gy <= 1 && Math.abs(gx) <= 2) return 'brick';
    if (gy >= 2 && gx >= -1) return 'log';
    if (Math.abs(gx) >= 2 && gy <= 2) return 'stone';
    return rand() > 0.5 ? 'brick' : 'log';
  }

  if (layout === 'quarry') {
    // Heavy stone clusters with log shoring beams & brick pockets
    if (rand() < 0.08) return 'brick';
    if ((gx + gz + gy) % 3 === 0) return 'stone';
    if (gy % 2 === 1 && gx > 0) return 'log';
    return rand() < 0.52 ? 'stone' : 'brick';
  }

  if (layout === 'with-pipes') {
    if (gy === 0 && (gx === -1 || gx === 1) && gz === 0) return 'pipe';
    if (gy === 2 && gx === 0 && gz === 0) return 'pipe';
    if (gy === 1 && gx === 2 && gz === -1) return 'pipe';
    const band = Math.floor((gx + 4) / 2) + gy + Math.floor((gz + 2) / 2);
    const mod = ((band % 3) + 3) % 3;
    return mod === 0 ? 'brick' : mod === 1 ? 'log' : 'stone';
  }

  // Default 'mixed': cohesive pockets so players always see clear clusters of 3-6
  const region =
    Math.floor((gx + 5) / 2) * 3 +
    Math.floor(gy / 1.5) * 5 +
    Math.floor((gz + 3) / 2) * 2;
  const r = (((region % 3) + 3) % 3);
  if (rand() < 0.14) {
    return r === 0 ? 'log' : r === 1 ? 'stone' : 'brick';
  }
  return r === 0 ? 'brick' : r === 1 ? 'log' : 'stone';
}

export function generatePileLayout(
  pieceCount: number,
  layout: PileLayout,
  seedOffset = 0,
): SpawnSpec[] {
  const rand = mulberry32(1337 + pieceCount * 97 + seedOffset * 1013);
  const specs: SpawnSpec[] = [];

  // Dimensions tuned so pieces sit compactly on the 8.8m x 6.4m plinth
  const cols = pieceCount <= 40 ? 5 : pieceCount <= 60 ? 6 : 6;
  const rowsZ = pieceCount <= 40 ? 3 : pieceCount <= 60 ? 3 : 4;
  const spacingX = 1.18;
  const spacingZ = 1.18;
  const layerHeight = 0.64;

  let id = 1;
  let layer = 0;

  while (specs.length < pieceCount) {
    const staggerX = (layer % 2) * 0.24;
    const staggerZ = (layer % 2) * 0.18;

    for (let rz = 0; rz < rowsZ && specs.length < pieceCount; rz++) {
      for (let cx = 0; cx < cols && specs.length < pieceCount; cx++) {
        // Taper upper layers gently into a satisfying tumbling mound
        if (layer >= 3 && (cx === 0 || cx === cols - 1) && rand() < 0.38) {
          continue;
        }
        if (layer >= 4 && rz === rowsZ - 1 && rand() < 0.45) {
          continue;
        }

        const gx = cx - (cols - 1) / 2;
        const gz = rz - (rowsZ - 1) / 2;
        const material = pickClusteredMaterial(layout, cx, layer, rz, rand);

        const x =
          gx * spacingX + staggerX + (rand() - 0.5) * 0.1;
        const z =
          gz * spacingZ + staggerZ + (rand() - 0.5) * 0.1;
        const y = 0.42 + layer * layerHeight;

        let rotation: [number, number, number] = [0, 0, 0];
        let halfExtents: [number, number, number] = [0.46, 0.24, 0.34];
        let radius = 0.32;
        let length = 1.18;

        if (material === 'log') {
          // Lay logs horizontally so they roll playfully when support goes
          const yaw = (rand() - 0.5) * 0.35 + (layout === 'timber-wall' ? 0 : Math.PI * 0.5 * (layer % 2));
          rotation = [0, yaw, Math.PI / 2];
          radius = 0.32;
          length = 1.18;
          halfExtents = [length / 2, radius, radius];
        } else if (material === 'brick') {
          // Flat stackable masonry
          rotation = [0, (rand() - 0.5) * 0.16, 0];
          halfExtents = [0.46, 0.24, 0.34];
          radius = 0.38;
          length = 0.92;
        } else if (material === 'stone') {
          // Heavy irregular rock
          rotation = [
            (rand() - 0.5) * 0.6,
            rand() * Math.PI * 2,
            (rand() - 0.5) * 0.6,
          ];
          radius = 0.4 + rand() * 0.08;
          halfExtents = [radius, radius * 0.85, radius];
          length = radius * 2;
        } else {
          // Pipe sits horizontally and rotates 90 deg around Y on tap
          rotation = [0, (Math.floor(rand() * 2) * Math.PI) / 2, Math.PI / 2];
          radius = 0.31;
          length = 1.12;
          halfExtents = [length / 2, radius, radius];
        }

        const shade =
          material === 'brick'
            ? 0.9 + rand() * 0.2
            : material === 'log'
              ? 0.88 + rand() * 0.22
              : material === 'stone'
                ? 0.88 + rand() * 0.24
                : 0.95 + rand() * 0.1;

        specs.push({
          id: id++,
          material,
          position: [x, y, z],
          rotation,
          seed: 7000 + id * 31 + seedOffset * 17,
          shade,
          halfExtents,
          radius,
          length,
        });
      }
    }
    layer++;
    if (layer > 12) break;
  }

  return specs;
}
