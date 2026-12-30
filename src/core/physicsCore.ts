import RAPIER from '@dimforge/rapier3d-compat';
import { FARM_LEVELS, type FarmLevelSpec } from './farmLevels';
import { buildStoneGeometry } from './geometries';
import { generatePileLayout, type SpawnSpec } from './layouts';
import type {
  ClusterInfo,
  CoreEvent,
  GameMode,
  GoatStatus,
  PieceDescriptor,
  PileLayout,
  SafeZoneSpec,
  ToolInventory,
  ToolKind,
  TransformBatch,
} from './types';

const FIXED_DT = 1 / 60;
const GRAVITY = { x: 0, y: -14.5, z: 0 };
const CLUSTER_PROXIMITY_PAD = 0.06;
const MAX_UNDO_SNAPSHOTS = 40;
const STRIDE = 8; // [id, x, y, z, qx, qy, qz, qw]

interface UndoEntry {
  worldSnapshot: Uint8Array;
  pieces: Map<number, PieceDescriptor>;
  bodyHandles: Map<number, number>;
  colliderHandles: Map<number, number>;
  goatHandle: number | null;
  treasureHandle: number | null;
  totalPops: number;
  tools: ToolInventory;
  goatStatus: GoatStatus;
  treasureFound: boolean;
  safeRestTimer: number;
}

export interface SpecialTransform {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
  visible: boolean;
}

/**
 * Tumble Rescue simulation core bridge.
 *
 * Driven directly by Rapier 3D (Rust rigid-body physics engine compiled
 * to WebAssembly via @dimforge/rapier3d-compat). Supports both Farm rescue
 * levels (with Goat, Safety Mat, Hidden Treasure, and earned Pitchfork/Bull
 * tools) and the Milestone 1 Sandbox Toy (40-100 pieces).
 */
export class TumblePhysicsCore {
  private world!: RAPIER.World;
  private eventQueue!: RAPIER.EventQueue;
  private initialized = false;

  private mode: GameMode = 'farm';
  private levelIndex = 0;
  private activeFarmLevel: FarmLevelSpec = FARM_LEVELS[0];

  private pieces = new Map<number, PieceDescriptor>();
  private bodyById = new Map<number, RAPIER.RigidBody>();
  private idByCollider = new Map<number, number>();

  private goatBody: RAPIER.RigidBody | null = null;
  private goatColliderHandle: number | null = null;
  private goatStatus: GoatStatus = 'stranded';
  private safeZone: SafeZoneSpec | null = null;
  private safeRestTimer = 0;
  private graceTimer = 0;
  private goatPeakSpeed = 0;

  private treasureBody: RAPIER.RigidBody | null = null;
  private treasureColliderHandle: number | null = null;
  private treasureFound = false;
  private hasTreasure = false;

  private tools: ToolInventory = { pitchfork: 0, bull: 0 };
  private undoStack: UndoEntry[] = [];

  private pendingEvents: CoreEvent[] = [];
  private accumulator = 0;
  private totalPops = 0;
  private settleWarning = false;
  private currentLayout: PileLayout = 'mixed';
  private currentPieceCount = 40;
  private currentSeed = 0;

  private batchBuffer = new Float32Array(128 * STRIDE);
  private sleepBuffer = new Uint8Array(128);
  private clusterCache: Array<{ ids: number[]; material: PieceDescriptor['material'] }> = [];
  private clustersDirty = true;
  private lastImpactEmitMs = 0;
  private activeRotations = new Map<
    number,
    {
      startQuat: { x: number; y: number; z: number; w: number };
      targetQuat: { x: number; y: number; z: number; w: number };
      t: number;
    }
  >();

  async init(): Promise<void> {
    if (this.initialized) return;
    await RAPIER.init();
    this.eventQueue = new RAPIER.EventQueue(true);
    this.world = new RAPIER.World(GRAVITY);
    this.initialized = true;
  }

  getMode(): GameMode {
    return this.mode;
  }

  getLevelIndex(): number {
    return this.levelIndex;
  }

  getActiveFarmLevel(): FarmLevelSpec {
    return this.activeFarmLevel;
  }

  getPieceDescriptors(): PieceDescriptor[] {
    return Array.from(this.pieces.values());
  }

  getUndoDepth(): number {
    return this.undoStack.length;
  }

  getTotalPops(): number {
    return this.totalPops;
  }

  getSettleWarning(): boolean {
    return this.settleWarning;
  }

  getTools(): ToolInventory {
    return { ...this.tools };
  }

  getGoatStatus(): GoatStatus {
    return this.goatStatus;
  }

  getGoatHeight(): number {
    if (!this.goatBody) return 0;
    return Math.max(0, Math.round(this.goatBody.translation().y * 10) / 10);
  }

  getSafeZone(): SafeZoneSpec | null {
    return this.safeZone;
  }

  getHasTreasure(): boolean {
    return this.hasTreasure;
  }

  getTreasureFound(): boolean {
    return this.treasureFound;
  }

  /** Returns true when treasure is knocked clear enough that player might spot it */
  isTreasureExposed(): boolean {
    if (!this.treasureBody || this.treasureFound) return false;
    const tp = this.treasureBody.translation();
    let nearbyCover = 0;
    this.bodyById.forEach((b) => {
      const p = b.translation();
      if (Math.hypot(p.x - tp.x, p.z - tp.z) < 0.9 && p.y > tp.y + 0.15) {
        nearbyCover++;
      }
    });
    return nearbyCover <= 1;
  }

  drainEvents(): CoreEvent[] {
    if (this.pendingEvents.length === 0) return [];
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  private buildStaticArena() {
    const plinthBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const plinthCollider = RAPIER.ColliderDesc.cuboid(4.6, 0.35, 3.4)
      .setTranslation(0, -0.35, 0)
      .setFriction(0.76)
      .setRestitution(0.08);
    this.world.createCollider(plinthCollider, plinthBody);

    // Low timber curbs keeping pieces mostly inside the visible yard
    const curbSpecs: Array<[number, number, number, number, number, number]> = [
      [0, 0.14, 3.28, 4.5, 0.14, 0.12],
      [0, 0.14, -3.28, 4.5, 0.14, 0.12],
      [-4.48, 0.14, 0, 0.12, 0.14, 3.2],
      [4.48, 0.14, 0, 0.12, 0.14, 3.2],
    ];
    for (const [x, y, z, hx, hy, hz] of curbSpecs) {
      const col = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
        .setTranslation(x, y, z)
        .setFriction(0.62)
        .setRestitution(0.16);
      this.world.createCollider(col, plinthBody);
    }
  }

  private eulerXYZToQuat(
    x: number,
    y: number,
    z: number,
  ): { x: number; y: number; z: number; w: number } {
    const c1 = Math.cos(x / 2);
    const c2 = Math.cos(y / 2);
    const c3 = Math.cos(z / 2);
    const s1 = Math.sin(x / 2);
    const s2 = Math.sin(y / 2);
    const s3 = Math.sin(z / 2);
    return {
      x: s1 * c2 * c3 + c1 * s2 * s3,
      y: c1 * s2 * c3 - s1 * c2 * s3,
      z: c1 * c2 * s3 + s1 * s2 * c3,
      w: c1 * c2 * c3 - s1 * s2 * s3,
    };
  }

  private resetWorldCommon() {
    if (this.world) {
      this.world.free();
    }
    this.world = new RAPIER.World(GRAVITY);
    this.world.integrationParameters.numSolverIterations = 8;
    this.pieces.clear();
    this.bodyById.clear();
    this.idByCollider.clear();
    this.undoStack = [];
    this.activeRotations.clear();
    this.totalPops = 0;
    this.accumulator = 0;
    this.goatBody = null;
    this.goatColliderHandle = null;
    this.goatStatus = 'stranded';
    this.safeRestTimer = 0;
    this.graceTimer = 0.7;
    this.goatPeakSpeed = 0;
    this.treasureBody = null;
    this.treasureColliderHandle = null;
    this.treasureFound = false;
    this.hasTreasure = false;
    this.safeZone = null;
    this.buildStaticArena();
  }

  private spawnPieceSpecs(specs: SpawnSpec[]) {
    for (const s of specs) {
      const desc: PieceDescriptor = {
        id: s.id,
        material: s.material,
        seed: s.seed,
        halfExtents: s.halfExtents,
        radius: s.radius,
        length: s.length,
        shade: s.shade,
        pipeQuarterTurns: 0,
      };

      const q = this.eulerXYZToQuat(s.rotation[0], s.rotation[1], s.rotation[2]);
      const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(s.position[0], s.position[1], s.position[2])
        .setRotation(q)
        .setLinearDamping(s.material === 'log' ? 0.24 : 0.3)
        .setAngularDamping(s.material === 'log' ? 0.24 : 0.42)
        .setCanSleep(true);

      const body = this.world.createRigidBody(bodyDesc);
      let colliderDesc: RAPIER.ColliderDesc;

      if (s.material === 'log') {
        colliderDesc = RAPIER.ColliderDesc.cylinder(s.length / 2, s.radius)
          .setDensity(0.75)
          .setFriction(0.6)
          .setRestitution(0.12);
      } else if (s.material === 'brick') {
        colliderDesc = RAPIER.ColliderDesc.cuboid(
          s.halfExtents[0],
          s.halfExtents[1],
          s.halfExtents[2],
        )
          .setDensity(1.55)
          .setFriction(0.86)
          .setRestitution(0.05);
      } else if (s.material === 'stone') {
        const { geometry, hullVertices } = buildStoneGeometry(s.seed, s.radius);
        geometry.dispose();
        desc.stoneVertices = hullVertices;
        colliderDesc =
          RAPIER.ColliderDesc.convexHull(hullVertices) ??
          RAPIER.ColliderDesc.ball(s.radius * 0.9);
        colliderDesc
          .setDensity(2.25)
          .setFriction(0.74)
          .setRestitution(0.08);
      } else {
        colliderDesc = RAPIER.ColliderDesc.cylinder(s.length / 2, s.radius)
          .setDensity(1.9)
          .setFriction(0.72)
          .setRestitution(0.12);
      }

      colliderDesc.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS);
      colliderDesc.setContactForceEventThreshold(22);

      const collider = this.world.createCollider(colliderDesc, body);
      this.pieces.set(s.id, desc);
      this.bodyById.set(s.id, body);
      this.idByCollider.set(collider.handle, s.id);
    }
  }

  private settleWorld(steps = 110) {
    let maxMovingSpeed = 0;
    for (let i = 0; i < steps; i++) {
      this.world.step();
    }
    this.bodyById.forEach((body) => {
      const lv = body.linvel();
      const speed = Math.hypot(lv.x, lv.y, lv.z);
      if (speed > maxMovingSpeed) maxMovingSpeed = speed;
      if (speed < 0.4) {
        body.setLinvel({ x: 0, y: 0, z: 0 }, false);
        body.setAngvel({ x: 0, y: 0, z: 0 }, false);
        body.sleep();
      }
    });
    if (this.goatBody) {
      this.goatBody.setLinvel({ x: 0, y: 0, z: 0 }, false);
      this.goatBody.setAngvel({ x: 0, y: 0, z: 0 }, false);
      this.goatBody.sleep();
    }
    if (this.treasureBody) {
      this.treasureBody.setLinvel({ x: 0, y: 0, z: 0 }, false);
      this.treasureBody.setAngvel({ x: 0, y: 0, z: 0 }, false);
      this.treasureBody.sleep();
    }
    this.settleWarning = maxMovingSpeed > 1.3;
    this.clustersDirty = true;
  }

  loadFarmLevel(levelIdx: number): PieceDescriptor[] {
    const safeIdx = Math.max(0, Math.min(FARM_LEVELS.length - 1, levelIdx));
    this.mode = 'farm';
    this.levelIndex = safeIdx;
    this.activeFarmLevel = FARM_LEVELS[safeIdx];
    this.tools = {
      pitchfork: this.activeFarmLevel.startingTools?.pitchfork ?? 0,
      bull: this.activeFarmLevel.startingTools?.bull ?? 0,
    };

    this.resetWorldCommon();
    this.safeZone = { ...this.activeFarmLevel.safeZone };
    this.spawnPieceSpecs(this.activeFarmLevel.pieces);

    // Spawn hidden brass treasure chest inside the stack
    const [tx, ty, tz] = this.activeFarmLevel.treasureStart;
    const tBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(tx, ty, tz)
        .setLinearDamping(0.4)
        .setAngularDamping(0.6)
        .setCanSleep(true),
    );
    const tCol = RAPIER.ColliderDesc.cuboid(0.28, 0.2, 0.21)
      .setDensity(1.4)
      .setFriction(0.8)
      .setRestitution(0.1);
    const tc = this.world.createCollider(tCol, tBody);
    this.treasureBody = tBody;
    this.treasureColliderHandle = tc.handle;
    this.hasTreasure = true;

    // Spawn the stranded farm Goat with a stable wide base collider
    const [gx, gy, gz] = this.activeFarmLevel.goatStart;
    const gBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(gx, gy, gz)
        .setLinearDamping(0.35)
        .setAngularDamping(0.85)
        .setCanSleep(true),
    );
    const gCol = RAPIER.ColliderDesc.cuboid(0.31, 0.45, 0.42)
      .setDensity(1.1)
      .setFriction(0.92)
      .setRestitution(0.05)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
      .setContactForceEventThreshold(55);
    const gc = this.world.createCollider(gCol, gBody);
    this.goatBody = gBody;
    this.goatColliderHandle = gc.handle;

    // Settle stack gently before play begins (zero teleport overlaps)
    this.settleWorld(140);

    this.pendingEvents.push({
      type: 'reset',
      pieceCount: this.pieces.size,
      initialUnsettled: this.settleWarning,
    });

    return this.getPieceDescriptors();
  }

  loadPile(
    pieceCount: number,
    layout: PileLayout,
    seedOffset = 0,
  ): PieceDescriptor[] {
    this.mode = 'toy';
    this.currentPieceCount = pieceCount;
    this.currentLayout = layout;
    this.currentSeed = seedOffset;
    this.tools = { pitchfork: 0, bull: 0 };

    this.resetWorldCommon();
    const specs = generatePileLayout(pieceCount, layout, seedOffset);
    this.spawnPieceSpecs(specs);
    this.settleWorld(110);

    this.pendingEvents.push({
      type: 'reset',
      pieceCount: this.pieces.size,
      initialUnsettled: this.settleWarning,
    });

    return this.getPieceDescriptors();
  }

  restart(): PieceDescriptor[] {
    if (this.mode === 'farm') {
      return this.loadFarmLevel(this.levelIndex);
    }
    return this.loadPile(this.currentPieceCount, this.currentLayout, this.currentSeed);
  }

  private pushUndoSnapshot() {
    const worldSnapshot = this.world.takeSnapshot();
    const piecesCopy = new Map<number, PieceDescriptor>();
    this.pieces.forEach((p, id) => {
      piecesCopy.set(id, { ...p });
    });
    const bodyHandles = new Map<number, number>();
    this.bodyById.forEach((b, id) => bodyHandles.set(id, b.handle));
    const colliderHandles = new Map<number, number>();
    this.idByCollider.forEach((id, ch) => colliderHandles.set(ch, id));

    this.undoStack.push({
      worldSnapshot,
      pieces: piecesCopy,
      bodyHandles,
      colliderHandles,
      goatHandle: this.goatBody ? this.goatBody.handle : null,
      treasureHandle: this.treasureBody ? this.treasureBody.handle : null,
      totalPops: this.totalPops,
      tools: { ...this.tools },
      goatStatus: this.goatStatus,
      treasureFound: this.treasureFound,
      safeRestTimer: this.safeRestTimer,
    });
    if (this.undoStack.length > MAX_UNDO_SNAPSHOTS) {
      this.undoStack.shift();
    }
  }

  undo(): PieceDescriptor[] | null {
    const entry = this.undoStack.pop();
    if (!entry) return null;

    this.world.free();
    this.world = RAPIER.World.restoreSnapshot(entry.worldSnapshot);
    this.pieces = entry.pieces;
    this.bodyById.clear();
    entry.bodyHandles.forEach((handle, id) => {
      const b = this.world.getRigidBody(handle);
      if (b) this.bodyById.set(id, b);
    });
    this.idByCollider = entry.colliderHandles;
    this.goatBody =
      entry.goatHandle !== null ? this.world.getRigidBody(entry.goatHandle) ?? null : null;
    this.goatColliderHandle =
      this.goatBody && this.goatBody.numColliders() > 0
        ? this.goatBody.collider(0).handle
        : null;
    this.treasureBody =
      entry.treasureHandle !== null
        ? this.world.getRigidBody(entry.treasureHandle) ?? null
        : null;
    this.treasureColliderHandle =
      this.treasureBody && this.treasureBody.numColliders() > 0
        ? this.treasureBody.collider(0).handle
        : null;

    this.totalPops = entry.totalPops;
    this.tools = { ...entry.tools };
    this.goatStatus = entry.goatStatus;
    this.treasureFound = entry.treasureFound;
    this.safeRestTimer = entry.safeRestTimer;
    this.graceTimer = 0.5;
    this.goatPeakSpeed = 0;
    this.activeRotations.clear();
    this.clustersDirty = true;

    return this.getPieceDescriptors();
  }

  collectTreasure(): boolean {
    if (!this.treasureBody || this.treasureFound) return false;
    this.pushUndoSnapshot();
    const tp = this.treasureBody.translation();
    this.treasureFound = true;
    this.world.removeRigidBody(this.treasureBody);
    this.treasureBody = null;
    this.treasureColliderHandle = null;
    this.pendingEvents.push({
      type: 'treasure-found',
      position: [tp.x, tp.y, tp.z],
    });
    return true;
  }

  private rebuildClusters() {
    this.clusterCache = [];
    const activeIds = Array.from(this.pieces.keys());
    const adj = new Map<number, Set<number>>();
    for (const id of activeIds) adj.set(id, new Set());

    // Direct Rapier contact pairs
    for (const id of activeIds) {
      const desc = this.pieces.get(id);
      const body = this.bodyById.get(id);
      if (!desc || !body || desc.material === 'pipe') continue;
      for (let c = 0; c < body.numColliders(); c++) {
        const col = body.collider(c);
        this.world.contactPairsWith(col, (otherCol) => {
          const otherId = this.idByCollider.get(otherCol.handle);
          if (otherId === undefined || otherId === id) return;
          const otherDesc = this.pieces.get(otherId);
          if (otherDesc && otherDesc.material === desc.material) {
            adj.get(id)?.add(otherId);
            adj.get(otherId)?.add(id);
          }
        });
      }
    }

    // Tight fallback only when two same-material pieces are physically nearly kissing
    // (avoids merging distinct rows across visible gaps like brick front/rear walls)
    const n = activeIds.length;
    for (let i = 0; i < n; i++) {
      const idA = activeIds[i];
      const a = this.pieces.get(idA)!;
      if (a.material === 'pipe') continue;
      const bodyA = this.bodyById.get(idA)!;
      const pA = bodyA.translation();

      for (let j = i + 1; j < n; j++) {
        const idB = activeIds[j];
        const b = this.pieces.get(idB)!;
        if (b.material !== a.material) continue;
        if (adj.get(idA)?.has(idB)) continue;
        const bodyB = this.bodyById.get(idB)!;
        const pB = bodyB.translation();

        const dx = Math.abs(pA.x - pB.x);
        const dy = Math.abs(pA.y - pB.y);
        const dz = Math.abs(pA.z - pB.z);

        let touching = false;
        if (a.material === 'brick') {
          // Brick half-extents (0.46, 0.24, 0.34)
          touching =
            dx <= 0.92 + CLUSTER_PROXIMITY_PAD &&
            dy <= 0.48 + CLUSTER_PROXIMITY_PAD &&
            dz <= 0.68 + CLUSTER_PROXIMITY_PAD &&
            // Ensure at least two axes overlap tightly rather than diagonal air-gap
            ((dx < 0.72 && dz < 0.55) || (dy < 0.38 && dz < 0.55) || (dx < 0.72 && dy < 0.38));
        } else if (a.material === 'log') {
          // Logs sit side-by-side (diameter 0.64) — never merge across separate layers
          const distXZ = Math.hypot(dx, dz);
          touching = dy < 0.42 && distXZ <= 0.64 + CLUSTER_PROXIMITY_PAD + 0.08;
        } else {
          // Stones (radius ~0.35-0.42)
          const dist = Math.hypot(dx, dy, dz);
          touching = dist <= a.radius + b.radius + CLUSTER_PROXIMITY_PAD;
        }

        if (touching) {
          adj.get(idA)?.add(idB);
          adj.get(idB)?.add(idA);
        }
      }
    }

    const visited = new Set<number>();
    for (const startId of activeIds) {
      if (visited.has(startId)) continue;
      const desc = this.pieces.get(startId)!;
      if (desc.material === 'pipe') {
        visited.add(startId);
        continue;
      }
      const comp: number[] = [];
      const queue = [startId];
      visited.add(startId);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        comp.push(cur);
        adj.get(cur)?.forEach((nb) => {
          if (!visited.has(nb)) {
            visited.add(nb);
            queue.push(nb);
          }
        });
      }
      this.clusterCache.push({ ids: comp, material: desc.material });
    }

    this.clustersDirty = false;
  }

  inspectCluster(pieceId: number): ClusterInfo | null {
    const desc = this.pieces.get(pieceId);
    if (!desc) return null;

    if (desc.material === 'pipe') {
      return {
        hoveredId: pieceId,
        material: 'pipe',
        ids: [pieceId],
        size: 1,
        poppable: false,
        toolTier: 'none',
      };
    }

    if (this.clustersDirty) {
      this.rebuildClusters();
    }

    const found = this.clusterCache.find((c) => c.ids.includes(pieceId));
    const ids = found ? found.ids : [pieceId];
    const size = ids.length;
    const toolTier = size >= 5 ? 'big' : size === 4 ? 'small' : 'none';

    return {
      hoveredId: pieceId,
      material: desc.material,
      ids,
      size,
      poppable: size >= 3,
      toolTier,
    };
  }

  getClusterSummary(): { poppableClusters: number; bestClusterSize: number; stuck: boolean } {
    if (this.clustersDirty) {
      this.rebuildClusters();
    }
    let poppableClusters = 0;
    let bestClusterSize = 0;
    for (const c of this.clusterCache) {
      if (c.ids.length >= 3) poppableClusters++;
      if (c.ids.length > bestClusterSize) bestClusterSize = c.ids.length;
    }
    const hasTools = this.tools.pitchfork > 0 || this.tools.bull > 0;
    const stuck =
      this.goatStatus === 'stranded' &&
      this.pieces.size > 0 &&
      poppableClusters === 0 &&
      !hasTools;

    return { poppableClusters, bestClusterSize, stuck };
  }

  /**
   * Fires the Pitchfork tool on ANY single piece — flinging it outward and
   * letting everything resting on it settle smoothly!
   */
  usePitchfork(pieceId: number): boolean {
    if (this.tools.pitchfork <= 0) return false;
    const desc = this.pieces.get(pieceId);
    const body = this.bodyById.get(pieceId);
    if (!desc || !body) return false;

    this.pushUndoSnapshot();
    this.tools.pitchfork -= 1;

    const p = body.translation();
    const outX = p.x === 0 ? 1 : Math.sign(p.x);
    const dirX = outX * 0.72;
    const dirY = 0.62;
    const dirZ = 0.35;

    // Wake surrounding pile so columns drop cleanly
    this.wakeRadius(p.x, p.y, p.z, 3.2);
    if (this.goatBody) this.goatBody.wakeUp();
    if (this.treasureBody) this.treasureBody.wakeUp();

    // Remove the flung piece from physics cleanly (animated away in Three.js!)
    for (let i = 0; i < body.numColliders(); i++) {
      this.idByCollider.delete(body.collider(i).handle);
    }
    this.world.removeRigidBody(body);
    this.bodyById.delete(pieceId);
    this.pieces.delete(pieceId);
    this.totalPops += 1;
    this.clustersDirty = true;

    this.pendingEvents.push({
      type: 'tool-pitchfork',
      id: pieceId,
      material: desc.material,
      position: [p.x, p.y, p.z],
      direction: [dirX, dirY, dirZ],
    });
    return true;
  }

  /**
   * Fires the Bull tool across the horizontal X-lane containing targetPieceId,
   * charging straight through and smashing everything in its path!
   */
  useBull(targetPieceId: number): boolean {
    if (this.tools.bull <= 0) return false;
    const targetBody = this.bodyById.get(targetPieceId);
    if (!targetBody) return false;

    this.pushUndoSnapshot();
    this.tools.bull -= 1;

    const tp = targetBody.translation();
    const laneY = Math.max(0.25, tp.y);
    const laneZ = tp.z;
    const direction: 1 | -1 = tp.x >= 0 ? -1 : 1; // Charge across toward opposite side!

    const toClear: number[] = [];
    this.bodyById.forEach((b, id) => {
      const p = b.translation();
      const dy = Math.abs(p.y - laneY);
      const dz = Math.abs(p.z - laneZ);
      if (dy < 0.72 && dz < 0.95) {
        toClear.push(id);
      } else if (dy < 2.6 && dz < 2.1) {
        b.wakeUp();
        b.applyImpulse(
          {
            x: direction * 2.2 * Math.min(1.5, b.mass()),
            y: 1.8 * Math.min(1.5, b.mass()),
            z: (p.z - laneZ) * 1.1,
          },
          true,
        );
      }
    });

    const clearedPositions: Array<[number, number, number]> = [];
    for (const id of toClear) {
      const b = this.bodyById.get(id);
      if (!b) continue;
      const p = b.translation();
      clearedPositions.push([p.x, p.y, p.z]);
      for (let i = 0; i < b.numColliders(); i++) {
        this.idByCollider.delete(b.collider(i).handle);
      }
      this.world.removeRigidBody(b);
      this.bodyById.delete(id);
      this.pieces.delete(id);
    }

    if (this.goatBody) this.goatBody.wakeUp();
    if (this.treasureBody) this.treasureBody.wakeUp();
    this.totalPops += toClear.length;
    this.clustersDirty = true;

    this.pendingEvents.push({
      type: 'tool-bull',
      laneZ,
      laneY,
      direction,
      hitCount: toClear.length,
    });
    if (clearedPositions.length > 0) {
      this.pendingEvents.push({
        type: 'pop',
        material: 'brick',
        count: clearedPositions.length,
        toolTier: 'none',
        earnedTool: null,
        center: [0, laneY, laneZ],
        positions: clearedPositions,
      });
    }

    return true;
  }

  tapPiece(pieceId: number): boolean {
    if (this.goatStatus === 'hurt') return false;
    const desc = this.pieces.get(pieceId);
    const body = this.bodyById.get(pieceId);
    if (!desc || !body) return false;

    // Pipes rotate instead of popping
    if (desc.material === 'pipe') {
      this.pushUndoSnapshot();
      desc.pipeQuarterTurns = (desc.pipeQuarterTurns + 1) % 4;

      const cur = body.rotation();
      const half = Math.PI / 4;
      const dq = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
      const targetQuat = {
        x: dq.w * cur.x + dq.x * cur.w + dq.y * cur.z - dq.z * cur.y,
        y: dq.w * cur.y - dq.x * cur.z + dq.y * cur.w + dq.z * cur.x,
        z: dq.w * cur.z + dq.x * cur.y - dq.y * cur.x + dq.z * cur.w,
        w: dq.w * cur.w - dq.x * cur.x - dq.y * cur.y - dq.z * cur.z,
      };
      this.activeRotations.set(pieceId, {
        startQuat: { x: cur.x, y: cur.y, z: cur.z, w: cur.w },
        targetQuat,
        t: 0,
      });
      body.wakeUp();
      body.applyImpulse({ x: 0, y: 0.9, z: 0 }, true);
      const p = body.translation();
      this.wakeRadius(p.x, p.y, p.z, 2.2);
      this.clustersDirty = true;

      this.pendingEvents.push({
        type: 'pipe-rotate',
        id: pieceId,
        position: [p.x, p.y, p.z],
      });
      return true;
    }

    const cluster = this.inspectCluster(pieceId);
    if (!cluster || !cluster.poppable) {
      const p = body.translation();
      this.pendingEvents.push({
        type: 'invalid-tap',
        id: pieceId,
        material: desc.material,
        count: cluster ? cluster.size : 1,
        position: [p.x, p.y, p.z],
      });
      return false;
    }

    this.pushUndoSnapshot();

    const positions: Array<[number, number, number]> = [];
    let cx = 0;
    let cy = 0;
    let cz = 0;

    for (const id of cluster.ids) {
      const b = this.bodyById.get(id);
      if (!b) continue;
      const p = b.translation();
      positions.push([p.x, p.y, p.z]);
      cx += p.x;
      cy += p.y;
      cz += p.z;

      for (let i = 0; i < b.numColliders(); i++) {
        this.idByCollider.delete(b.collider(i).handle);
      }
      this.world.removeRigidBody(b);
      this.bodyById.delete(id);
      this.pieces.delete(id);
      this.activeRotations.delete(id);
    }

    const count = positions.length;
    if (count > 0) {
      cx /= count;
      cy /= count;
      cz /= count;
    }

    // Royal Match feel: popping 4 or 5+ EARNS an aimable tool in your tray!
    let earnedTool: ToolKind | null = null;
    if (this.mode === 'farm') {
      if (cluster.toolTier === 'big') {
        this.tools.bull += 1;
        earnedTool = 'bull';
      } else if (cluster.toolTier === 'small') {
        this.tools.pitchfork += 1;
        earnedTool = 'pitchfork';
      }
    }

    // Gentle local wake & shift so the goat & upper pile respond naturally without unfair launches
    const wakeDist = cluster.toolTier === 'big' ? 4.2 : 3.2;
    const blastStrength =
      this.mode === 'farm'
        ? cluster.toolTier === 'big'
          ? 2.8
          : cluster.toolTier === 'small'
            ? 1.9
            : 1.2
        : cluster.toolTier === 'big'
          ? 7.8
          : cluster.toolTier === 'small'
            ? 4.4
            : 1.8;

    this.bodyById.forEach((otherBody) => {
      const op = otherBody.translation();
      const dx = op.x - cx;
      const dy = op.y - cy;
      const dz = op.z - cz;
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= wakeDist || (Math.hypot(dx, dz) < 2.3 && dy > -0.2)) {
        otherBody.wakeUp();
      }
      if (dist < wakeDist * 0.72 && dist > 0.001) {
        const falloff = 1 - dist / (wakeDist * 0.72);
        const mag = falloff * blastStrength * Math.min(1.2, otherBody.mass() * 0.48);
        otherBody.applyImpulse(
          { x: (dx / dist) * mag, y: Math.max(0.25, dy / dist) * mag * 0.45, z: (dz / dist) * mag },
          true,
        );
      }
    });

    if (this.goatBody) this.goatBody.wakeUp();
    if (this.treasureBody) this.treasureBody.wakeUp();

    this.totalPops += count;
    this.clustersDirty = true;

    this.pendingEvents.push({
      type: 'pop',
      material: cluster.material,
      count,
      toolTier: cluster.toolTier,
      earnedTool,
      center: [cx, cy, cz],
      positions,
    });

    return true;
  }

  private wakeRadius(x: number, y: number, z: number, radius: number) {
    this.bodyById.forEach((b) => {
      const p = b.translation();
      if (Math.hypot(p.x - x, p.y - y, p.z - z) <= radius) {
        b.wakeUp();
      }
    });
  }

  step(deltaSec: number) {
    if (!this.initialized) return;
    const clamped = Math.min(deltaSec, 0.05);
    this.accumulator += clamped;
    if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - clamped);

    this.activeRotations.forEach((rot, id) => {
      const body = this.bodyById.get(id);
      if (!body) {
        this.activeRotations.delete(id);
        return;
      }
      rot.t = Math.min(1, rot.t + clamped * 5.2);
      const ease = 1 - Math.pow(1 - rot.t, 3);
      const qx = rot.startQuat.x + (rot.targetQuat.x - rot.startQuat.x) * ease;
      const qy = rot.startQuat.y + (rot.targetQuat.y - rot.startQuat.y) * ease;
      const qz = rot.startQuat.z + (rot.targetQuat.z - rot.startQuat.z) * ease;
      const qw = rot.startQuat.w + (rot.targetQuat.w - rot.startQuat.w) * ease;
      const len = Math.hypot(qx, qy, qz, qw) || 1;
      body.setRotation({ x: qx / len, y: qy / len, z: qz / len, w: qw / len }, true);
      if (rot.t >= 1) this.activeRotations.delete(id);
    });

    let stepped = false;
    while (this.accumulator >= FIXED_DT) {
      this.world.step(this.eventQueue);
      this.accumulator -= FIXED_DT;
      stepped = true;

      const nowMs = performance.now();
      this.eventQueue.drainContactForceEvents((ev) => {
        const mag = ev.totalForceMagnitude();
        const c1 = ev.collider1();
        const c2 = ev.collider2();

        // Check gentle impact foley
        if (nowMs - this.lastImpactEmitMs >= 80 && mag >= 42) {
          const id = this.idByCollider.get(c1) ?? this.idByCollider.get(c2);
          if (id !== undefined) {
            const desc = this.pieces.get(id);
            const body = this.bodyById.get(id);
            if (desc && body) {
              const p = body.translation();
              this.lastImpactEmitMs = nowMs;
              this.pendingEvents.push({
                type: 'impact',
                material: desc.material,
                intensity: Math.min(1, (mag - 35) / 140),
                position: [p.x, p.y, p.z],
              });
            }
          }
        }

        // Check if goat took a severe knock (only after settle grace period)
        if (
          this.mode === 'farm' &&
          this.goatStatus === 'stranded' &&
          this.graceTimer <= 0 &&
          this.goatColliderHandle !== null &&
          (c1 === this.goatColliderHandle || c2 === this.goatColliderHandle)
        ) {
          if (mag > 220 && this.goatPeakSpeed > 8.6) {
            const gp = this.goatBody!.translation();
            this.goatStatus = 'hurt';
            this.pendingEvents.push({
              type: 'goat-hurt',
              reason: 'impact',
              position: [gp.x, gp.y, gp.z],
            });
          }
        }
      });
    }

    if (stepped) {
      // Remove stray pieces falling below the world
      const fallen: number[] = [];
      this.bodyById.forEach((b, id) => {
        if (b.translation().y < -6.5) {
          fallen.push(id);
        } else if (!b.isSleeping()) {
          this.clustersDirty = true;
        }
      });
      for (const id of fallen) {
        const b = this.bodyById.get(id);
        if (b) {
          for (let i = 0; i < b.numColliders(); i++) {
            this.idByCollider.delete(b.collider(i).handle);
          }
          this.world.removeRigidBody(b);
        }
        this.bodyById.delete(id);
        this.pieces.delete(id);
        this.clustersDirty = true;
      }

      // Evaluate Farm rescue goal & goat state
      if (this.mode === 'farm' && this.goatBody && this.safeZone) {
        const gp = this.goatBody.translation();
        const gv = this.goatBody.linvel();
        const speed = Math.hypot(gv.x, gv.y, gv.z);
        if (speed > this.goatPeakSpeed) this.goatPeakSpeed = speed;
        if (speed < 1.2) this.goatPeakSpeed = Math.max(0, this.goatPeakSpeed - clamped * 8);

        if (this.goatStatus === 'stranded') {
          if (gp.y < -1.8) {
            this.goatStatus = 'hurt';
            this.pendingEvents.push({
              type: 'goat-hurt',
              reason: 'fall',
              position: [gp.x, gp.y, gp.z],
            });
          } else {
            const insideX = Math.abs(gp.x - this.safeZone.x) <= this.safeZone.width / 2;
            const insideZ = Math.abs(gp.z - this.safeZone.z) <= this.safeZone.depth / 2;
            const nearMat = gp.y <= 0.88 && gp.y >= -0.15;

            if (insideX && insideZ && nearMat && speed < 0.85) {
              this.safeRestTimer += clamped;
              if (this.safeRestTimer >= 0.45) {
                this.goatStatus = 'safe';
                this.pendingEvents.push({
                  type: 'goat-rescued',
                  position: [gp.x, gp.y, gp.z],
                });
              }
            } else {
              this.safeRestTimer = 0;
            }
          }
        }
      }

      // Auto-collect hidden treasure if knocked safely off the plinth or fully exposed & resting
      if (this.treasureBody && !this.treasureFound) {
        const tp = this.treasureBody.translation();
        if (tp.y < -1.2) {
          this.collectTreasure();
        }
      }
    }
  }

  readGoatTransform(): SpecialTransform {
    if (!this.goatBody) {
      return { x: 0, y: -10, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, visible: false };
    }
    const t = this.goatBody.translation();
    const r = this.goatBody.rotation();
    return { x: t.x, y: t.y, z: t.z, qx: r.x, qy: r.y, qz: r.z, qw: r.w, visible: true };
  }

  readTreasureTransform(): SpecialTransform {
    if (!this.treasureBody || this.treasureFound) {
      return { x: 0, y: -10, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, visible: false };
    }
    const t = this.treasureBody.translation();
    const r = this.treasureBody.rotation();
    return { x: t.x, y: t.y, z: t.z, qx: r.x, qy: r.y, qz: r.z, qw: r.w, visible: true };
  }

  readTransforms(): TransformBatch {
    const count = this.bodyById.size;
    if (count * STRIDE > this.batchBuffer.length) {
      this.batchBuffer = new Float32Array((count + 32) * STRIDE);
      this.sleepBuffer = new Uint8Array(count + 32);
    }

    let i = 0;
    this.bodyById.forEach((body, id) => {
      const t = body.translation();
      const r = body.rotation();
      const o = i * STRIDE;
      this.batchBuffer[o] = id;
      this.batchBuffer[o + 1] = t.x;
      this.batchBuffer[o + 2] = t.y;
      this.batchBuffer[o + 3] = t.z;
      this.batchBuffer[o + 4] = r.x;
      this.batchBuffer[o + 5] = r.y;
      this.batchBuffer[o + 6] = r.z;
      this.batchBuffer[o + 7] = r.w;
      this.sleepBuffer[i] = body.isSleeping() ? 1 : 0;
      i++;
    });

    return {
      count: i,
      data: this.batchBuffer,
      sleeping: this.sleepBuffer,
    };
  }

  getSleepingCount(): number {
    let sleeping = 0;
    this.bodyById.forEach((b) => {
      if (b.isSleeping()) sleeping++;
    });
    return sleeping;
  }

  dispose() {
    if (this.eventQueue) this.eventQueue.free();
    if (this.world) this.world.free();
    this.initialized = false;
  }
}
