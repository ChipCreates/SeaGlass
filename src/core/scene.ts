import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ToyAudio } from './audio';
import {
  buildBullVisual,
  buildFarmPerimeterProps,
  buildGoatVisual,
  buildPitchforkVisual,
  buildSafetyMatVisual,
  buildTreasureChestVisual,
  type GoatVisual,
  type TreasureVisual,
} from './farmProps';
import {
  buildPieceVisual,
  createSharedPieceGeometries,
  type PieceVisual,
  type SharedPieceGeometries,
} from './geometries';
import { createMaterialLibrary, type MaterialLibrary } from './materials';
import { TumblePhysicsCore } from './physicsCore';
import type {
  ClusterInfo,
  GameMode,
  GraphicsQuality,
  PieceDescriptor,
  PieceMaterial,
  PileLayout,
  ResolvedQuality,
  ToolKind,
  ToySettings,
  ToyStats,
} from './types';

// Module-scoped scratch math objects — zero per-frame allocations in tick()
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _pointerNdc = new THREE.Vector2();

interface DebrisParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  scale: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface FlungPieceAnim {
  visual: PieceVisual;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface BullChargeAnim {
  active: boolean;
  laneY: number;
  laneZ: number;
  direction: 1 | -1;
  progress: number;
}

interface PitchforkAnim {
  active: boolean;
  origin: THREE.Vector3;
  progress: number;
}

export interface ViewportCallbacks {
  onReady: () => void;
  onStats: (stats: ToyStats) => void;
  onHoverCluster: (cluster: ClusterInfo | null) => void;
  onHoverTreasure: (hovered: boolean) => void;
  onFeedback: (message: string | null) => void;
  onLevelComplete: (levelIndex: number, treasureFound: boolean) => void;
  onTreasureFound: (levelIndex: number) => void;
  onWebGLContextLost: (lost: boolean) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class TumbleViewport {
  private container: HTMLElement;
  private callbacks: ViewportCallbacks;
  private core: TumblePhysicsCore;
  private audio: ToyAudio;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private keyLight!: THREE.DirectionalLight;
  private materials!: MaterialLibrary;
  private sharedGeos!: SharedPieceGeometries;

  // Farm rescue visual props
  private goatVisual!: GoatVisual;
  private treasureVisual!: TreasureVisual;
  private safetyMat!: { group: THREE.Group; dispose: () => void };
  private farmPerimeter!: { group: THREE.Group; dispose: () => void };
  private bullVisual!: { group: THREE.Group; dispose: () => void };
  private pitchforkVisual!: { group: THREE.Group; dispose: () => void };
  private lanePreviewMesh!: THREE.Mesh;

  private isSoftwareGl = false;
  private resolvedQuality: ResolvedQuality = 'medium';
  private settings: ToySettings;

  private pieceVisuals = new Map<number, PieceVisual>();
  private pickableMeshes: THREE.Object3D[] = [];
  private raycaster = new THREE.Raycaster();
  private hoveredCluster: ClusterInfo | null = null;
  private hoveredPieceId: number | null = null;
  private hoveredLaneIds: number[] = [];
  private armedTool: ToolKind | null = null;

  // Animations
  private flungPieces: FlungPieceAnim[] = [];
  private bullAnim: BullChargeAnim = {
    active: false,
    laneY: 0,
    laneZ: 0,
    direction: 1,
    progress: 0,
  };
  private pitchforkAnim: PitchforkAnim = {
    active: false,
    origin: new THREE.Vector3(),
    progress: 0,
  };
  private goatHopPhase = 0;
  private goatTime = 0;

  // Debris pool
  private debrisPool: DebrisParticle[] = [];
  private debrisMesh!: THREE.InstancedMesh;
  private maxDebris = 200;
  private rings: ShockwaveRing[] = [];

  // Camera shake
  private shakeIntensity = 0;
  private shakeOffset = new THREE.Vector3();
  private lastShakeApplied = new THREE.Vector3();

  // Pointer tap vs orbit
  private pointerDown = false;
  private pointerId = -1;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerDownAt = 0;
  private lastMoveRaycast = 0;

  // Loop & state
  private frameId = 0;
  private isDisposed = false;
  private lastFrameTime = performance.now();
  private fpsSamples: number[] = [];
  private lastStatsPush = 0;
  private feedbackTimer = 0;

  private pieceCount = 40;
  private layout: PileLayout = 'mixed';
  private seedOffset = 0;

  constructor(
    container: HTMLElement,
    initialSettings: ToySettings,
    callbacks: ViewportCallbacks,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.core = new TumblePhysicsCore();
    this.audio = new ToyAudio();
    this.audio.setEnabled(initialSettings.soundEnabled);
  }

  async start(): Promise<void> {
    this.isSoftwareGl = detectSoftwareGl();
    this.resolvedQuality = this.resolveQuality(this.settings.graphicsQuality);

    this.initRenderer();
    this.initScene();
    this.initEnvironment();
    this.initArena();
    this.initFarmProps();
    this.initDebris();
    this.initControls();
    this.bindEvents();

    await this.core.init();
    if (this.isDisposed) return;

    // Launch directly into Farm Level 1: High Perch!
    this.loadFarmLevel(0);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.callbacks.onReady();
    this.pushStats(true);

    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
  }

  private resolveQuality(setting: GraphicsQuality): ResolvedQuality {
    if (setting !== 'auto') return setting;
    if (this.isSoftwareGl) return 'low';
    const dpr = window.devicePixelRatio || 1;
    const isSmall = Math.min(window.innerWidth, window.innerHeight) <= 720;
    const cores = navigator.hardwareConcurrency || 4;
    if (cores <= 4 || (isSmall && dpr <= 1.5)) return 'low';
    if (cores >= 8 && dpr >= 1.5) return 'high';
    return 'medium';
  }

  private initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.resolvedQuality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.applyQualityToRenderer();

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.container.appendChild(this.renderer.domElement);
  }

  private applyQualityToRenderer() {
    const q = this.resolvedQuality;
    const maxDpr = q === 'high' ? 2 : q === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && q !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    if (this.keyLight) {
      this.keyLight.castShadow = !this.isSoftwareGl && q !== 'low';
      const shadowSize = q === 'high' ? 2048 : 1024;
      if (this.keyLight.shadow.mapSize.x !== shadowSize) {
        this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
    }
  }

  private initScene() {
    this.scene = new THREE.Scene();
    const horizon = 0xdce6ec;
    this.scene.background = new THREE.Color(horizon);
    this.scene.fog = new THREE.Fog(horizon, 25, 64);

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 120);
    this.camera.position.set(6.8, 5.8, 10.6);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.materials = createMaterialLibrary(maxAniso);
    this.sharedGeos = createSharedPieceGeometries();
  }

  private initEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 2.15);
    this.keyLight.position.set(10, 16, 9);
    this.keyLight.castShadow = !this.isSoftwareGl && this.resolvedQuality !== 'low';
    this.keyLight.shadow.mapSize.set(
      this.resolvedQuality === 'high' ? 2048 : 1024,
      this.resolvedQuality === 'high' ? 2048 : 1024,
    );
    const d = 9.8;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 42;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    const hemi = new THREE.HemisphereLight(0xd4e8f8, 0x8e866d, 0.96);
    this.scene.add(hemi);

    const rim = new THREE.DirectionalLight(0xc2dcf2, 0.7);
    rim.position.set(-10, 7, -11);
    this.scene.add(rim);
  }

  private initArena() {
    // Wide natural meadow-tinted ground stretching to horizon fog
    const groundGeo = new THREE.CircleGeometry(70, 48);
    groundGeo.rotateX(-Math.PI / 2);
    this.materials.yardGround.color.setHex(0xc4cfc4);
    const ground = new THREE.Mesh(groundGeo, this.materials.yardGround);
    ground.position.y = -0.72;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const shadowGeo = new THREE.PlaneGeometry(13.6, 10.6);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowPlane = new THREE.Mesh(shadowGeo, this.materials.contactShadow);
    shadowPlane.position.y = -0.695;
    this.scene.add(shadowPlane);

    // Main plinth top flush at y = 0
    const plinthGeo = new THREE.BoxGeometry(9.2, 0.7, 6.8);
    const plinthMats = [
      this.materials.plinthSide,
      this.materials.plinthSide,
      this.materials.plinthTop,
      this.materials.plinthSide,
      this.materials.plinthSide,
      this.materials.plinthSide,
    ];
    const plinth = new THREE.Mesh(plinthGeo, plinthMats);
    plinth.position.y = -0.35;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    this.scene.add(plinth);

    const frontBackGeo = new THREE.BoxGeometry(9.0, 0.28, 0.24);
    const leftRightGeo = new THREE.BoxGeometry(0.24, 0.28, 6.4);

    const curbFront = new THREE.Mesh(frontBackGeo, this.materials.timberCurb);
    curbFront.position.set(0, 0.14, 3.28);
    curbFront.castShadow = true;
    curbFront.receiveShadow = true;
    this.scene.add(curbFront);

    const curbBack = new THREE.Mesh(frontBackGeo, this.materials.timberCurb);
    curbBack.position.set(0, 0.14, -3.28);
    curbBack.castShadow = true;
    curbBack.receiveShadow = true;
    this.scene.add(curbBack);

    const curbLeft = new THREE.Mesh(leftRightGeo, this.materials.timberCurb);
    curbLeft.position.set(-4.48, 0.14, 0);
    curbLeft.castShadow = true;
    curbLeft.receiveShadow = true;
    this.scene.add(curbLeft);

    const curbRight = new THREE.Mesh(leftRightGeo, this.materials.timberCurb);
    curbRight.position.set(4.48, 0.14, 0);
    curbRight.castShadow = true;
    curbRight.receiveShadow = true;
    this.scene.add(curbRight);

    const bollardGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.42, 10);
    const capGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10);
    const corners: Array<[number, number]> = [
      [-4.48, -3.28],
      [4.48, -3.28],
      [-4.48, 3.28],
      [4.48, 3.28],
    ];
    for (const [cx, cz] of corners) {
      const post = new THREE.Mesh(bollardGeo, this.materials.timberCurb);
      post.position.set(cx, 0.21, cz);
      post.castShadow = true;
      post.receiveShadow = true;
      this.scene.add(post);
      const cap = new THREE.Mesh(capGeo, this.materials.pipeCollar);
      cap.position.set(cx, 0.43, cz);
      this.scene.add(cap);
    }
  }

  private initFarmProps() {
    this.goatVisual = buildGoatVisual();
    this.goatVisual.root.visible = false;
    this.scene.add(this.goatVisual.root);

    this.treasureVisual = buildTreasureChestVisual();
    this.treasureVisual.root.visible = false;
    this.scene.add(this.treasureVisual.root);

    this.safetyMat = buildSafetyMatVisual(7.8, 5.4);
    this.safetyMat.group.visible = false;
    this.scene.add(this.safetyMat.group);

    this.farmPerimeter = buildFarmPerimeterProps();
    this.farmPerimeter.group.visible = false;
    this.scene.add(this.farmPerimeter.group);

    this.bullVisual = buildBullVisual();
    this.bullVisual.group.visible = false;
    this.scene.add(this.bullVisual.group);

    this.pitchforkVisual = buildPitchforkVisual();
    this.pitchforkVisual.group.visible = false;
    this.scene.add(this.pitchforkVisual.group);

    // Subtle translucent Bull lane indicator ribbon shown while aiming Bull tool
    const laneGeo = new THREE.BoxGeometry(9.2, 0.95, 1.55);
    const laneMat = new THREE.MeshBasicMaterial({
      color: 0xe05d30,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    this.lanePreviewMesh = new THREE.Mesh(laneGeo, laneMat);
    this.lanePreviewMesh.visible = false;
    this.lanePreviewMesh.renderOrder = 5;
    this.scene.add(this.lanePreviewMesh);
  }

  private initDebris() {
    const geo = new THREE.DodecahedronGeometry(0.095, 0);
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.85,
      metalness: 0.02,
    });
    this.debrisMesh = new THREE.InstancedMesh(geo, mat, this.maxDebris);
    this.debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.debrisMesh.frustumCulled = false;

    for (let i = 0; i < this.maxDebris; i++) {
      this.debrisPool.push({
        active: false,
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        scale: 0,
        life: 0,
        maxLife: 1,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeScale(0, 0, 0);
      this.debrisMesh.setMatrixAt(i, _mat4);
      this.debrisMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.debrisMesh.instanceMatrix.needsUpdate = true;
    if (this.debrisMesh.instanceColor) {
      this.debrisMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.debrisMesh);

    const ringGeo = new THREE.RingGeometry(0.45, 0.62, 32);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xe5a229,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, rMat);
      mesh.visible = false;
      mesh.renderOrder = 4;
      this.scene.add(mesh);
      this.rings.push({
        mesh,
        active: false,
        life: 0,
        maxLife: 0.45,
        maxScale: 4,
      });
    }
  }

  private initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.5, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 24;
    this.controls.minPolarAngle = 0.16;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.update();
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerCancel);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    window.addEventListener('resize', this.handleResize);
  }

  private handleContextMenu = (e: MouseEvent) => {
    if (this.armedTool) {
      e.preventDefault();
      this.armTool(null);
    }
  };

  private handleResize = () => {
    if (this.isDisposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.settings.graphicsQuality === 'auto') {
      this.resolvedQuality = this.resolveQuality('auto');
      this.applyQualityToRenderer();
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onWebGLContextLost(false);
  };

  private pickTarget(
    clientX: number,
    clientY: number,
  ): { pieceId: number | null; treasure: boolean } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickableMeshes, false);
    if (hits.length === 0) return { pieceId: null, treasure: false };
    const hit = hits[0].object;
    if (hit.userData.isTreasure) {
      return { pieceId: null, treasure: true };
    }
    const id = hit.userData.pieceId;
    return { pieceId: typeof id === 'number' ? id : null, treasure: false };
  }

  private clearAllHighlights() {
    if (this.hoveredCluster) {
      for (const id of this.hoveredCluster.ids) {
        const vis = this.pieceVisuals.get(id);
        if (vis) vis.highlightMesh.visible = false;
      }
      this.hoveredCluster = null;
    }
    if (this.hoveredPieceId !== null) {
      const vis = this.pieceVisuals.get(this.hoveredPieceId);
      if (vis) vis.highlightMesh.visible = false;
      this.hoveredPieceId = null;
    }
    for (const id of this.hoveredLaneIds) {
      const vis = this.pieceVisuals.get(id);
      if (vis) vis.highlightMesh.visible = false;
    }
    this.hoveredLaneIds = [];
    this.lanePreviewMesh.visible = false;
  }

  private updateHoverPreview(pieceId: number | null, treasure: boolean) {
    this.clearAllHighlights();

    if (treasure && !this.armedTool) {
      this.renderer.domElement.style.cursor = 'pointer';
      this.callbacks.onHoverTreasure(true);
      this.callbacks.onHoverCluster(null);
      return;
    }
    this.callbacks.onHoverTreasure(false);

    if (pieceId === null) {
      this.renderer.domElement.style.cursor = this.armedTool ? 'crosshair' : 'grab';
      this.callbacks.onHoverCluster(null);
      return;
    }

    // Armed Pitchfork preview: single piece highlighted in golden amber
    if (this.armedTool === 'pitchfork') {
      const vis = this.pieceVisuals.get(pieceId);
      if (vis) {
        this.materials.highlightSmallTool.depthTest = !this.settings.xrayHidden;
        vis.highlightMesh.material = this.materials.highlightSmallTool;
        vis.highlightMesh.visible = true;
        this.hoveredPieceId = pieceId;
      }
      this.renderer.domElement.style.cursor = 'crosshair';
      this.callbacks.onHoverCluster(null);
      return;
    }

    // Armed Bull preview: entire horizontal row lane highlighted + ribbon
    if (this.armedTool === 'bull') {
      const vis = this.pieceVisuals.get(pieceId);
      if (vis) {
        const ty = vis.root.position.y;
        const tz = vis.root.position.z;
        this.lanePreviewMesh.position.set(0, Math.max(0.45, ty), tz);
        this.lanePreviewMesh.visible = true;
        this.materials.highlightBigTool.depthTest = !this.settings.xrayHidden;

        this.pieceVisuals.forEach((otherVis, otherId) => {
          if (
            Math.abs(otherVis.root.position.y - Math.max(0.25, ty)) < 0.72 &&
            Math.abs(otherVis.root.position.z - tz) < 0.95
          ) {
            otherVis.highlightMesh.material = this.materials.highlightBigTool;
            otherVis.highlightMesh.visible = true;
            this.hoveredLaneIds.push(otherId);
          }
        });
      }
      this.renderer.domElement.style.cursor = 'crosshair';
      this.callbacks.onHoverCluster(null);
      return;
    }

    // Standard cluster hover / press preview
    const cluster = this.core.inspectCluster(pieceId);
    this.hoveredCluster = cluster;

    if (cluster) {
      const mat =
        cluster.material === 'pipe'
          ? this.materials.highlightPipe
          : !cluster.poppable
            ? this.materials.highlightInvalid
            : cluster.toolTier === 'big'
              ? this.materials.highlightBigTool
              : cluster.toolTier === 'small'
                ? this.materials.highlightSmallTool
                : this.materials.highlightValid;

      mat.depthTest = !this.settings.xrayHidden;

      for (const id of cluster.ids) {
        const vis = this.pieceVisuals.get(id);
        if (!vis) continue;
        vis.highlightMesh.material = mat;
        vis.highlightMesh.visible = true;
      }
      this.renderer.domElement.style.cursor =
        cluster.poppable || cluster.material === 'pipe' ? 'pointer' : 'not-allowed';
    }
    this.callbacks.onHoverCluster(cluster);
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.pointerDown = true;
    this.pointerId = e.pointerId;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.pointerDownAt = performance.now();

    const pick = this.pickTarget(e.clientX, e.clientY);
    this.updateHoverPreview(pick.pieceId, pick.treasure);
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.pointerDown) {
      const dist = Math.hypot(
        e.clientX - this.pointerStartX,
        e.clientY - this.pointerStartY,
      );
      if (dist > 10) {
        this.renderer.domElement.style.cursor = 'grabbing';
        return;
      }
    }

    const now = performance.now();
    if (now - this.lastMoveRaycast < 40) return;
    this.lastMoveRaycast = now;

    if (e.pointerType === 'mouse') {
      const pick = this.pickTarget(e.clientX, e.clientY);
      this.updateHoverPreview(pick.pieceId, pick.treasure);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.pointerDown || e.pointerId !== this.pointerId) return;
    this.pointerDown = false;
    const dist = Math.hypot(
      e.clientX - this.pointerStartX,
      e.clientY - this.pointerStartY,
    );
    const elapsed = performance.now() - this.pointerDownAt;

    if (dist < 8 && elapsed < 450) {
      const pick = this.pickTarget(e.clientX, e.clientY);

      if (pick.treasure && !this.armedTool) {
        if (this.core.collectTreasure()) {
          this.syncVisualsFromCore();
          this.clearAllHighlights();
          this.pushStats(true);
        }
        return;
      }

      if (pick.pieceId !== null) {
        if (this.armedTool === 'pitchfork') {
          if (this.core.usePitchfork(pick.pieceId)) {
            this.armedTool = null;
            this.processCoreEvents();
            this.syncVisualsFromCore();
            this.clearAllHighlights();
            this.pushStats(true);
          }
          return;
        }
        if (this.armedTool === 'bull') {
          if (this.core.useBull(pick.pieceId)) {
            this.armedTool = null;
            this.processCoreEvents();
            this.syncVisualsFromCore();
            this.clearAllHighlights();
            this.pushStats(true);
          }
          return;
        }

        this.core.tapPiece(pick.pieceId);
        this.syncVisualsFromCore();
        this.clearAllHighlights();
        this.pushStats(true);
      }
    } else {
      this.renderer.domElement.style.cursor = this.armedTool ? 'crosshair' : 'grab';
    }
  };

  private handlePointerCancel = () => {
    this.pointerDown = false;
    this.clearAllHighlights();
  };

  private handlePointerLeave = () => {
    if (!this.pointerDown) {
      this.clearAllHighlights();
      this.callbacks.onHoverCluster(null);
      this.callbacks.onHoverTreasure(false);
    }
  };

  private clearVisuals() {
    this.clearAllHighlights();
    this.pieceVisuals.forEach((vis) => {
      this.scene.remove(vis.root);
      vis.ownedGeometries.forEach((g) => g.dispose());
      vis.ownedMaterials.forEach((m) => m.dispose());
    });
    this.pieceVisuals.clear();
    this.pickableMeshes = [];
  }

  private rebuildPickables() {
    this.pickableMeshes = [];
    this.pieceVisuals.forEach((vis) => {
      this.pickableMeshes.push(...vis.pickTargets);
    });
    if (this.treasureVisual.root.visible) {
      this.treasureVisual.root.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          this.pickableMeshes.push(c);
        }
      });
    }
  }

  private rebuildVisuals(descriptors: PieceDescriptor[]) {
    this.clearVisuals();
    for (const desc of descriptors) {
      const vis = buildPieceVisual(desc, this.sharedGeos, this.materials);
      this.scene.add(vis.root);
      this.pieceVisuals.set(desc.id, vis);
    }
    this.syncTransforms();
    this.rebuildPickables();
  }

  private syncVisualsFromCore() {
    const descriptors = this.core.getPieceDescriptors();
    const aliveIds = new Set(descriptors.map((d) => d.id));

    let changed = false;
    const toRemove: number[] = [];
    this.pieceVisuals.forEach((_, id) => {
      if (!aliveIds.has(id)) toRemove.push(id);
    });
    for (const id of toRemove) {
      const vis = this.pieceVisuals.get(id);
      const isFlung = this.flungPieces.some((fp) => fp.visual === vis);
      if (vis && !isFlung) {
        this.scene.remove(vis.root);
        vis.ownedGeometries.forEach((g) => g.dispose());
        vis.ownedMaterials.forEach((m) => m.dispose());
      }
      this.pieceVisuals.delete(id);
      changed = true;
    }

    for (const desc of descriptors) {
      if (!this.pieceVisuals.has(desc.id)) {
        const vis = buildPieceVisual(desc, this.sharedGeos, this.materials);
        this.scene.add(vis.root);
        this.pieceVisuals.set(desc.id, vis);
        changed = true;
      }
    }

    this.syncTransforms();
    if (changed) {
      this.rebuildPickables();
    }
  }

  private syncTransforms() {
    const batch = this.core.readTransforms();
    const data = batch.data;
    for (let i = 0; i < batch.count; i++) {
      const o = i * 8;
      const id = data[o];
      const vis = this.pieceVisuals.get(id);
      if (!vis) continue;
      vis.root.position.set(data[o + 1], data[o + 2], data[o + 3]);
      vis.root.quaternion.set(data[o + 4], data[o + 5], data[o + 6], data[o + 7]);
    }

    // Sync goat & treasure in Farm mode
    const gt = this.core.readGoatTransform();
    this.goatVisual.root.visible = gt.visible;
    if (gt.visible) {
      const hopOffset =
        this.core.getGoatStatus() === 'safe'
          ? Math.abs(Math.sin(this.goatHopPhase)) * 0.28
          : 0;
      this.goatVisual.root.position.set(gt.x, gt.y + hopOffset, gt.z);
      this.goatVisual.root.quaternion.set(gt.qx, gt.qy, gt.qz, gt.qw);
    }

    const tt = this.core.readTreasureTransform();
    const wasVisible = this.treasureVisual.root.visible;
    this.treasureVisual.root.visible = tt.visible;
    if (tt.visible) {
      this.treasureVisual.root.position.set(tt.x, tt.y, tt.z);
      this.treasureVisual.root.quaternion.set(tt.qx, tt.qy, tt.qz, tt.qw);
    }
    if (wasVisible !== tt.visible) {
      this.rebuildPickables();
    }
  }

  private spawnDebrisBurst(
    material: PieceMaterial | 'gold',
    positions: Array<[number, number, number]>,
    intensity: 'normal' | 'small' | 'big',
  ) {
    const perPiece =
      this.resolvedQuality === 'low' ? 6 : this.resolvedQuality === 'medium' ? 11 : 16;
    const baseHex =
      material === 'gold'
        ? 0xe8b944
        : material === 'log'
          ? 0x8b623e
          : material === 'brick'
            ? 0xb85e40
            : 0x7e878e;

    for (const [px, py, pz] of positions) {
      let spawned = 0;
      for (let i = 0; i < this.debrisPool.length && spawned < perPiece; i++) {
        const p = this.debrisPool[i];
        if (p.active) continue;
        p.active = true;
        p.pos.set(
          px + (Math.random() - 0.5) * 0.45,
          py + (Math.random() - 0.5) * 0.35,
          pz + (Math.random() - 0.5) * 0.45,
        );
        const speed =
          (intensity === 'big' ? 7.4 : intensity === 'small' ? 5.6 : 4.1) *
          (0.55 + Math.random() * 0.7);
        const ang = Math.random() * Math.PI * 2;
        p.vel.set(
          Math.cos(ang) * speed * 0.7,
          speed * (0.55 + Math.random() * 0.65),
          Math.sin(ang) * speed * 0.7,
        );
        p.rot.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI,
        );
        p.rotVel.set(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        );
        p.scale = 0.65 + Math.random() * 0.85;
        p.life = 0;
        p.maxLife = 0.6 + Math.random() * 0.55;
        p.color
          .setHex(baseHex)
          .offsetHSL(0, (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.14);
        spawned++;
      }
    }
  }

  private spawnRing(center: [number, number, number], tier: 'small' | 'big' | 'safe') {
    const slot = this.rings.find((r) => !r.active) ?? this.rings[0];
    slot.active = true;
    slot.life = 0;
    slot.maxLife = tier === 'big' ? 0.58 : 0.46;
    slot.maxScale = tier === 'big' ? 7.2 : 4.8;
    slot.mesh.position.set(center[0], Math.max(0.08, center[1]), center[2]);
    slot.mesh.scale.setScalar(0.4);
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(
      tier === 'safe' ? 0x2ea877 : tier === 'big' ? 0xe05d30 : 0xe5a229,
    );
    mat.opacity = 0.85;
    slot.mesh.visible = true;
  }

  private updateParticlesAndAnims(dt: number) {
    // Subtle goat idle head motion when stranded / joyful hop when rescued
    this.goatTime += dt;
    if (this.goatVisual.root.visible) {
      const status = this.core.getGoatStatus();
      if (status === 'stranded') {
        this.goatVisual.headGroup.rotation.y = Math.sin(this.goatTime * 1.4) * 0.14;
        this.goatVisual.headGroup.rotation.x = Math.sin(this.goatTime * 0.9) * 0.05;
        this.goatVisual.bellMesh.rotation.z = Math.sin(this.goatTime * 2.2) * 0.12;
      } else if (status === 'safe') {
        this.goatHopPhase += dt * 7.5;
        this.goatVisual.headGroup.rotation.y = Math.sin(this.goatTime * 3.5) * 0.18;
      }
    }

    // Flung Pitchfork piece arcs
    for (let i = this.flungPieces.length - 1; i >= 0; i--) {
      const fp = this.flungPieces[i];
      fp.life += dt;
      fp.vel.y -= 14.5 * dt;
      fp.visual.root.position.addScaledVector(fp.vel, dt);
      fp.visual.root.rotation.x += fp.rotVel.x * dt;
      fp.visual.root.rotation.y += fp.rotVel.y * dt;
      fp.visual.root.rotation.z += fp.rotVel.z * dt;
      const shrink = Math.max(0.01, 1 - fp.life / fp.maxLife);
      fp.visual.root.scale.setScalar(shrink);
      if (fp.life >= fp.maxLife) {
        this.scene.remove(fp.visual.root);
        fp.visual.ownedGeometries.forEach((g) => g.dispose());
        fp.visual.ownedMaterials.forEach((m) => m.dispose());
        this.flungPieces.splice(i, 1);
      }
    }

    // Pitchfork swing animation
    if (this.pitchforkAnim.active) {
      this.pitchforkAnim.progress += dt * 3.1;
      const t = this.pitchforkAnim.progress;
      this.pitchforkVisual.group.visible = true;
      this.pitchforkVisual.group.position.set(
        this.pitchforkAnim.origin.x,
        this.pitchforkAnim.origin.y - 0.3 + Math.sin(Math.min(1, t) * Math.PI) * 0.9,
        this.pitchforkAnim.origin.z + 0.45,
      );
      this.pitchforkVisual.group.rotation.z = -0.35 + Math.min(1, t) * 1.1;
      if (t >= 1) {
        this.pitchforkAnim.active = false;
        this.pitchforkVisual.group.visible = false;
      }
    }

    // Bull charge animation sweeping across the pile
    if (this.bullAnim.active) {
      this.bullAnim.progress += dt * 1.65;
      const u = this.bullAnim.progress;
      const startX = this.bullAnim.direction === 1 ? -6.8 : 6.8;
      const endX = this.bullAnim.direction === 1 ? 6.8 : -6.8;
      const x = THREE.MathUtils.lerp(startX, endX, Math.min(1, u));
      this.bullVisual.group.visible = true;
      this.bullVisual.group.position.set(
        x,
        Math.max(0, this.bullAnim.laneY - 0.55) + Math.abs(Math.sin(u * Math.PI * 8)) * 0.16,
        this.bullAnim.laneZ,
      );
      this.bullVisual.group.rotation.y = this.bullAnim.direction === 1 ? 0 : Math.PI;
      if (u >= 1) {
        this.bullAnim.active = false;
        this.bullVisual.group.visible = false;
      }
    }

    // Debris particles
    let dirty = false;
    for (let i = 0; i < this.debrisPool.length; i++) {
      const p = this.debrisPool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.debrisMesh.setMatrixAt(i, _mat4);
        dirty = true;
        continue;
      }
      p.vel.y -= 14.5 * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0.06 && p.vel.y < 0) {
        p.pos.y = 0.06;
        p.vel.y *= -0.3;
        p.vel.x *= 0.72;
        p.vel.z *= 0.72;
      }
      p.rot.x += p.rotVel.x * dt;
      p.rot.y += p.rotVel.y * dt;
      p.rot.z += p.rotVel.z * dt;
      const t = 1 - p.life / p.maxLife;
      const s = p.scale * t;
      _quat.setFromEuler(p.rot);
      _vec3A.set(s, s, s);
      _mat4.compose(p.pos, _quat, _vec3A);
      this.debrisMesh.setMatrixAt(i, _mat4);
      this.debrisMesh.setColorAt(i, p.color);
      dirty = true;
    }
    if (dirty) {
      this.debrisMesh.instanceMatrix.needsUpdate = true;
      if (this.debrisMesh.instanceColor) {
        this.debrisMesh.instanceColor.needsUpdate = true;
      }
    }

    for (const ring of this.rings) {
      if (!ring.active) continue;
      ring.life += dt;
      if (ring.life >= ring.maxLife) {
        ring.active = false;
        ring.mesh.visible = false;
        continue;
      }
      const u = ring.life / ring.maxLife;
      const ease = 1 - Math.pow(1 - u, 3);
      ring.mesh.scale.setScalar(0.4 + ease * ring.maxScale);
      (ring.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.78;
    }
  }

  private emitFeedback(message: string, durationMs = 2200) {
    this.callbacks.onFeedback(message);
    window.clearTimeout(this.feedbackTimer);
    this.feedbackTimer = window.setTimeout(() => {
      this.callbacks.onFeedback(null);
    }, durationMs);
  }

  private processCoreEvents() {
    const events = this.core.drainEvents();
    for (const ev of events) {
      if (ev.type === 'pop') {
        this.audio.playPop(ev.material, ev.count, ev.toolTier);
        this.spawnDebrisBurst(
          ev.material,
          ev.positions,
          ev.toolTier === 'big' ? 'big' : ev.toolTier === 'small' ? 'small' : 'normal',
        );
        if (ev.toolTier !== 'none') {
          this.spawnRing(ev.center, ev.toolTier);
        }
        if (this.settings.shakeEnabled) {
          this.shakeIntensity = Math.min(
            0.18,
            ev.toolTier === 'big' ? 0.14 : ev.toolTier === 'small' ? 0.08 : 0.04,
          );
        }
        if (ev.earnedTool === 'bull') {
          this.emitFeedback(`Popped ${ev.count}! Earned a Bull charge tool`, 2800);
        } else if (ev.earnedTool === 'pitchfork') {
          this.emitFeedback(`Popped ${ev.count}! Earned a Pitchfork tool`, 2600);
        }
      } else if (ev.type === 'tool-pitchfork') {
        this.audio.playPitchforkFling();
        const vis = this.pieceVisuals.get(ev.id);
        if (vis) {
          vis.highlightMesh.visible = false;
          this.flungPieces.push({
            visual: vis,
            vel: new THREE.Vector3(
              ev.direction[0] * 11.5,
              ev.direction[1] * 10.5,
              ev.direction[2] * 9.5,
            ),
            rotVel: new THREE.Vector3(9, 12, 7),
            life: 0,
            maxLife: 0.72,
          });
        }
        this.pitchforkAnim = {
          active: true,
          origin: new THREE.Vector3(ev.position[0], ev.position[1], ev.position[2]),
          progress: 0,
        };
        this.spawnDebrisBurst(ev.material, [ev.position], 'small');
        this.emitFeedback('Pitchfork flung piece!', 1600);
      } else if (ev.type === 'tool-bull') {
        this.audio.playBullCharge();
        this.bullAnim = {
          active: true,
          laneY: ev.laneY,
          laneZ: ev.laneZ,
          direction: ev.direction,
          progress: 0,
        };
        if (this.settings.shakeEnabled) {
          this.shakeIntensity = 0.22;
        }
        this.emitFeedback(`Bull charged through ${ev.hitCount} pieces!`, 2200);
      } else if (ev.type === 'pipe-rotate') {
        this.audio.playPipeRotate();
        this.emitFeedback('Pipe rotated 90°', 1400);
      } else if (ev.type === 'invalid-tap') {
        this.audio.playInvalidTap();
        this.emitFeedback(`Need 3+ touching pieces (${ev.count})`, 1600);
      } else if (ev.type === 'impact') {
        this.audio.playImpact(ev.material, ev.intensity);
        if (this.settings.shakeEnabled && ev.intensity > 0.75) {
          this.shakeIntensity = Math.max(this.shakeIntensity, ev.intensity * 0.05);
        }
      } else if (ev.type === 'treasure-found') {
        this.audio.playTreasureFound();
        this.spawnDebrisBurst('gold', [ev.position], 'big');
        this.spawnRing(ev.position, 'small');
        this.emitFeedback('Hidden treasure found!', 2800);
        this.callbacks.onTreasureFound(this.core.getLevelIndex());
      } else if (ev.type === 'goat-rescued') {
        this.audio.playGoatRescued();
        this.goatHopPhase = 0;
        this.spawnDebrisBurst('gold', [ev.position], 'big');
        this.spawnRing(ev.position, 'safe');
        this.callbacks.onLevelComplete(
          this.core.getLevelIndex(),
          this.core.getTreasureFound(),
        );
      } else if (ev.type === 'goat-hurt') {
        this.audio.playGoatHurt();
        if (this.settings.shakeEnabled) {
          this.shakeIntensity = 0.16;
        }
      }
    }
  }

  private pushStats(force = false) {
    const now = performance.now();
    if (!force && now - this.lastStatsPush < 240) return;
    this.lastStatsPush = now;

    const avgMs =
      this.fpsSamples.length > 0
        ? this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length
        : 16.67;
    const fps = Math.round(Math.min(120, Math.max(1, 1000 / Math.max(1, avgMs))));
    const summary = this.core.getClusterSummary();
    const descriptors = this.core.getPieceDescriptors();
    const mode = this.core.getMode();
    const lvl = this.core.getActiveFarmLevel();

    this.callbacks.onStats({
      mode,
      levelIndex: this.core.getLevelIndex(),
      levelTitle: mode === 'farm' ? lvl.title : 'Sandbox Toy',
      goalText: mode === 'farm' ? lvl.goalText : 'Pop clusters of 3+ to watch the pile tumble',
      activePieces: descriptors.length,
      sleepingPieces: this.core.getSleepingCount(),
      totalPops: this.core.getTotalPops(),
      undoDepth: this.core.getUndoDepth(),
      poppableClusters: summary.poppableClusters,
      bestClusterSize: summary.bestClusterSize,
      tools: this.core.getTools(),
      armedTool: this.armedTool,
      goatStatus: this.core.getGoatStatus(),
      goatHeight: this.core.getGoatHeight(),
      hasTreasure: this.core.getHasTreasure(),
      treasureFound: this.core.getTreasureFound(),
      treasureVisibleHint: this.core.isTreasureExposed(),
      stuck: summary.stuck,
      fps,
      frameMs: Math.round(avgMs * 10) / 10,
      settleWarning: this.core.getSettleWarning(),
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame() {
    if (this.isDisposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.isDisposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    const rawMs = now - this.lastFrameTime;
    this.lastFrameTime = now;

    if (!this.isSoftwareGl) {
      this.fpsSamples.push(rawMs);
      if (this.fpsSamples.length > 24) this.fpsSamples.shift();
    } else {
      this.fpsSamples.push(Math.max(16, rawMs));
      if (this.fpsSamples.length > 8) this.fpsSamples.shift();
    }

    if (this.lastShakeApplied.lengthSq() > 0) {
      this.camera.position.sub(this.lastShakeApplied);
      this.controls.target.sub(this.lastShakeApplied);
      this.lastShakeApplied.set(0, 0, 0);
    }

    this.core.step(dt);
    this.processCoreEvents();
    this.syncVisualsFromCore();
    this.updateParticlesAndAnims(dt);
    this.controls.update();

    if (this.shakeIntensity > 0.002 && this.settings.shakeEnabled) {
      this.shakeOffset.set(
        (Math.random() - 0.5) * this.shakeIntensity * 2,
        (Math.random() - 0.5) * this.shakeIntensity * 1.6,
        (Math.random() - 0.5) * this.shakeIntensity * 1.4,
      );
      this.camera.position.add(this.shakeOffset);
      this.controls.target.add(this.shakeOffset);
      this.lastShakeApplied.copy(this.shakeOffset);
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.renderer.render(this.scene, this.camera);
    this.pushStats(false);
    this.scheduleNextFrame();
  };

  // Public API
  loadFarmLevel(levelIdx: number) {
    this.armedTool = null;
    this.safetyMat.group.visible = true;
    this.farmPerimeter.group.visible = true;
    const descriptors = this.core.loadFarmLevel(levelIdx);
    this.core.drainEvents();
    this.rebuildVisuals(descriptors);
    this.resetCameraForMode('farm');
    this.pushStats(true);
  }

  loadPile(pieceCount: number, layout: PileLayout, seedOffset = this.seedOffset) {
    this.armedTool = null;
    this.pieceCount = pieceCount;
    this.layout = layout;
    this.seedOffset = seedOffset;
    this.safetyMat.group.visible = false;
    this.farmPerimeter.group.visible = false;
    const descriptors = this.core.loadPile(pieceCount, layout, seedOffset);
    this.core.drainEvents();
    this.rebuildVisuals(descriptors);
    this.resetCameraForMode('toy');
    this.pushStats(true);
  }

  armTool(tool: ToolKind | null) {
    const tools = this.core.getTools();
    if (tool === 'pitchfork' && tools.pitchfork <= 0) return;
    if (tool === 'bull' && tools.bull <= 0) return;
    this.armedTool = this.armedTool === tool ? null : tool;
    this.clearAllHighlights();
    this.renderer.domElement.style.cursor = this.armedTool ? 'crosshair' : 'grab';
    this.pushStats(true);
  }

  restart() {
    this.armedTool = null;
    const descriptors = this.core.restart();
    this.core.drainEvents();
    this.rebuildVisuals(descriptors);
    this.emitFeedback('Level reset', 1200);
    this.pushStats(true);
  }

  shuffleNewPile() {
    this.seedOffset += 1;
    this.loadPile(this.pieceCount, this.layout, this.seedOffset);
    this.emitFeedback('New pile settled', 1300);
  }

  undo() {
    const restored = this.core.undo();
    if (!restored) return;
    this.armedTool = null;
    this.audio.playUndo();
    this.clearAllHighlights();
    this.syncVisualsFromCore();
    this.emitFeedback('Move undone', 1200);
    this.pushStats(true);
  }

  resetCamera() {
    this.resetCameraForMode(this.core.getMode());
  }

  private resetCameraForMode(mode: GameMode) {
    if (mode === 'farm') {
      _vec3B.set(6.2, 5.5, 9.8);
      this.controls.target.set(0, 1.55, 0);
    } else {
      _vec3B.set(8.6, 7.2, 11.4);
      this.controls.target.set(0, 1.35, 0);
    }
    this.camera.position.copy(_vec3B);
    this.controls.update();
  }

  updateSettings(next: ToySettings) {
    this.settings = { ...next };
    this.audio.setEnabled(next.soundEnabled);
    const nextResolved = this.resolveQuality(next.graphicsQuality);
    if (nextResolved !== this.resolvedQuality) {
      this.resolvedQuality = nextResolved;
      this.applyQualityToRenderer();
    }
    if (this.hoveredCluster) {
      this.updateHoverPreview(this.hoveredCluster.hoveredId, false);
    }
  }

  dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.clearTimeout(this.feedbackTimer);

    const dom = this.renderer?.domElement;
    if (dom) {
      dom.removeEventListener('pointerdown', this.handlePointerDown);
      dom.removeEventListener('pointermove', this.handlePointerMove);
      dom.removeEventListener('pointerup', this.handlePointerUp);
      dom.removeEventListener('pointercancel', this.handlePointerCancel);
      dom.removeEventListener('pointerleave', this.handlePointerLeave);
      dom.removeEventListener('contextmenu', this.handleContextMenu);
      dom.removeEventListener('webglcontextlost', this.handleContextLost);
      dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
    }
    window.removeEventListener('resize', this.handleResize);

    this.clearVisuals();
    this.controls?.dispose();
    this.sharedGeos?.dispose();
    this.materials?.dispose();
    this.goatVisual?.dispose();
    this.treasureVisual?.dispose();
    this.safetyMat?.dispose();
    this.farmPerimeter?.dispose();
    this.bullVisual?.dispose();
    this.pitchforkVisual?.dispose();
    this.lanePreviewMesh?.geometry.dispose();
    (this.lanePreviewMesh?.material as THREE.Material)?.dispose();
    this.core.dispose();
    this.audio.dispose();

    if (this.debrisMesh) {
      this.debrisMesh.geometry.dispose();
      (this.debrisMesh.material as THREE.Material).dispose();
    }
    for (const r of this.rings) {
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}
