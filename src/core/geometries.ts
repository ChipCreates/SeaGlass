import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { PieceDescriptor } from './types';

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

/**
 * Generates deterministic irregular rock vertices shared between
 * Three.js rendering and Rapier's convexHull physics collider so
 * collision silhouettes match visually.
 */
export function buildStoneGeometry(
  seed: number,
  radius: number,
): { geometry: THREE.BufferGeometry; hullVertices: Float32Array } {
  const rand = mulberry32(seed);
  const base = new THREE.IcosahedronGeometry(radius, 1);
  const pos = base.attributes.position as THREE.BufferAttribute;

  // Deterministic squash factors so stones look natural and wedge well
  const sx = 0.88 + rand() * 0.28;
  const sy = 0.72 + rand() * 0.24;
  const sz = 0.84 + rand() * 0.28;

  // Randomize shared vertex positions by quantized key to stay watertight
  const offsets = new Map<string, number>();
  const uniqueHull: number[] = [];
  const seenHull = new Set<string>();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let jitter = offsets.get(key);
    if (jitter === undefined) {
      jitter = 0.82 + rand() * 0.28;
      offsets.set(key, jitter);
    }
    const nx = x * sx * jitter;
    const ny = y * sy * jitter;
    const nz = z * sz * jitter;
    pos.setXYZ(i, nx, ny, nz);

    if (!seenHull.has(key)) {
      seenHull.add(key);
      uniqueHull.push(nx, ny, nz);
    }
  }

  base.computeVertexNormals();
  base.computeBoundingSphere();

  return {
    geometry: base,
    hullVertices: new Float32Array(uniqueHull),
  };
}

/**
 * Chamfered rectangular brick geometry centered at origin, matching
 * Rapier cuboid(hx, hy, hz).
 */
export function createBrickGeometry(
  hx: number,
  hy: number,
  hz: number,
): THREE.BufferGeometry {
  const bevel = Math.min(hx, hy, hz) * 0.14;
  const w = (hx - bevel) * 2;
  const h = (hy - bevel) * 2;
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, (hz - bevel) * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    steps: 1,
  });
  geo.center();

  // Normalize UVs into pleasant 0..1 brick face coordinates
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ay > 0.7) {
      uv.setXY(i, x / (hx * 2) + 0.5, z / (hz * 2) + 0.5);
    } else if (ax > 0.7) {
      uv.setXY(i, z / (hz * 2) + 0.5, y / (hy * 2) + 0.5);
    } else {
      uv.setXY(i, x / (hx * 2) + 0.5, y / (hy * 2) + 0.5);
    }
  }
  uv.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds a cylindrical log oriented along its local Y axis (matching Rapier
 * Cylinder collider directly so zero offset rotation is needed).
 */
export function createLogGeometry(
  radius: number,
  length: number,
): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.96, length, 14, 1);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds a composite flanged steel pipe oriented along local Y axis
 * so its silhouette is immediately distinguishable from logs even in monochrome.
 */
export function createPipeMesh(
  radius: number,
  length: number,
  materials: MaterialLibrary,
): { group: THREE.Group; highlightGeo: THREE.BufferGeometry } {
  const group = new THREE.Group();
  const halfLen = length / 2;

  // Main pipe barrel (slightly tapered chamfer feel with open ends)
  const barrelGeo = new THREE.CylinderGeometry(
    radius * 0.88,
    radius * 0.88,
    length,
    18,
    1,
    true,
  );
  const barrel = new THREE.Mesh(barrelGeo, materials.pipe);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  group.add(barrel);

  // Inner bore dark wall so ends look hollow
  const innerGeo = new THREE.CylinderGeometry(
    radius * 0.66,
    radius * 0.66,
    length * 0.98,
    14,
    1,
    true,
  );
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0x243139,
    roughness: 0.72,
    metalness: 0.3,
    side: THREE.BackSide,
  });
  const inner = new THREE.Mesh(innerGeo, innerMat);
  group.add(inner);

  // Flanged collars on both ends (Lathe rings for crisp metal bevels)
  const collarGeo = new THREE.TorusGeometry(radius * 0.88, radius * 0.14, 8, 18);
  collarGeo.rotateX(Math.PI / 2);

  const collarTop = new THREE.Mesh(collarGeo, materials.pipeCollar);
  collarTop.position.y = halfLen - radius * 0.14;
  collarTop.castShadow = true;
  collarTop.receiveShadow = true;
  group.add(collarTop);

  const collarBot = new THREE.Mesh(collarGeo, materials.pipeCollar);
  collarBot.position.y = -halfLen + radius * 0.14;
  collarBot.castShadow = true;
  collarBot.receiveShadow = true;
  group.add(collarBot);

  // Center coupling band
  const bandGeo = new THREE.CylinderGeometry(
    radius * 0.98,
    radius * 0.98,
    length * 0.16,
    18,
  );
  const band = new THREE.Mesh(bandGeo, materials.pipeCollar);
  band.castShadow = true;
  band.receiveShadow = true;
  group.add(band);

  const highlightGeo = new THREE.CylinderGeometry(
    radius * 1.08,
    radius * 1.08,
    length * 1.04,
    12,
  );

  return { group, highlightGeo };
}

export interface PieceVisual {
  root: THREE.Group;
  bodyMesh: THREE.Object3D;
  highlightMesh: THREE.Mesh;
  /** Remembered pickable meshes for raycasting */
  pickTargets: THREE.Mesh[];
  /** Custom geometries created specifically for this piece (stones) */
  ownedGeometries: THREE.BufferGeometry[];
  ownedMaterials: THREE.Material[];
}

export interface SharedPieceGeometries {
  log: THREE.BufferGeometry;
  brick: THREE.BufferGeometry;
  logHighlight: THREE.BufferGeometry;
  brickHighlight: THREE.BufferGeometry;
  dispose: () => void;
}

export function createSharedPieceGeometries(): SharedPieceGeometries {
  const log = createLogGeometry(0.32, 1.18);
  const brick = createBrickGeometry(0.46, 0.24, 0.34);
  const logHighlight = new THREE.CylinderGeometry(0.36, 0.36, 1.26, 12);
  const brickHighlight = new THREE.BoxGeometry(0.98, 0.54, 0.74);

  return {
    log,
    brick,
    logHighlight,
    brickHighlight,
    dispose() {
      log.dispose();
      brick.dispose();
      logHighlight.dispose();
      brickHighlight.dispose();
    },
  };
}

export function buildPieceVisual(
  desc: PieceDescriptor,
  shared: SharedPieceGeometries,
  materials: MaterialLibrary,
): PieceVisual {
  const root = new THREE.Group();
  root.userData.pieceId = desc.id;
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const pickTargets: THREE.Mesh[] = [];

  let bodyMesh: THREE.Object3D;
  let highlightGeo: THREE.BufferGeometry;

  if (desc.material === 'log') {
    const barkMat = materials.logBark.clone();
    barkMat.color.setScalar(desc.shade);
    ownedMaterials.push(barkMat);
    const mesh = new THREE.Mesh(shared.log, [
      barkMat,
      materials.logEnd,
      materials.logEnd,
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.pieceId = desc.id;
    bodyMesh = mesh;
    pickTargets.push(mesh);
    highlightGeo = shared.logHighlight;
  } else if (desc.material === 'brick') {
    const mat = materials.brick.clone();
    mat.color.setScalar(desc.shade);
    ownedMaterials.push(mat);
    const mesh = new THREE.Mesh(shared.brick, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.pieceId = desc.id;
    bodyMesh = mesh;
    pickTargets.push(mesh);
    highlightGeo = shared.brickHighlight;
  } else if (desc.material === 'stone') {
    const { geometry } = buildStoneGeometry(desc.seed, desc.radius);
    ownedGeometries.push(geometry);
    const mat = materials.stone.clone();
    mat.color.setScalar(desc.shade);
    ownedMaterials.push(mat);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.pieceId = desc.id;
    bodyMesh = mesh;
    pickTargets.push(mesh);

    const hlGeo = geometry.clone();
    hlGeo.scale(1.12, 1.12, 1.12);
    ownedGeometries.push(hlGeo);
    highlightGeo = hlGeo;
  } else {
    const pipe = createPipeMesh(desc.radius, desc.length, materials);
    pipe.group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.userData.pieceId = desc.id;
        pickTargets.push(m);
        if (!ownedGeometries.includes(m.geometry)) {
          ownedGeometries.push(m.geometry);
        }
        if (
          m.material !== materials.pipe &&
          m.material !== materials.pipeCollar &&
          !Array.isArray(m.material)
        ) {
          ownedMaterials.push(m.material);
        }
      }
    });
    ownedGeometries.push(pipe.highlightGeo);
    bodyMesh = pipe.group;
    highlightGeo = pipe.highlightGeo;
  }

  root.add(bodyMesh);

  const highlightMesh = new THREE.Mesh(highlightGeo, materials.highlightValid);
  highlightMesh.visible = false;
  highlightMesh.renderOrder = 6;
  highlightMesh.raycast = () => {}; // never block picking
  root.add(highlightMesh);

  return {
    root,
    bodyMesh,
    highlightMesh,
    pickTargets,
    ownedGeometries,
    ownedMaterials,
  };
}
