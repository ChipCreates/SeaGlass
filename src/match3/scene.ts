import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MatchAudio } from './audio';
import { Match3Engine } from './engine';
import { createPieceVisualLibrary, type PieceVisualLibrary } from './pieceVisuals';
import type {
  BlastEffectEvent,
  Coord,
  DropItemKind,
  GoalProgress,
  MatchSettings,
  PieceKind,
  PowerUpKind,
  ResolutionWave,
} from './types';

export interface BoardSnapshot {
  levelIndex: number;
  levelTitle: string;
  goals: GoalProgress[];
  movesMade: number;
  maxCombo: number;
  score: number;
  undoDepth: number;
  won: boolean;
  currentCombo: number;
}

export interface Match3Callbacks {
  onReady?: () => void;
  onStateChange: (snapshot: BoardSnapshot) => void;
  onFeedback: (message: string | null) => void;
  onWebGLContextLost?: () => void;
}

const CELL_SIZE = 1.04;
const BOARD_Z_FRONT = 0.08;
const SLOT_DEPTH = -0.34;
const HINT_IDLE_SECONDS_L1 = 2.6;
const HINT_IDLE_SECONDS = 4.0;
const DRAG_THRESHOLD_PX = 14;
const PARTICLE_POOL_SIZE = 160;
const DEBRIS_COLORS: Record<PieceKind | DropItemKind | 'crate', number> = {
  log: 0x9b6437,
  brick: 0xd0533c,
  stone: 0x6c879e,
  hay: 0xe6b543,
  melon: 0x2f8756,
  goat: 0xf4ede0,
  treasure: 0xf2c23f,
  crate: 0xb9844e,
};

const POWER_LABEL: Record<PowerUpKind, string> = {
  row: 'Row Pitchfork',
  col: 'Column Pitchfork',
  bomb: 'Hay Bomb',
  bull: 'Bull Crest',
};

interface Particle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  scale: number;
  color: THREE.Color;
}

interface ActiveRocket {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface ActiveRing {
  mesh: THREE.Mesh;
  elapsed: number;
  duration: number;
  maxScale: number;
}

interface ActiveRescuePop {
  mesh: THREE.Group;
  start: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface ActiveBullRun {
  mesh: THREE.Group;
  y: number;
  elapsed: number;
  duration: number;
}

interface FallAnim {
  uid: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  elapsed: number;
  duration: number;
  landed: boolean;
}

interface SwapAnim {
  uidA: number;
  uidB: number;
  posA: THREE.Vector3;
  posB: THREE.Vector3;
  elapsed: number;
  duration: number;
  revert: boolean;
  onComplete?: () => void;
}

interface PopOutAnim {
  mesh: THREE.Group;
  elapsed: number;
  duration: number;
}

interface SpawnPopAnim {
  uid: number;
  elapsed: number;
  duration: number;
}

const _dummy = new THREE.Object3D();
const _v1 = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _boardPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -BOARD_Z_FRONT);

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(renderer)) {
        return true;
      }
    }
  } catch {
    // Ignore extension access errors
  }
  return false;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export class Match3Viewport {
  private container: HTMLElement;
  private callbacks: Match3Callbacks;
  private settings: MatchSettings;
  private engine = new Match3Engine();
  private audio = new MatchAudio();
  private visuals: PieceVisualLibrary;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private isSoftwareGl: boolean;

  private boardGroup = new THREE.Group();
  private boardFrameGroup = new THREE.Group();
  private itemGroup = new THREE.Group();
  private crateGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private backdropGroup = new THREE.Group();
  private exitChevrons: THREE.Mesh[] = [];

  private itemMeshes = new Map<number, THREE.Group>();
  private crateMeshes = new Map<string, THREE.Mesh>();
  private itemHome = new Map<number, { row: number; col: number }>();

  private selectRing: THREE.Mesh;
  private hoverHighlight: THREE.Mesh;
  private hintHighlights: [THREE.Mesh, THREE.Mesh];

  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];

  private raycaster = new THREE.Raycaster();
  private selected: Coord | null = null;
  private hoverCell: Coord | null = null;
  private dragStartCell: Coord | null = null;
  private dragStartScreen = { x: 0, y: 0 };
  private isDragging = false;
  private pointerParallax = { x: 0, y: 0 };

  private busy = false;
  private animQueue: Array<() => number> = [];
  private activeSwap: SwapAnim | null = null;
  private activeFalls: FallAnim[] = [];
  private activePopOuts: PopOutAnim[] = [];
  private activeSpawns: SpawnPopAnim[] = [];
  private activeRockets: ActiveRocket[] = [];
  private activeRings: ActiveRing[] = [];
  private activeRescues: ActiveRescuePop[] = [];
  private activeBull: ActiveBullRun | null = null;
  private squashMap = new Map<number, number>();
  private crateShakeMap = new Map<string, number>();
  private waveCooldown = 0;
  private pendingFinalize: { shuffled: boolean; won: boolean } | null = null;

  private hintPair: [Coord, Coord] | null = null;
  private idleSeconds = 0;
  private shakeIntensity = 0;
  private currentCombo = 0;

  private rafId = 0;
  private disposed = false;
  private lastTime = 0;
  private clockTime = 0;
  private baseCamPos = new THREE.Vector3(0, 0.4, 12.2);
  private feedbackTimer = 0;

  private sharedArrowGeo: THREE.ConeGeometry;
  private sharedRingGeo: THREE.TorusGeometry;
  private sharedRocketShaftGeo: THREE.CylinderGeometry;
  private sharedGlowMat: THREE.MeshStandardMaterial;
  private sharedRocketMat: THREE.MeshStandardMaterial;
  private sharedSteelMat: THREE.MeshStandardMaterial;

  private resizeObserver: ResizeObserver | null = null;
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onPointerCancelBound: (e: PointerEvent) => void;
  private onContextLostBound: (e: Event) => void;

  constructor(
    container: HTMLElement,
    initialSettings: MatchSettings,
    callbacks: Match3Callbacks,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.audio.setEnabled(this.settings.soundEnabled);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.isSoftwareGl = detectSoftwareWebGL(this.renderer.getContext());
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.userSelect = 'none';
    this.renderer.domElement.style.cursor = 'grab';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdce6ec);
    this.scene.fog = new THREE.Fog(0xdce6ec, 19, 44);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 90);
    this.camera.position.copy(this.baseCamPos);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    // Bright coastal farm daylight lighting
    const hemi = new THREE.HemisphereLight(0xf4f9fd, 0x908264, 0.92);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d8, 2.05);
    sun.position.set(7.5, 11, 10.5);
    sun.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 32;
      sun.shadow.camera.left = -7.5;
      sun.shadow.camera.right = 7.5;
      sun.shadow.camera.top = 7.5;
      sun.shadow.camera.bottom = -7.5;
      sun.shadow.bias = -0.0006;
    }
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0xb6d6ef, 0.55);
    rim.position.set(-7, 5, -6);
    this.scene.add(rim);

    this.visuals = createPieceVisualLibrary();

    // Shared FX geometries & materials
    this.sharedArrowGeo = new THREE.ConeGeometry(0.18, 0.44, 8);
    this.sharedRingGeo = new THREE.TorusGeometry(0.55, 0.075, 10, 28);
    this.sharedRocketShaftGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.72, 8);
    this.sharedGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffc84a,
      emissive: 0xff9b1f,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.92,
      roughness: 0.25,
    });
    this.sharedRocketMat = new THREE.MeshStandardMaterial({
      color: 0xf4c43f,
      emissive: 0xd98709,
      emissiveIntensity: 0.75,
      metalness: 0.75,
      roughness: 0.22,
    });
    this.sharedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xe6edf2,
      metalness: 0.92,
      roughness: 0.18,
    });

    // Selection & hint frames rendered cleanly around/in front of tile edges so they never hide behind pieces
    const ringOuter = CELL_SIZE * 0.48;
    const ringInner = CELL_SIZE * 0.4;
    const selectShape = new THREE.Shape();
    selectShape.moveTo(-ringOuter, -ringOuter);
    selectShape.lineTo(ringOuter, -ringOuter);
    selectShape.lineTo(ringOuter, ringOuter);
    selectShape.lineTo(-ringOuter, ringOuter);
    selectShape.closePath();
    const selectHole = new THREE.Path();
    selectHole.moveTo(-ringInner, -ringInner);
    selectHole.lineTo(-ringInner, ringInner);
    selectHole.lineTo(ringInner, ringInner);
    selectHole.lineTo(ringInner, -ringInner);
    selectHole.closePath();
    selectShape.holes.push(selectHole);
    const selectFrameGeo = new THREE.ShapeGeometry(selectShape);

    const selectMat = new THREE.MeshBasicMaterial({
      color: 0x1f5c4e,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    });
    this.selectRing = new THREE.Mesh(selectFrameGeo, selectMat);
    this.selectRing.renderOrder = 10;
    this.selectRing.visible = false;
    this.selectRing.position.z = BOARD_Z_FRONT + 0.5;
    this.boardGroup.add(this.selectRing);

    const hoverGeo = new THREE.PlaneGeometry(CELL_SIZE * 0.94, CELL_SIZE * 0.94);
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.hoverHighlight = new THREE.Mesh(hoverGeo, hoverMat);
    this.hoverHighlight.visible = false;
    this.hoverHighlight.position.z = -0.22;
    this.boardGroup.add(this.hoverHighlight);

    const hintMatA = new THREE.MeshBasicMaterial({
      color: 0xf5b935,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    });
    const hintMatB = new THREE.MeshBasicMaterial({
      color: 0xf5b935,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    });
    const hA = new THREE.Mesh(selectFrameGeo.clone(), hintMatA);
    const hB = new THREE.Mesh(selectFrameGeo.clone(), hintMatB);
    hA.renderOrder = 9;
    hB.renderOrder = 9;
    hA.visible = false;
    hB.visible = false;
    hA.position.z = BOARD_Z_FRONT + 0.48;
    hB.position.z = BOARD_Z_FRONT + 0.48;
    this.hintHighlights = [hA, hB];
    this.boardGroup.add(hA, hB);

    // Debris particle pool
    const pGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.08 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 0.6,
        pos: new THREE.Vector3(0, -50, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        scale: 1,
        color: new THREE.Color(0xffffff),
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.fxGroup.add(this.particleMesh);

    this.boardGroup.add(this.boardFrameGroup);
    this.boardGroup.add(this.crateGroup);
    this.boardGroup.add(this.itemGroup);
    this.boardGroup.add(this.fxGroup);
    this.scene.add(this.backdropGroup);
    this.scene.add(this.boardGroup);

    this.buildFarmBackdrop();

    this.onResizeBound = () => this.handleResize();
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onPointerCancelBound = (e) => this.handlePointerUp(e);
    this.onContextLostBound = (e) => {
      e.preventDefault();
      this.callbacks.onWebGLContextLost?.();
    };

    window.addEventListener('resize', this.onResizeBound);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerCancelBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);

    this.loadLevel(0);
    this.handleResize();
  }

  private buildFarmBackdrop() {
    // Wide sunlit meadow ground far beneath the board frame
    const grassGeo = new THREE.PlaneGeometry(80, 50);
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x8fa973,
      roughness: 0.96,
    });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -4.45, -4);
    grass.receiveShadow = true;
    this.backdropGroup.add(grass);

    // Subtle dirt path strip directly beneath the wooden board stand
    const dirtGeo = new THREE.PlaneGeometry(14, 7.5);
    const dirtMat = new THREE.MeshStandardMaterial({ color: 0xbda786, roughness: 0.95 });
    const dirt = new THREE.Mesh(dirtGeo, dirtMat);
    dirt.rotation.x = -Math.PI / 2;
    dirt.position.set(0, -4.42, 0.2);
    dirt.receiveShadow = true;
    this.backdropGroup.add(dirt);

    // Rustic split-rail fence behind the board for unmistakable farm setting
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x8d6b47, roughness: 0.9 });
    const postGeo = new THREE.BoxGeometry(0.28, 2.2, 0.28);
    const railGeo = new THREE.BoxGeometry(18, 0.16, 0.14);
    for (let x = -8; x <= 8; x += 2.66) {
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(x, -3.45, -4.8);
      this.backdropGroup.add(post);
    }
    const railTop = new THREE.Mesh(railGeo, fenceMat);
    railTop.position.set(0, -2.75, -4.7);
    const railLow = new THREE.Mesh(railGeo, fenceMat);
    railLow.position.set(0, -3.45, -4.7);
    this.backdropGroup.add(railTop, railLow);

    // Two gentle golden hay bale stacks flanking the board in soft background
    const baleMat = new THREE.MeshStandardMaterial({ color: 0xd9ad49, roughness: 0.94 });
    const baleGeo = new THREE.BoxGeometry(1.7, 1.0, 1.1);
    const addStack = (x: number, z: number, rotY: number) => {
      const b1 = new THREE.Mesh(baleGeo, baleMat);
      b1.position.set(x, -3.94, z);
      b1.rotation.y = rotY;
      b1.receiveShadow = true;
      const b2 = new THREE.Mesh(baleGeo, baleMat);
      b2.position.set(x + (x < 0 ? -0.3 : 0.3), -2.94, z - 0.1);
      b2.rotation.y = rotY + 0.16;
      b2.receiveShadow = true;
      this.backdropGroup.add(b1, b2);
    };
    addStack(-6.2, -2.2, 0.28);
    addStack(6.2, -2.4, -0.34);

    // Timber support legs anchoring the game board into the meadow
    const legGeo = new THREE.BoxGeometry(0.45, 1.6, 0.45);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x6b4222, roughness: 0.85 });
    for (const lx of [-2.8, 2.8]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, -4.15, -0.35);
      this.backdropGroup.add(leg);
    }
  }

  private cellToWorld(row: number, col: number): { x: number; y: number } {
    const level = this.engine.getLevel();
    const halfCols = (level.cols - 1) / 2;
    const halfRows = (level.rows - 1) / 2;
    return {
      x: (col - halfCols) * CELL_SIZE,
      y: (halfRows - row) * CELL_SIZE,
    };
  }

  private worldToCell(x: number, y: number): Coord | null {
    const level = this.engine.getLevel();
    const halfCols = (level.cols - 1) / 2;
    const halfRows = (level.rows - 1) / 2;
    const col = Math.round(x / CELL_SIZE + halfCols);
    const row = Math.round(halfRows - y / CELL_SIZE);
    if (row < 0 || row >= level.rows || col < 0 || col >= level.cols) {
      return null;
    }
    return { row, col };
  }

  private rebuildBoardFrame() {
    while (this.boardFrameGroup.children.length > 0) {
      const child = this.boardFrameGroup.children.pop()!;
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
    }
    this.exitChevrons = [];

    const level = this.engine.getLevel();
    const boardW = level.cols * CELL_SIZE;
    const boardH = level.rows * CELL_SIZE;
    const framePad = 0.42;

    // Outer barn-oak backplate
    const backGeo = new THREE.BoxGeometry(boardW + framePad * 2, boardH + framePad * 2, 0.42);
    const backMat = new THREE.MeshStandardMaterial({ color: 0x7b4e29, roughness: 0.8 });
    const back = new THREE.Mesh(backGeo, backMat);
    back.position.z = -0.58;
    back.receiveShadow = true;
    back.castShadow = true;
    this.boardFrameGroup.add(back);

    // Raised wooden side rails around the tray
    const railHGeo = new THREE.BoxGeometry(boardW + framePad * 2, 0.34, 0.56);
    const railVGeo = new THREE.BoxGeometry(0.34, boardH + 0.14, 0.56);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x623b1d, roughness: 0.78 });

    const topRail = new THREE.Mesh(railHGeo, railMat);
    topRail.position.set(0, boardH / 2 + 0.24, -0.22);
    topRail.castShadow = true;
    topRail.receiveShadow = true;

    const botRail = new THREE.Mesh(railHGeo, railMat);
    botRail.position.set(0, -boardH / 2 - 0.24, -0.22);
    botRail.castShadow = true;
    botRail.receiveShadow = true;

    const leftRail = new THREE.Mesh(railVGeo, railMat);
    leftRail.position.set(-boardW / 2 - 0.24, 0, -0.22);
    leftRail.castShadow = true;
    leftRail.receiveShadow = true;

    const rightRail = new THREE.Mesh(railVGeo, railMat);
    rightRail.position.set(boardW / 2 + 0.24, 0, -0.22);
    rightRail.castShadow = true;
    rightRail.receiveShadow = true;
    this.boardFrameGroup.add(topRail, botRail, leftRail, rightRail);

    // Subtle dark-iron corner brackets
    const capGeo = new THREE.BoxGeometry(0.46, 0.46, 0.6);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x353d44,
      metalness: 0.78,
      roughness: 0.36,
    });
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(
          sx * (boardW / 2 + 0.22),
          sy * (boardH / 2 + 0.22),
          -0.21,
        );
        this.boardFrameGroup.add(cap);
      }
    }

    // Warm alternating checkerboard wooden tray slots
    const tileLightMat = new THREE.MeshStandardMaterial({ color: 0xf1e7d5, roughness: 0.88 });
    const tileDarkMat = new THREE.MeshStandardMaterial({ color: 0xe3d5bc, roughness: 0.9 });
    const tileGeo = new THREE.BoxGeometry(CELL_SIZE - 0.055, CELL_SIZE - 0.055, 0.14);

    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const { x, y } = this.cellToWorld(r, c);
        const tile = new THREE.Mesh(
          tileGeo,
          (r + c) % 2 === 0 ? tileLightMat : tileDarkMat,
        );
        tile.position.set(x, y, SLOT_DEPTH);
        tile.receiveShadow = true;
        this.boardFrameGroup.add(tile);
      }
    }

    // Crisp green safety exit mats along bottom exitCols so rescue goal reads instantly
    const matGeo = new THREE.BoxGeometry(CELL_SIZE - 0.08, 0.34, 0.6);
    const exitMat = new THREE.MeshStandardMaterial({
      color: 0x2a885c,
      roughness: 0.52,
      emissive: 0x103b26,
      emissiveIntensity: 0.35,
    });
    const chevGeo = new THREE.ConeGeometry(0.18, 0.22, 3);
    const chevMat = new THREE.MeshStandardMaterial({
      color: 0xf8e08d,
      emissive: 0xd99e1c,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });

    for (const c of level.exitCols) {
      const { x, y } = this.cellToWorld(level.rows - 1, c);
      const pad = new THREE.Mesh(matGeo, exitMat);
      pad.position.set(x, y - CELL_SIZE * 0.66, -0.14);
      this.boardFrameGroup.add(pad);

      const chev = new THREE.Mesh(chevGeo, chevMat);
      chev.rotation.z = Math.PI;
      chev.position.set(x, y - CELL_SIZE * 0.62, 0.2);
      chev.userData.baseY = y - CELL_SIZE * 0.62;
      this.boardFrameGroup.add(chev);
      this.exitChevrons.push(chev);
    }
  }

  private clearActiveMeshes() {
    this.itemMeshes.forEach((g) => this.itemGroup.remove(g));
    this.itemMeshes.clear();
    this.crateMeshes.forEach((m) => this.crateGroup.remove(m));
    this.crateMeshes.clear();
    this.itemHome.clear();
    this.squashMap.clear();
    this.crateShakeMap.clear();
    this.activePopOuts.forEach((p) => this.fxGroup.remove(p.mesh));
    this.activePopOuts = [];
    this.activeRockets.forEach((r) => this.fxGroup.remove(r.mesh));
    this.activeRockets = [];
    this.activeRings.forEach((r) => this.fxGroup.remove(r.mesh));
    this.activeRings = [];
    this.activeRescues.forEach((r) => this.fxGroup.remove(r.mesh));
    this.activeRescues = [];
    if (this.activeBull) {
      this.fxGroup.remove(this.activeBull.mesh);
      this.activeBull = null;
    }
    this.activeSwap = null;
    this.activeFalls = [];
    this.activeSpawns = [];
    this.animQueue = [];
    this.pendingFinalize = null;
    this.busy = false;
    this.selected = null;
    this.hintPair = null;
    this.selectRing.visible = false;
    this.hintHighlights[0].visible = false;
    this.hintHighlights[1].visible = false;
  }

  private syncAllMeshesFromEngine() {
    this.itemMeshes.forEach((g) => this.itemGroup.remove(g));
    this.itemMeshes.clear();
    this.crateMeshes.forEach((m) => this.crateGroup.remove(m));
    this.crateMeshes.clear();
    this.itemHome.clear();

    const grid = this.engine.getGrid();
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        const { x, y } = this.cellToWorld(r, c);
        if (cell.crateHp > 0) {
          const crate = this.visuals.buildCrateMesh(cell.crateHp);
          crate.position.set(x, y, 0.04);
          this.crateGroup.add(crate);
          this.crateMeshes.set(`${r},${c}`, crate);
        }
        if (cell.item) {
          const mesh =
            cell.item.type === 'drop'
              ? this.visuals.buildDropItem(cell.item.kind)
              : this.visuals.buildPiece(cell.item.kind, cell.item.powerUp);
          mesh.position.set(x, y, BOARD_Z_FRONT);
          this.itemGroup.add(mesh);
          this.itemMeshes.set(cell.item.uid, mesh);
          this.itemHome.set(cell.item.uid, { row: r, col: c });
        }
      }
    }
  }

  private emitState() {
    this.callbacks.onStateChange({
      levelIndex: this.engine.getLevelIndex(),
      levelTitle: this.engine.getLevel().title,
      goals: this.engine.getGoals(),
      movesMade: this.engine.getMovesMade(),
      maxCombo: this.engine.getMaxCombo(),
      score: this.engine.getScore(),
      undoDepth: this.engine.getUndoDepth(),
      won: this.engine.isWon(),
      currentCombo: this.currentCombo,
    });
  }

  private postFeedback(msg: string, seconds = 1.9) {
    this.callbacks.onFeedback(msg);
    this.feedbackTimer = seconds;
  }

  loadLevel(index: number) {
    this.clearActiveMeshes();
    this.engine.loadLevel(index);
    this.currentCombo = 0;
    this.idleSeconds = 0;
    this.rebuildBoardFrame();
    this.syncAllMeshesFromEngine();
    this.emitState();
    this.callbacks.onFeedback(null);
    this.handleResize();
  }

  restart() {
    this.loadLevel(this.engine.getLevelIndex());
    this.postFeedback('Board reset', 1.4);
  }

  undo() {
    if (this.busy) return;
    if (!this.engine.undo()) return;
    this.clearActiveMeshes();
    this.currentCombo = 0;
    this.idleSeconds = 0;
    this.syncAllMeshesFromEngine();
    this.audio.playSwap();
    this.emitState();
    this.postFeedback('Undid last move', 1.4);
  }

  triggerHint() {
    if (this.busy || this.engine.isWon()) return;
    const hint = this.engine.findBestHint();
    if (!hint) return;
    this.hintPair = [hint.from, hint.to];
    this.idleSeconds = HINT_IDLE_SECONDS + 0.1;
    this.postFeedback('Try swapping the highlighted pair', 2.2);
  }

  updateSettings(next: MatchSettings) {
    this.settings = { ...next };
    this.audio.setEnabled(this.settings.soundEnabled);
    if (!this.settings.tiltCamera) {
      this.pointerParallax.x = 0;
      this.pointerParallax.y = 0;
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.28;
      p.pos.set(
        x + (Math.random() - 0.5) * 0.35,
        y + (Math.random() - 0.5) * 0.35,
        z + Math.random() * 0.25,
      );
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 3.1;
      p.vel.set(Math.cos(angle) * spd, Math.sin(angle) * spd + 2.2, 1.4 + Math.random() * 2.2);
      p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      p.rotVel.set(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
      );
      p.scale = 0.65 + Math.random() * 0.75;
      p.color.setHex(colorHex);
      spawned++;
    }
  }

  private spawnRocketPair(x: number, y: number, horizontal: boolean) {
    const level = this.engine.getLevel();
    const span = (horizontal ? level.cols : level.rows) * CELL_SIZE * 0.65;

    for (const dir of [-1, 1]) {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(this.sharedRocketShaftGeo, this.sharedSteelMat);
      const tip = new THREE.Mesh(this.sharedArrowGeo, this.sharedRocketMat);
      tip.position.y = 0.44;
      g.add(shaft, tip);

      if (horizontal) {
        g.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      } else {
        g.rotation.z = dir > 0 ? 0 : Math.PI;
      }
      g.position.set(x, y, BOARD_Z_FRONT + 0.52);
      this.fxGroup.add(g);

      this.activeRockets.push({
        mesh: g,
        start: new THREE.Vector3(x, y, BOARD_Z_FRONT + 0.52),
        end: new THREE.Vector3(
          horizontal ? x + dir * span : x,
          horizontal ? y : y + dir * span,
          BOARD_Z_FRONT + 0.52,
        ),
        elapsed: 0,
        duration: 0.28,
      });
    }
  }

  private spawnBlastRing(x: number, y: number, maxScale = 2.6) {
    const mat = this.sharedGlowMat.clone();
    const ring = new THREE.Mesh(this.sharedRingGeo, mat);
    ring.position.set(x, y, BOARD_Z_FRONT + 0.42);
    ring.scale.setScalar(0.3);
    this.fxGroup.add(ring);
    this.activeRings.push({ mesh: ring, elapsed: 0, duration: 0.36, maxScale });
  }

  private spawnBlastFx(blast: BlastEffectEvent) {
    const { x, y } = this.cellToWorld(blast.row, blast.col);
    if (blast.kind === 'row') {
      this.audio.playRocket();
      this.spawnRocketPair(x, y, true);
      if (this.settings.shakeEnabled) this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    } else if (blast.kind === 'col') {
      this.audio.playRocket();
      this.spawnRocketPair(x, y, false);
      if (this.settings.shakeEnabled) this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    } else if (blast.kind === 'cross') {
      this.audio.playRocket();
      this.audio.playBomb();
      this.spawnRocketPair(x, y, true);
      this.spawnRocketPair(x, y, false);
      this.spawnBlastRing(x, y, 3.4);
      if (this.settings.shakeEnabled) this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
    } else if (blast.kind === 'bomb') {
      this.audio.playBomb();
      this.spawnBlastRing(x, y, 2.75);
      this.spawnBurst(x, y, BOARD_Z_FRONT + 0.3, 0xffaa33, 18);
      if (this.settings.shakeEnabled) this.shakeIntensity = Math.max(this.shakeIntensity, 0.26);
    } else if (blast.kind === 'bull') {
      this.audio.playBull();
      this.spawnBlastRing(x, y, 3.6);
      if (!this.activeBull) {
        const bull = this.visuals.buildBullActor();
        bull.position.set(-6.5, y, BOARD_Z_FRONT + 0.65);
        this.fxGroup.add(bull);
        this.activeBull = { mesh: bull, y, elapsed: 0, duration: 0.56 };
      }
      if (this.settings.shakeEnabled) this.shakeIntensity = Math.max(this.shakeIntensity, 0.34);
    }
  }

  private queueMoveResult(waves: ResolutionWave[], shuffled: boolean, won: boolean) {
    this.pendingFinalize = { shuffled, won };

    for (const wave of waves) {
      this.animQueue.push(() => {
        this.currentCombo = wave.combo;

        // 1. Blast FX
        for (const blast of wave.blasts) {
          this.spawnBlastFx(blast);
        }

        // 2. Match / pop sound
        if (wave.cleared.length > 0 && wave.blasts.length === 0) {
          this.audio.playMatch(wave.combo, wave.cleared.length);
        }

        // 3. Feedback toast on combos / forged power-ups
        if (wave.powerUpsSpawned.length > 0) {
          this.audio.playPowerUpSpawn();
          const first = wave.powerUpsSpawned[0];
          this.postFeedback(`Earned ${POWER_LABEL[first.powerUp]}!`, 1.9);
        } else if (wave.combo >= 2) {
          this.postFeedback(`Combo x${wave.combo}!`, 1.5);
        }

        // 4. Clear matched meshes + debris particles
        for (const cl of wave.cleared) {
          if (cl.kind === 'crate') continue;
          const mesh = this.itemMeshes.get(cl.uid);
          if (mesh) {
            this.itemMeshes.delete(cl.uid);
            this.itemHome.delete(cl.uid);
            this.itemGroup.remove(mesh);
            this.fxGroup.add(mesh);
            this.activePopOuts.push({ mesh, elapsed: 0, duration: 0.16 });
            this.spawnBurst(
              mesh.position.x,
              mesh.position.y,
              BOARD_Z_FRONT + 0.18,
              DEBRIS_COLORS[cl.kind] ?? 0xffffff,
              7,
            );
          }
        }

        // 5. Crate cracks & shatters
        for (const cd of wave.cratesDamaged) {
          const key = `${cd.row},${cd.col}`;
          const mesh = this.crateMeshes.get(key);
          const { x, y } = this.cellToWorld(cd.row, cd.col);
          if (cd.remainingHp <= 0) {
            if (mesh) {
              this.crateGroup.remove(mesh);
              this.crateMeshes.delete(key);
            }
            this.spawnBurst(x, y, BOARD_Z_FRONT + 0.25, DEBRIS_COLORS.crate, 14);
          } else if (mesh) {
            mesh.material = this.visuals.crateMatCracked;
            this.crateShakeMap.set(key, 0.22);
            this.spawnBurst(x, y, BOARD_Z_FRONT + 0.25, DEBRIS_COLORS.crate, 6);
          }
        }

        // 6. Newly forged Power-Up meshes pop into place
        for (const sp of wave.powerUpsSpawned) {
          const mesh = this.visuals.buildPiece(sp.kind, sp.powerUp);
          const { x, y } = this.cellToWorld(sp.row, sp.col);
          mesh.position.set(x, y, BOARD_Z_FRONT);
          mesh.scale.setScalar(0.1);
          this.itemGroup.add(mesh);
          this.itemMeshes.set(sp.uid, mesh);
          this.itemHome.set(sp.uid, { row: sp.row, col: sp.col });
          this.activeSpawns.push({ uid: sp.uid, elapsed: 0, duration: 0.24 });
          this.spawnBurst(x, y, BOARD_Z_FRONT + 0.3, 0xf5c542, 10);
        }

        // 7. Rescued Goat / Treasure joyful exit jump!
        for (const res of wave.rescued) {
          this.audio.playRescue();
          const mesh = this.itemMeshes.get(res.uid);
          const { x, y } = this.cellToWorld(res.row, res.col);
          if (mesh) {
            this.itemMeshes.delete(res.uid);
            this.itemHome.delete(res.uid);
            this.itemGroup.remove(mesh);
            this.fxGroup.add(mesh);
            this.activeRescues.push({
              mesh,
              start: new THREE.Vector3(x, y, BOARD_Z_FRONT + 0.3),
              elapsed: 0,
              duration: 0.72,
            });
          }
          this.spawnBurst(x, y, BOARD_Z_FRONT + 0.4, 0xf5c542, 16);
          this.spawnBurst(x, y, BOARD_Z_FRONT + 0.4, 0x2f8f63, 12);
          this.postFeedback(
            res.kind === 'goat' ? 'Goat rescued!' : 'Treasure found!',
            2.2,
          );
        }

        // 8. Gravity drops & fresh top spawns
        const grid = this.engine.getGrid();
        let maxFallDuration = 0.16;
        for (const f of wave.falls) {
          const from = this.cellToWorld(f.fromRow, f.fromCol);
          const to = this.cellToWorld(f.toRow, f.toCol);
          let mesh = this.itemMeshes.get(f.uid);
          if (!mesh && f.isNew) {
            if (f.itemKind) {
              mesh = this.visuals.buildPiece(f.itemKind, null);
              mesh.position.set(from.x, from.y, BOARD_Z_FRONT);
              this.itemGroup.add(mesh);
              this.itemMeshes.set(f.uid, mesh);
            } else {
              const cell = grid[f.toRow][f.toCol];
              if (cell.item && cell.item.uid === f.uid) {
                mesh =
                  cell.item.type === 'drop'
                    ? this.visuals.buildDropItem(cell.item.kind)
                    : this.visuals.buildPiece(cell.item.kind, cell.item.powerUp);
                mesh.position.set(from.x, from.y, BOARD_Z_FRONT);
                this.itemGroup.add(mesh);
                this.itemMeshes.set(f.uid, mesh);
              }
            }
          }
          if (mesh) {
            this.itemHome.set(f.uid, { row: f.toRow, col: f.toCol });
            const dist = Math.hypot(to.x - from.x, to.y - from.y);
            const dur = Math.min(0.38, 0.14 + dist * 0.042);
            if (dur > maxFallDuration) maxFallDuration = dur;
            this.activeFalls.push({
              uid: f.uid,
              fromX: from.x,
              fromY: from.y,
              toX: to.x,
              toY: to.y,
              elapsed: 0,
              duration: dur,
              landed: false,
            });
          }
        }

        this.emitState();
        return maxFallDuration + 0.08;
      });
    }
  }

  private resetDraggedVisual(coord: Coord | null) {
    if (!coord) return;
    const item = this.engine.getGrid()[coord.row]?.[coord.col]?.item;
    if (!item) return;
    const mesh = this.itemMeshes.get(item.uid);
    if (!mesh) return;
    const home = this.cellToWorld(coord.row, coord.col);
    mesh.position.set(home.x, home.y, BOARD_Z_FRONT);
    mesh.scale.set(1, 1, 1);
  }

  private trySwap(from: Coord, to: Coord) {
    if (this.busy || this.engine.isWon()) return;
    this.resetDraggedVisual(from);
    this.resetDraggedVisual(to);
    const grid = this.engine.getGrid();
    const cellA = grid[from.row]?.[from.col];
    const cellB = grid[to.row]?.[to.col];
    if (!cellA || !cellB) return;
    if (cellA.crateHp > 0 || cellB.crateHp > 0) {
      this.audio.playInvalid();
      this.postFeedback('Match pieces next to crates to break them', 1.7);
      return;
    }
    if (!cellA.item || !cellB.item) {
      return;
    }

    this.selected = null;
    this.selectRing.visible = false;
    this.hintPair = null;
    this.idleSeconds = 0;

    const uidA = cellA.item.uid;
    const uidB = cellB.item.uid;
    const wA = this.cellToWorld(from.row, from.col);
    const wB = this.cellToWorld(to.row, to.col);
    const posA = new THREE.Vector3(wA.x, wA.y, BOARD_Z_FRONT);
    const posB = new THREE.Vector3(wB.x, wB.y, BOARD_Z_FRONT);

    const result = this.engine.attemptSwap(from, to);
    this.busy = true;

    if (!result.valid) {
      this.audio.playInvalid();
      this.postFeedback('No match there — try swapping 3 in a row', 1.6);
      this.activeSwap = {
        uidA,
        uidB,
        posA,
        posB,
        elapsed: 0,
        duration: 0.24,
        revert: true,
        onComplete: () => {
          this.busy = false;
        },
      };
      return;
    }

    this.audio.playSwap();
    this.activeSwap = {
      uidA,
      uidB,
      posA,
      posB,
      elapsed: 0,
      duration: 0.13,
      revert: false,
      onComplete: () => {
        // Keep internal mesh home coords aligned with swapped items before wave playback
        this.itemHome.set(uidA, { row: to.row, col: to.col });
        this.itemHome.set(uidB, { row: from.row, col: from.col });
        this.queueMoveResult(result.waves, result.shuffled, result.won);
      },
    };
  }

  private tryActivatePowerUp(coord: Coord) {
    if (this.busy || this.engine.isWon()) return;
    const result = this.engine.activatePowerUp(coord);
    if (!result.valid) return;
    this.selected = null;
    this.selectRing.visible = false;
    this.hintPair = null;
    this.idleSeconds = 0;
    this.busy = true;
    this.queueMoveResult(result.waves, result.shuffled, result.won);
  }

  private pickBoardCell(clientX: number, clientY: number): Coord | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hit = this.raycaster.ray.intersectPlane(_boardPlane, _hitPoint);
    if (!hit) return null;
    return this.worldToCell(_hitPoint.x, _hitPoint.y);
  }

  private handlePointerDown(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.busy || this.engine.isWon()) return;
    e.preventDefault();
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic events
    }

    const coord = this.pickBoardCell(e.clientX, e.clientY);
    if (!coord) {
      this.resetDraggedVisual(this.selected);
      this.selected = null;
      this.selectRing.visible = false;
      return;
    }

    const cell = this.engine.getGrid()[coord.row][coord.col];
    if (cell.crateHp > 0) {
      this.resetDraggedVisual(this.selected);
      this.selected = null;
      this.selectRing.visible = false;
      this.postFeedback('Match pieces next to crates to break them', 1.7);
      return;
    }
    if (!cell.item) {
      this.resetDraggedVisual(this.selected);
      this.selected = null;
      this.selectRing.visible = false;
      return;
    }

    this.idleSeconds = 0;
    this.dragStartCell = coord;
    this.dragStartScreen = { x: e.clientX, y: e.clientY };
    this.isDragging = true;
    this.renderer.domElement.style.cursor = 'grabbing';

    if (this.selected) {
      const dr = Math.abs(this.selected.row - coord.row);
      const dc = Math.abs(this.selected.col - coord.col);
      if (dr + dc === 1) {
        const from = this.selected;
        this.isDragging = false;
        this.dragStartCell = null;
        this.renderer.domElement.style.cursor = 'grab';
        this.trySwap(from, coord);
        return;
      }
      if (dr === 0 && dc === 0) {
        // Double-tap / tap-again on a power-up tile triggers it directly!
        if (cell.item.type === 'piece' && cell.item.powerUp) {
          this.isDragging = false;
          this.dragStartCell = null;
          this.renderer.domElement.style.cursor = 'grab';
          this.tryActivatePowerUp(coord);
          return;
        }
        return;
      }
      this.resetDraggedVisual(this.selected);
    }

    this.selected = coord;
    const w = this.cellToWorld(coord.row, coord.col);
    this.selectRing.position.set(w.x, w.y, BOARD_Z_FRONT + 0.5);
    this.selectRing.visible = true;
    this.audio.playSwap();
  }

  private handlePointerMove(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (this.settings.tiltCamera && rect.width > 0 && rect.height > 0) {
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      this.pointerParallax.x = THREE.MathUtils.clamp(nx, -1, 1) * 0.45;
      this.pointerParallax.y = THREE.MathUtils.clamp(-ny, -1, 1) * 0.28;
    }

    const coord = this.pickBoardCell(e.clientX, e.clientY);
    this.hoverCell = coord;

    if (!this.isDragging) {
      const hc = coord ? this.engine.getGrid()[coord.row]?.[coord.col] : null;
      this.renderer.domElement.style.cursor =
        hc && hc.crateHp === 0 && hc.item && !this.busy ? 'grab' : 'default';
      return;
    }

    // If mouse button was already released outside the frame, cleanly cancel drag
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      this.handlePointerUp(e);
      return;
    }

    if (this.dragStartCell && !this.busy && !this.engine.isWon()) {
      const dx = e.clientX - this.dragStartScreen.x;
      const dy = e.clientY - this.dragStartScreen.y;

      // Live physical drag feedback so the piece moves with your cursor/finger immediately
      const item = this.engine.getGrid()[this.dragStartCell.row]?.[this.dragStartCell.col]?.item;
      if (item) {
        const mesh = this.itemMeshes.get(item.uid);
        if (mesh) {
          const home = this.cellToWorld(this.dragStartCell.row, this.dragStartCell.col);
          const ox = THREE.MathUtils.clamp(dx / 42, -0.38, 0.38);
          const oy = THREE.MathUtils.clamp(-dy / 42, -0.38, 0.38);
          mesh.position.set(home.x + ox, home.y + oy, BOARD_Z_FRONT + 0.34);
          mesh.scale.setScalar(1.07);
        }
      }

      const crossedAdjacent =
        coord !== null &&
        Math.abs(coord.row - this.dragStartCell.row) +
          Math.abs(coord.col - this.dragStartCell.col) ===
          1;
      const passedThreshold = Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX;

      if (crossedAdjacent || passedThreshold) {
        let toRow = this.dragStartCell.row;
        let toCol = this.dragStartCell.col;
        if (crossedAdjacent && coord) {
          toRow = coord.row;
          toCol = coord.col;
        } else if (Math.abs(dx) > Math.abs(dy)) {
          toCol += dx > 0 ? 1 : -1;
        } else {
          toRow += dy > 0 ? 1 : -1;
        }
        const from = this.dragStartCell;
        this.isDragging = false;
        this.dragStartCell = null;
        this.renderer.domElement.style.cursor = 'grab';
        try {
          if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
            this.renderer.domElement.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release errors
        }
        if (this.engine.inBounds(toRow, toCol)) {
          this.trySwap(from, { row: toRow, col: toCol });
        } else {
          this.resetDraggedVisual(from);
        }
      }
    }
  }

  private handlePointerUp(e?: PointerEvent) {
    if (this.isDragging && this.dragStartCell) {
      this.resetDraggedVisual(this.dragStartCell);
    }
    if (e) {
      try {
        if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
          this.renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
    this.isDragging = false;
    this.dragStartCell = null;
    this.renderer.domElement.style.cursor = 'grab';
  }

  private handleResize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.renderer.setSize(w, h, false);

    // Frame the entire 7x7 board + timber frame + exit mats cleanly inside any viewport
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const targetH = 10.6;
    const targetW = 9.4;
    const distV = targetH / (2 * Math.tan(vFov / 2));
    const distH = targetW / (2 * Math.tan(vFov / 2) * this.camera.aspect);
    const dist = Math.max(distV, distH);
    this.baseCamPos.set(0, 0.35, dist);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, -0.1, 0);
    this.camera.updateProjectionMatrix();
  }

  private stepAnimations(dt: number) {
    this.clockTime += dt;

    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= dt;
      if (this.feedbackTimer <= 0) {
        this.callbacks.onFeedback(null);
      }
    }

    // Active swap animation
    if (this.activeSwap) {
      const s = this.activeSwap;
      s.elapsed += dt;
      const raw = Math.min(1, s.elapsed / s.duration);
      const t = s.revert
        ? Math.sin(raw * Math.PI) * 0.42
        : easeInOutQuad(raw);

      const mA = this.itemMeshes.get(s.uidA);
      const mB = this.itemMeshes.get(s.uidB);
      if (mA) {
        mA.position.lerpVectors(s.posA, s.posB, t);
        mA.position.z = BOARD_Z_FRONT + Math.sin(raw * Math.PI) * 0.25;
      }
      if (mB) {
        mB.position.lerpVectors(s.posB, s.posA, t);
        mB.position.z = BOARD_Z_FRONT - Math.sin(raw * Math.PI) * 0.08;
      }
      if (raw >= 1) {
        if (mA) {
          mA.position.copy(s.revert ? s.posA : s.posB);
        }
        if (mB) {
          mB.position.copy(s.revert ? s.posB : s.posA);
        }
        const cb = s.onComplete;
        this.activeSwap = null;
        cb?.();
      }
    }

    // Wave cooldown & sequential cascade execution
    if (this.waveCooldown > 0) {
      this.waveCooldown -= dt;
    } else if (!this.activeSwap && this.animQueue.length > 0) {
      const fn = this.animQueue.shift()!;
      try {
        this.waveCooldown = fn();
      } catch (err) {
        console.error('Match3 wave playback error:', err);
        this.animQueue = [];
        this.waveCooldown = 0;
        this.syncAllMeshesFromEngine();
        this.busy = false;
        this.pendingFinalize = null;
      }
    } else if (
      !this.activeSwap &&
      this.animQueue.length === 0 &&
      this.pendingFinalize
    ) {
      const fin = this.pendingFinalize;
      this.pendingFinalize = null;
      this.currentCombo = 0;

      // Sync clean final mesh state after cascades (handles auto-shuffles too!)
      if (fin.shuffled) {
        this.syncAllMeshesFromEngine();
        this.postFeedback('No matches left — shuffled board!', 2.2);
      } else {
        this.syncAllMeshesFromEngine();
      }

      if (fin.won) {
        this.audio.playRescue();
      }
      this.busy = false;
      this.emitState();
    }

    // Falls with bounce & squash-and-stretch
    for (let i = this.activeFalls.length - 1; i >= 0; i--) {
      const f = this.activeFalls[i];
      f.elapsed += dt;
      const raw = Math.min(1, f.elapsed / f.duration);
      const t = raw * raw; // gravity accel
      const m = this.itemMeshes.get(f.uid);
      if (m) {
        m.position.x = THREE.MathUtils.lerp(f.fromX, f.toX, raw);
        m.position.y = THREE.MathUtils.lerp(f.fromY, f.toY, t);
        m.position.z = BOARD_Z_FRONT;
      }
      if (raw >= 1) {
        if (m) {
          m.position.set(f.toX, f.toY, BOARD_Z_FRONT);
        }
        this.squashMap.set(f.uid, 0.22);
        this.activeFalls.splice(i, 1);
      }
    }

    // Landing squash-and-stretch decay
    this.squashMap.forEach((timer, uid) => {
      const next = timer - dt;
      const m = this.itemMeshes.get(uid);
      if (next <= 0 || !m) {
        if (m) m.scale.set(1, 1, 1);
        this.squashMap.delete(uid);
      } else {
        const s = Math.sin((next / 0.22) * Math.PI) * 0.16;
        m.scale.set(1 + s, 1 - s * 0.9, 1 + s * 0.4);
        this.squashMap.set(uid, next);
      }
    });

    // Newly spawned power-up elastic pop-in
    for (let i = this.activeSpawns.length - 1; i >= 0; i--) {
      const sp = this.activeSpawns[i];
      sp.elapsed += dt;
      const raw = Math.min(1, sp.elapsed / sp.duration);
      const m = this.itemMeshes.get(sp.uid);
      if (m) {
        m.scale.setScalar(Math.max(0.1, easeOutBack(raw)));
      }
      if (raw >= 1) {
        if (m) m.scale.setScalar(1);
        this.activeSpawns.splice(i, 1);
      }
    }

    // Pop-outs for cleared items
    for (let i = this.activePopOuts.length - 1; i >= 0; i--) {
      const p = this.activePopOuts[i];
      p.elapsed += dt;
      const raw = Math.min(1, p.elapsed / p.duration);
      p.mesh.scale.setScalar(Math.max(0.01, 1 - raw * 0.95));
      p.mesh.rotation.z += dt * 7;
      if (raw >= 1) {
        this.fxGroup.remove(p.mesh);
        this.activePopOuts.splice(i, 1);
      }
    }

    // Damaged crate shudder
    this.crateShakeMap.forEach((timer, key) => {
      const next = timer - dt;
      const mesh = this.crateMeshes.get(key);
      const [r, c] = key.split(',').map(Number);
      const { x, y } = this.cellToWorld(r, c);
      if (next <= 0 || !mesh) {
        if (mesh) mesh.position.set(x, y, 0.04);
        this.crateShakeMap.delete(key);
      } else {
        mesh.position.set(
          x + Math.sin(next * 70) * 0.06,
          y + Math.cos(next * 55) * 0.04,
          0.04,
        );
        this.crateShakeMap.set(key, next);
      }
    });

    // Pitchfork rocket streaks
    for (let i = this.activeRockets.length - 1; i >= 0; i--) {
      const rk = this.activeRockets[i];
      rk.elapsed += dt;
      const raw = Math.min(1, rk.elapsed / rk.duration);
      rk.mesh.position.lerpVectors(rk.start, rk.end, raw);
      if (Math.random() < 0.7) {
        this.spawnBurst(rk.mesh.position.x, rk.mesh.position.y, rk.mesh.position.z, 0xf6c343, 1);
      }
      if (raw >= 1) {
        this.fxGroup.remove(rk.mesh);
        this.activeRockets.splice(i, 1);
      }
    }

    // Bomb expanding rings
    for (let i = this.activeRings.length - 1; i >= 0; i--) {
      const rg = this.activeRings[i];
      rg.elapsed += dt;
      const raw = Math.min(1, rg.elapsed / rg.duration);
      rg.mesh.scale.setScalar(0.3 + raw * rg.maxScale);
      const mat = rg.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = (1 - raw) * 0.9;
      if (raw >= 1) {
        this.fxGroup.remove(rg.mesh);
        mat.dispose();
        this.activeRings.splice(i, 1);
      }
    }

    // Charging 3D Bull actor
    if (this.activeBull) {
      const b = this.activeBull;
      b.elapsed += dt;
      const raw = Math.min(1, b.elapsed / b.duration);
      const x = THREE.MathUtils.lerp(-6.6, 6.6, raw);
      b.mesh.position.set(x, b.y + Math.abs(Math.sin(raw * Math.PI * 8)) * 0.16, BOARD_Z_FRONT + 0.7);
      b.mesh.rotation.z = Math.sin(raw * Math.PI * 8) * 0.08;
      if (Math.random() < 0.65) {
        this.spawnBurst(x - 0.5, b.y - 0.25, BOARD_Z_FRONT + 0.5, 0xcab087, 1);
      }
      if (raw >= 1) {
        this.fxGroup.remove(b.mesh);
        this.activeBull = null;
      }
    }

    // Rescued Goat / Treasure hop arc
    for (let i = this.activeRescues.length - 1; i >= 0; i--) {
      const res = this.activeRescues[i];
      res.elapsed += dt;
      const raw = Math.min(1, res.elapsed / res.duration);
      res.mesh.position.set(
        res.start.x,
        res.start.y + Math.sin(raw * Math.PI) * 1.4 - raw * 1.6,
        res.start.z + raw * 2.2,
      );
      res.mesh.scale.setScalar(1 + Math.sin(raw * Math.PI) * 0.45);
      res.mesh.rotation.y = raw * Math.PI * 2;
      if (raw >= 1) {
        this.fxGroup.remove(res.mesh);
        this.activeRescues.splice(i, 1);
      }
    }

    // Debris particle simulation
    let anyParticle = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticle = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += p.rotVel.x * dt;
      p.rot.y += p.rotVel.y * dt;
      p.rot.z += p.rotVel.z * dt;
      const fade = 1 - p.life / p.maxLife;
      _dummy.position.copy(p.pos);
      _dummy.rotation.copy(p.rot);
      _dummy.scale.setScalar(p.scale * fade);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyParticle) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }

    // Animate bottom green safety exit chevrons
    for (let i = 0; i < this.exitChevrons.length; i++) {
      const c = this.exitChevrons[i];
      c.position.y = (c.userData.baseY as number) - Math.sin(this.clockTime * 3.8 + i * 0.45) * 0.06;
    }

    // Hover highlight
    if (this.hoverCell && !this.busy && !this.engine.isWon()) {
      const hc = this.engine.getGrid()[this.hoverCell.row]?.[this.hoverCell.col];
      if (hc && hc.crateHp === 0 && hc.item) {
        const w = this.cellToWorld(this.hoverCell.row, this.hoverCell.col);
        this.hoverHighlight.position.set(w.x, w.y, -0.22);
        this.hoverHighlight.visible = true;
      } else {
        this.hoverHighlight.visible = false;
      }
    } else {
      this.hoverHighlight.visible = false;
    }

    // Selection ring gentle pulse
    if (this.selectRing.visible) {
      this.selectRing.scale.setScalar(1.0 + Math.sin(this.clockTime * 6) * 0.04);
    }

    // Idle hint detection & gentle wiggle
    if (!this.busy && !this.engine.isWon()) {
      this.idleSeconds += dt;
      const hintDelay =
        this.engine.getLevelIndex() === 0 ? HINT_IDLE_SECONDS_L1 : HINT_IDLE_SECONDS;
      if (this.idleSeconds >= hintDelay && !this.hintPair) {
        const best = this.engine.findBestHint();
        if (best) this.hintPair = [best.from, best.to];
      }
    }

    if (this.hintPair && !this.busy && !this.engine.isWon()) {
      const pulse = 0.55 + Math.abs(Math.sin(this.clockTime * 4.2)) * 0.4;
      for (let i = 0; i < 2; i++) {
        const c = this.hintPair[i];
        const w = this.cellToWorld(c.row, c.col);
        this.hintHighlights[i].position.set(w.x, w.y, BOARD_Z_FRONT + 0.48);
        this.hintHighlights[i].scale.setScalar(1.0 + Math.sin(this.clockTime * 4.2) * 0.035);
        this.hintHighlights[i].visible = true;
        (this.hintHighlights[i].material as THREE.MeshBasicMaterial).opacity = pulse;

        const item = this.engine.getGrid()[c.row]?.[c.col]?.item;
        if (item) {
          const m = this.itemMeshes.get(item.uid);
          if (m) m.rotation.z = Math.sin(this.clockTime * 8) * 0.14;
        }
      }
    } else {
      this.hintHighlights[0].visible = false;
      this.hintHighlights[1].visible = false;
      // Ensure non-animating items rest upright
      this.itemMeshes.forEach((m) => {
        if (Math.abs(m.rotation.z) > 0.001) {
          m.rotation.z = THREE.MathUtils.damp(m.rotation.z, 0, 12, dt);
        }
      });
    }

    // Gentle camera parallax + blast shake
    const targetX = this.baseCamPos.x + (this.settings.tiltCamera ? this.pointerParallax.x : 0);
    const targetY = this.baseCamPos.y + (this.settings.tiltCamera ? this.pointerParallax.y : 0);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 5, dt);
    this.camera.position.z = this.baseCamPos.z;

    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.45);
    }
    _v1.set(0, -0.1, 0);
    this.camera.lookAt(_v1);
  }

  private scheduleNextFrame(fn: FrameRequestCallback) {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.rafId = window.setTimeout(() => fn(performance.now()), 33) as unknown as number;
    } else {
      this.rafId = requestAnimationFrame(fn);
    }
  }

  start() {
    this.lastTime = performance.now();
    this.callbacks.onReady?.();

    const tick = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.stepAnimations(dt);
      this.renderer.render(this.scene, this.camera);
      this.scheduleNextFrame(tick);
    };
    this.scheduleNextFrame(tick);
  }

  dispose() {
    this.disposed = true;
    if (this.isSoftwareGl) window.clearTimeout(this.rafId);
    else cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this.onResizeBound);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerCancelBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);

    this.clearActiveMeshes();
    this.visuals.dispose();
    this.audio.dispose();

    this.sharedArrowGeo.dispose();
    this.sharedRingGeo.dispose();
    this.sharedRocketShaftGeo.dispose();
    this.sharedGlowMat.dispose();
    this.sharedRocketMat.dispose();
    this.sharedSteelMat.dispose();
    this.selectRing.geometry.dispose();
    (this.selectRing.material as THREE.Material).dispose();
    this.hoverHighlight.geometry.dispose();
    (this.hoverHighlight.material as THREE.Material).dispose();
    this.hintHighlights.forEach((h) => {
      h.geometry.dispose();
      (h.material as THREE.Material).dispose();
    });
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();

    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
