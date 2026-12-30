import type { SpawnSpec } from './layouts';
import type { SafeZoneSpec } from './types';

export interface FarmLevelSpec {
  id: number;
  title: string;
  goalText: string;
  goatStart: [number, number, number];
  safeZone: SafeZoneSpec;
  treasureStart: [number, number, number];
  pieces: SpawnSpec[];
  startingTools?: { pitchfork: number; bull: number };
}

function brick(
  id: number,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  shade = 1,
): SpawnSpec {
  return {
    id,
    material: 'brick',
    position: [x, y, z],
    rotation: [0, yaw, 0],
    seed: 1000 + id * 19,
    shade,
    halfExtents: [0.46, 0.24, 0.34],
    radius: 0.38,
    length: 0.92,
  };
}

/**
 * Horizontal log lying along the Z axis (diameter 0.64m along X/Y, length 1.18m along Z).
 * Side-by-side logs spaced 0.66m apart along X form a snug zero-overlap raft!
 * (In Three/Rapier: Cylinder is along Y. Rz=PI/2 -> X axis. Ry=PI/2, Rz=PI/2 -> Z axis!)
 */
function logZ(
  id: number,
  x: number,
  y: number,
  z: number,
  shade = 1,
): SpawnSpec {
  return {
    id,
    material: 'log',
    position: [x, y, z],
    rotation: [Math.PI / 2, 0, 0],
    seed: 2000 + id * 23,
    shade,
    halfExtents: [0.32, 0.32, 0.59],
    radius: 0.32,
    length: 1.18,
  };
}

function stone(
  id: number,
  x: number,
  y: number,
  z: number,
  radius = 0.36,
  shade = 1,
): SpawnSpec {
  return {
    id,
    material: 'stone',
    position: [x, y, z],
    rotation: [0, (id * 0.7) % (Math.PI * 2), 0],
    seed: 3000 + id * 29,
    shade,
    halfExtents: [radius, radius * 0.76, radius],
    radius,
    length: radius * 2,
  };
}

/**
 * Farm Level 1: High Perch
 * - Front ground row: 4 touching bricks (EARNS PITCHFORK!)
 * - Middle timber raft (Layer 1): 5 snug parallel logs along Z (EARNS BULL!)
 * - Rear foundation: 3 stones on left, 3 bricks on right (clear distinct targets!)
 * - Top platform: 3 flat bricks holding the goat rock-steady above the green mat.
 * - Hidden treasure nestled cleanly on ground behind the front-right brick corner.
 */
function buildLevel1(): FarmLevelSpec {
  let id = 1;
  const pieces: SpawnSpec[] = [];

  // Layer 0: Wide flat support rows under front/back ends of the Z-oriented logs (log Z runs -0.59..+0.59)
  // Front 4-brick row (z = +0.52, brick top y = 0.48) -> EARNS PITCHFORK!
  pieces.push(brick(id++, -1.42, 0.24, 0.52, 0, 1.04));
  pieces.push(brick(id++, -0.47, 0.24, 0.52, 0, 0.96));
  pieces.push(brick(id++, 0.48, 0.24, 0.52, 0, 1.02));
  pieces.push(brick(id++, 1.43, 0.24, 0.52, 0, 0.94));

  // Rear 4-brick row (z = -0.52, brick top y = 0.48) -> EARNS PITCHFORK!
  pieces.push(brick(id++, -1.42, 0.24, -0.52, 0, 0.97));
  pieces.push(brick(id++, -0.47, 0.24, -0.52, 0, 1.05));
  pieces.push(brick(id++, 0.48, 0.24, -0.52, 0, 0.93));
  pieces.push(brick(id++, 1.43, 0.24, -0.52, 0, 1.01));

  // Side left 3-stone accent cluster (off plinth center, zero overlap)
  pieces.push(stone(id++, -2.75, 0.28, 0.35, 0.35, 1.02));
  pieces.push(stone(id++, -2.75, 0.28, -0.42, 0.35, 0.94));
  pieces.push(stone(id++, -3.45, 0.28, -0.04, 0.34, 0.98));

  // Layer 1: 5-log timber raft lying along Z (diameter 0.64, spacing 0.68 -> zero overlap! top y = 1.12) -> EARNS BULL!
  pieces.push(logZ(id++, -1.36, 0.81, 0.0, 1.05));
  pieces.push(logZ(id++, -0.68, 0.81, 0.0, 0.95));
  pieces.push(logZ(id++, 0.0, 0.81, 0.0, 1.01));
  pieces.push(logZ(id++, 0.68, 0.81, 0.0, 0.93));
  pieces.push(logZ(id++, 1.36, 0.81, 0.0, 1.04));

  // Layer 2: 3 flat bricks centered on the raft (brick top y = 1.60)
  pieces.push(brick(id++, -0.95, 1.38, 0.0, 0, 1.02));
  pieces.push(brick(id++, 0.0, 1.38, 0.0, 0, 0.96));
  pieces.push(brick(id++, 0.95, 1.38, 0.0, 0, 1.04));

  return {
    id: 1,
    title: 'High Perch',
    goalText: 'Clear blocks below to lower the goat onto the green mat',
    // Goat half-height = 0.45 -> bottom at 1.62 -> center at 2.09
    goatStart: [0.0, 2.09, 0.0],
    safeZone: {
      x: 0.0,
      z: 0.0,
      width: 7.8,
      depth: 5.4,
    },
    // Tucked safely right between the right-side ground bricks (clear view when orbiting right!)
    treasureStart: [2.42, 0.21, 0.0],
    pieces,
  };
}

/**
 * Farm Level 2: Log Bridge
 * Twin sturdy 2x2 brick piers holding a wide 5-log bridge span across Z=0.
 * Goat perches calmly atop the right half of the bridge!
 */
function buildLevel2(): FarmLevelSpec {
  let id = 1;
  const pieces: SpawnSpec[] = [];

  // Left pier (front & back bricks supporting log ends, 2 layers high -> top y = 0.96)
  pieces.push(brick(id++, -1.42, 0.24, 0.52, 0, 1.02));
  pieces.push(brick(id++, -1.42, 0.24, -0.52, 0, 0.94));
  pieces.push(brick(id++, -1.42, 0.72, 0.52, 0, 0.97));
  pieces.push(brick(id++, -1.42, 0.72, -0.52, 0, 1.05));

  // Right pier (front & back bricks supporting log ends, 2 layers high -> top y = 0.96)
  pieces.push(brick(id++, 1.42, 0.24, 0.52, 0, 1.04));
  pieces.push(brick(id++, 1.42, 0.24, -0.52, 0, 0.96));
  pieces.push(brick(id++, 1.42, 0.72, 0.52, 0, 0.95));
  pieces.push(brick(id++, 1.42, 0.72, -0.52, 0, 1.03));

  // Center bridge support pier (3-brick pillar)
  pieces.push(brick(id++, 0.0, 0.24, 0.52, 0, 0.98));
  pieces.push(brick(id++, 0.0, 0.24, -0.52, 0, 1.03));
  pieces.push(brick(id++, 0.0, 0.72, 0.0, 0, 0.95));

  // Layer 2: Wide 5-log timber bridge across all 3 piers (top y = 1.60) -> EARNS BULL!
  pieces.push(logZ(id++, -1.36, 1.29, 0.0, 1.04));
  pieces.push(logZ(id++, -0.68, 1.29, 0.0, 0.95));
  pieces.push(logZ(id++, 0.0, 1.29, 0.0, 1.02));
  pieces.push(logZ(id++, 0.68, 1.29, 0.0, 0.93));
  pieces.push(logZ(id++, 1.36, 1.29, 0.0, 1.05));

  // Layer 3: Right side goat perch (3 bricks -> top y = 2.08)
  pieces.push(brick(id++, 0.45, 1.85, 0.0, 0, 1.01));
  pieces.push(brick(id++, 1.4, 1.85, 0.0, 0, 0.95));
  pieces.push(brick(id++, -0.5, 1.85, 0.0, 0, 1.03));

  // Front stone wedge pile (3 stones)
  pieces.push(stone(id++, -0.45, 0.28, 1.45, 0.35, 1.01));
  pieces.push(stone(id++, 0.38, 0.28, 1.45, 0.35, 0.94));
  pieces.push(stone(id++, -0.04, 0.28, 2.15, 0.34, 0.98));

  return {
    id: 2,
    title: 'Log Bridge',
    goalText: 'Bring the goat safely down from the log bridge',
    // Perch top y = 2.09 -> goat center = 2.56
    goatStart: [0.95, 2.57, 0.0],
    safeZone: {
      x: 0.0,
      z: 0.0,
      width: 7.8,
      depth: 5.4,
    },
    // Hidden cleanly underneath the bridge span!
    treasureStart: [-0.72, 0.21, 0.0],
    pieces,
  };
}

/**
 * Farm Level 3: Twin Stacks
 * Taller layered masonry-and-timber tower with alternating brick and log strata
 * so every layer reads as its own distinct tactical cluster!
 */
function buildLevel3(): FarmLevelSpec {
  let id = 1;
  const pieces: SpawnSpec[] = [];

  // Layer 0 (ground, y = 0.24): 5-brick wide base wall (EARNS BULL!)
  pieces.push(brick(id++, -1.9, 0.24, 0.0, 0, 1.02));
  pieces.push(brick(id++, -0.95, 0.24, 0.0, 0, 0.94));
  pieces.push(brick(id++, 0.0, 0.24, 0.0, 0, 1.04));
  pieces.push(brick(id++, 0.95, 0.24, 0.0, 0, 0.96));
  pieces.push(brick(id++, 1.9, 0.24, 0.0, 0, 1.01));

  // Layer 1 (brick top = 0.48 -> log center = 0.81): 4 logs centered (EARNS PITCHFORK!)
  pieces.push(logZ(id++, -1.02, 0.81, 0.0, 1.03));
  pieces.push(logZ(id++, -0.34, 0.81, 0.0, 0.95));
  pieces.push(logZ(id++, 0.34, 0.81, 0.0, 1.01));
  pieces.push(logZ(id++, 1.02, 0.81, 0.0, 0.94));

  // Layer 2 (log top = 1.13 -> brick center = 1.38): 3 bricks centered
  pieces.push(brick(id++, -0.95, 1.38, 0.0, 0, 0.96));
  pieces.push(brick(id++, 0.0, 1.38, 0.0, 0, 1.04));
  pieces.push(brick(id++, 0.95, 1.38, 0.0, 0, 0.95));

  // Layer 3 (brick top = 1.62 -> log center = 1.95): 3 logs centered
  pieces.push(logZ(id++, -0.68, 1.95, 0.0, 1.02));
  pieces.push(logZ(id++, 0.0, 1.95, 0.0, 0.94));
  pieces.push(logZ(id++, 0.68, 1.95, 0.0, 1.05));

  // Layer 4 (log top = 2.27 -> brick center = 2.52): 2 wide flat bricks cradling goat
  pieces.push(brick(id++, -0.47, 2.52, 0.0, 0, 1.0));
  pieces.push(brick(id++, 0.47, 2.52, 0.0, 0, 0.96));

  // Side 3-stone guard cluster (front right)
  pieces.push(stone(id++, 1.85, 0.28, 1.15, 0.35, 0.98));
  pieces.push(stone(id++, 2.62, 0.28, 1.15, 0.35, 1.04));
  pieces.push(stone(id++, 2.23, 0.28, 1.82, 0.34, 0.92));

  // Rear 3-stone counterweight cluster
  pieces.push(stone(id++, -1.4, 0.28, -1.25, 0.35, 1.02));
  pieces.push(stone(id++, -0.62, 0.28, -1.25, 0.35, 0.94));
  pieces.push(stone(id++, -1.0, 0.28, -1.92, 0.34, 0.98));

  return {
    id: 3,
    title: 'Twin Stacks',
    goalText: 'Keep the goat steady as you clear each layer down',
    // Top brick top = 2.76 -> goat center = 3.23
    goatStart: [0.0, 3.23, 0.0],
    safeZone: {
      x: 0.0,
      z: 0.0,
      width: 7.8,
      depth: 5.4,
    },
    treasureStart: [0.0, 0.21, -1.05],
    pieces,
  };
}

export const FARM_LEVELS: FarmLevelSpec[] = [
  buildLevel1(),
  buildLevel2(),
  buildLevel3(),
];
