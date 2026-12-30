import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BatteryCharging,
  Crosshair,
  RotateCcw,
  Snowflake,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  CHARGING_DOCKS,
  CONVEYOR_END,
  CONVEYOR_START,
  LOADING_BAY_POINT,
  RECEIVING_POINT,
  SHELVES,
  WAREHOUSE_H,
  WAREHOUSE_W,
} from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type {
  Assumptions,
  Medicine,
  Robot,
  Shelf,
  Vehicle,
  WarehouseOrder,
} from '../types/pharma';
import { getMedicineStatus } from '../utils/pharmaLogic';

interface Warehouse3DViewProps {
  t: TranslationDict;
  robots: Robot[];
  medicines: Medicine[];
  orders: WarehouseOrder[];
  activeScanOrder: WarehouseOrder | null;
  vehicles?: Vehicle[];
  assumptions?: Assumptions;
  isRunning: boolean;
  onToggleFault: (robotId: string) => void;
  onSendCharge: (robotId: string) => void;
}

const SCALE = 0.04;
const FLOOR_W = WAREHOUSE_W * SCALE; // 38.4
const FLOOR_D = WAREHOUSE_H * SCALE; // 22.4

const DEFAULT_CAM_POS = new THREE.Vector3(-4, 24, 30);
const DEFAULT_CAM_TARGET = new THREE.Vector3(1.5, 1.0, -0.5);

// Pre-allocated math helpers (zero GC inside animation loop)
const _prevPos = new THREE.Vector3();
const _deltaVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _tgtGoal = new THREE.Vector3();
const _pointer = new THREE.Vector2();

function toWorldX(x2d: number): number {
  return (x2d - WAREHOUSE_W / 2) * SCALE;
}

function toWorldZ(y2d: number): number {
  return (y2d - WAREHOUSE_H / 2) * SCALE;
}

const STATE_HEX: Record<Robot['state'], number> = {
  idle: 0x0f7646,
  busy: 0x0284c7,
  charging: 0xd99b26,
  fault: 0xdc2626,
};

const STATE_CSS: Record<Robot['state'], string> = {
  idle: '#0F7646',
  busy: '#0284C7',
  charging: '#C6922B',
  fault: '#DC2626',
};

function makeTextTexture(
  text: string,
  opts: {
    width?: number;
    height?: number;
    bg?: string;
    fg?: string;
    border?: string;
    fontSize?: number;
    subtext?: string;
    subColor?: string;
  } = {},
): THREE.CanvasTexture {
  const width = opts.width ?? 256;
  const height = opts.height ?? 96;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.bg ?? '#0B3D2E';
  ctx.fillRect(0, 0, width, height);

  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, width - 6, height - 6);
  }

  ctx.fillStyle = opts.fg ?? '#FAF6EB';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = opts.fontSize ?? Math.round(height * 0.42);
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;

  if (opts.subtext) {
    ctx.fillText(text, width / 2, height * 0.39);
    ctx.fillStyle = opts.subColor ?? '#D8EBE2';
    ctx.font = `600 ${Math.round(fontSize * 0.56)}px "JetBrains Mono", monospace`;
    ctx.fillText(opts.subtext, width / 2, height * 0.74);
  } else {
    ctx.fillText(text, width / 2, height / 2 + 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = WAREHOUSE_W * 2;
  canvas.height = WAREHOUSE_H * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // Clean light epoxy base
  ctx.fillStyle = '#EEF3F0';
  ctx.fillRect(0, 0, WAREHOUSE_W, WAREHOUSE_H);

  // Subtle architectural tile grid
  ctx.strokeStyle = '#D3DFD8';
  ctx.lineWidth = 0.85;
  for (let x = 0; x <= WAREHOUSE_W; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WAREHOUSE_H);
    ctx.stroke();
  }
  for (let y = 0; y <= WAREHOUSE_H; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WAREHOUSE_W, y);
    ctx.stroke();
  }

  // Robot aisle lanes (matching exact 2D coordinates)
  ctx.strokeStyle = '#D2E0D8';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  const drawLane = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  drawLane(312, 154, 312, 458);
  drawLane(720, 114, 720, 458);
  drawLane(252, 154, 720, 154);
  drawLane(312, 282, 720, 282);
  drawLane(96, 412, 878, 412);

  // Dashed guide centerlines
  ctx.strokeStyle = 'rgba(11, 61, 46, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 8]);
  drawLane(312, 154, 312, 458);
  drawLane(720, 114, 720, 458);
  drawLane(252, 154, 720, 154);
  drawLane(312, 282, 720, 282);
  drawLane(96, 412, 878, 412);
  ctx.setLineDash([]);

  // Ambient zone pad
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(332, 38, 350, 392);
  ctx.strokeStyle = '#8FB09E';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(332, 38, 350, 392);
  ctx.setLineDash([]);

  // Cold room floor pad
  ctx.fillStyle = '#D7EDF9';
  ctx.fillRect(740, 38, 186, 248);
  ctx.strokeStyle = '#1E6F9F';
  ctx.lineWidth = 3;
  ctx.strokeRect(740, 38, 186, 248);

  // Receiving pad
  ctx.fillStyle = '#DFECE4';
  ctx.fillRect(32, 58, 94, 122);
  ctx.strokeStyle = '#0B3D2E';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(32, 58, 94, 122);

  // Loading bay pad with hazard stripe accent
  ctx.fillStyle = '#DCEBF2';
  ctx.fillRect(786, 402, 140, 116);
  ctx.strokeStyle = '#1B5E7A';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(786, 402, 140, 116);
  ctx.fillStyle = 'rgba(198, 146, 43, 0.35)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(796 + i * 20, 504, 10, 8);
  }

  // Charging dock pads
  ctx.fillStyle = '#FAF2DF';
  ctx.fillRect(44, 416, 274, 102);
  ctx.strokeStyle = '#C6922B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(44, 416, 274, 102);

  for (const dock of CHARGING_DOCKS) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#C6922B';
    ctx.lineWidth = 1.8;
    ctx.fillRect(dock.point.x - 24, dock.point.y - 22, 48, 44);
    ctx.strokeRect(dock.point.x - 24, dock.point.y - 22, 48, 44);
    ctx.fillStyle = '#9A6D14';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(dock.id, dock.point.x, dock.point.y + 31);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1E312B';
  ctx.fillRect(0, 0, 128, 64);

  ctx.fillStyle = '#4B7465';
  for (let x = 0; x < 128; x += 32) {
    ctx.fillRect(x, 0, 8, 64);
  }
  // Subtle gold chevron
  ctx.strokeStyle = '#E4BE67';
  ctx.lineWidth = 3;
  for (const x of [24, 88]) {
    ctx.beginPath();
    ctx.moveTo(x - 8, 18);
    ctx.lineTo(x + 4, 32);
    ctx.lineTo(x - 8, 46);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

interface RobotRig {
  id: string;
  group: THREE.Group;
  liftPlatform: THREE.Group;
  carryBox: THREE.Mesh;
  carryBoxMat: THREE.MeshStandardMaterial;
  ledMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  selectionRing: THREE.Mesh;
  wheels: THREE.Mesh[];
  liftHeight: number;
  heading: number;
  hasInitialized: boolean;
}

interface ShelfRig {
  shelf: Shelf;
  group: THREE.Group;
  boxesGroup: THREE.Group;
  selectionOutline: THREE.LineSegments;
}

type Selection =
  | { type: 'robot'; id: string }
  | { type: 'shelf'; id: string }
  | null;

export function Warehouse3DView({
  t,
  robots,
  medicines,
  orders,
  activeScanOrder,
  vehicles,
  assumptions,
  isRunning,
  onToggleFault,
  onSendCharge,
}: Warehouse3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [followRobot, setFollowRobot] = useState(false);

  // Refs to feed live React props into the persistent Three.js animation loop without recreating WebGL
  const robotsRef = useRef<Robot[]>(robots);
  const medicinesRef = useRef<Medicine[]>(medicines);
  const assumptionsRef = useRef<Assumptions | undefined>(assumptions);
  const activeScanRef = useRef<WarehouseOrder | null>(activeScanOrder);
  const isRunningRef = useRef<boolean>(isRunning);
  const selectionRef = useRef<Selection>(selection);
  const followRobotRef = useRef<boolean>(followRobot);
  const resetTriggerRef = useRef<number>(0);
  const labelsRef = useRef({
    receiving: t.warehouse.receiving,
    scanner: t.warehouse.scanner,
    coldRoom: `${t.warehouse.coldRoom} · ${t.warehouse.coldTemp}`,
    loadingBay: t.warehouse.loadingBay,
  });

  robotsRef.current = robots;
  medicinesRef.current = medicines;
  assumptionsRef.current = assumptions;
  activeScanRef.current = activeScanOrder;
  isRunningRef.current = isRunning;
  selectionRef.current = selection;
  followRobotRef.current = followRobot;
  labelsRef.current = {
    receiving: t.warehouse.receiving,
    scanner: t.warehouse.scanner,
    coldRoom: `${t.warehouse.coldRoom} · ${t.warehouse.coldTemp}`,
    loadingBay: t.warehouse.loadingBay,
  };

  // Trigger a shelf box rebuild whenever medicines or expiry thresholds change
  const shelfSignature = useMemo(() => {
    const nearDays = assumptions?.nearExpiryDays ?? 45;
    const lowStock = assumptions?.lowStockThreshold ?? 20;
    return medicines
      .map((m) => `${m.shelfId}:${m.quantity}:${m.storageTemp}:${getMedicineStatus(m, nearDays, lowStock)}`)
      .join('|');
  }, [medicines, assumptions?.nearExpiryDays, assumptions?.lowStockThreshold]);
  const shelfSigRef = useRef(shelfSignature);
  shelfSigRef.current = shelfSignature;

  // Vehicles snapshot for parked delivery trucks
  const truckCount = Math.min(3, Math.max(2, vehicles?.length ?? 3));
  const truckColors = useMemo(() => {
    const list = vehicles?.slice(0, 3) ?? [];
    if (list.length === 0) {
      return [
        { refrigerated: true, label: '01 742 TFA' },
        { refrigerated: false, label: '01 318 MFA' },
        { refrigerated: true, label: '01 905 SFA' },
      ];
    }
    return list.map((v) => ({ refrigerated: v.refrigerated, label: v.plate }));
  }, [vehicles]);
  const truckRef = useRef(truckColors);
  truckRef.current = truckColors;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly by renderer string (never user-agent)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(320, container.clientWidth);
    const initH = Math.max(360, container.clientHeight);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbe6e1);
    scene.fog = new THREE.Fog(0xdbe6e1, 46, 102);

    // Zero-dependency procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.2, 160);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAM_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.enableRotate = true;
    controls.minDistance = 7;
    controls.maxDistance = 64;
    controls.maxPolarAngle = Math.PI / 2.06;
    controls.update();

    // Cancel camera reset animation when user manually moves the camera
    let resettingCamera = false;
    const onControlStart = () => {
      resettingCamera = false;
    };
    controls.addEventListener('start', onControlStart);

    // Warm/cool studio lighting rig (1 shadow caster only)
    const hemi = new THREE.HemisphereLight(0xd7edf8, 0xcad6cf, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
    keyLight.position.set(-18, 30, 22);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 6;
      keyLight.shadow.camera.far = 75;
      keyLight.shadow.camera.left = -26;
      keyLight.shadow.camera.right = 28;
      keyLight.shadow.camera.top = 20;
      keyLight.shadow.camera.bottom = -20;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9bd2ea, 0.42);
    rimLight.position.set(22, 16, -22);
    scene.add(rimLight);

    // Track disposable resources
    const texturesToDispose: THREE.Texture[] = [envTex];
    const trackTex = <T extends THREE.Texture>(tex: T): T => {
      texturesToDispose.push(tex);
      return tex;
    };

    // ===== 1. Exterior ground apron & Warehouse floor =====
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 100),
      new THREE.MeshStandardMaterial({ color: 0xd0ddd7, roughness: 0.94, metalness: 0.0 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.18;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    // Asphalt driveway apron east of loading bay for delivery trucks
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.14, 18.5),
      new THREE.MeshStandardMaterial({ color: 0x4b5853, roughness: 0.88, metalness: 0.05 }),
    );
    apron.position.set(FLOOR_W / 2 + 5.7, -0.09, 2.8);
    apron.receiveShadow = true;
    scene.add(apron);

    // Dashed parking bay lines on asphalt
    const parkMat = new THREE.MeshBasicMaterial({ color: 0xe4be67 });
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 0.14), parkMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(FLOOR_W / 2 + 5.8, -0.01, -4.5 + i * 4.8);
      scene.add(stripe);
    }

    // Main floor slab with crisp procedural texture
    const floorTex = trackTex(makeFloorTexture(maxAniso));
    const floorSlab = new THREE.Mesh(
      new THREE.BoxGeometry(FLOOR_W, 0.24, FLOOR_D),
      [
        new THREE.MeshStandardMaterial({ color: 0x9eb2a7, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0x9eb2a7, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62, metalness: 0.04 }),
        new THREE.MeshStandardMaterial({ color: 0x8ea398, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ color: 0x9eb2a7, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0x9eb2a7, roughness: 0.8 }),
      ],
    );
    floorSlab.position.y = -0.12;
    floorSlab.receiveShadow = true;
    scene.add(floorSlab);

    // ===== 2. Walls (back north wall + west wall + low front/east cutaway curbs) =====
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f5, roughness: 0.86, metalness: 0.02 });
    const emeraldTrimMat = new THREE.MeshStandardMaterial({ color: 0x0b3d2e, roughness: 0.5, metalness: 0.15 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xc6922b, roughness: 0.34, metalness: 0.72 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x566a62, roughness: 0.42, metalness: 0.68 });

    const wallH = 6.2;
    // North back wall
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.5, wallH, 0.4), wallMat);
    northWall.position.set(0, wallH / 2, -FLOOR_D / 2 - 0.2);
    northWall.receiveShadow = true;
    scene.add(northWall);

    // North top emerald & gold fascia band
    const northBand = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.6, 0.75, 0.48), emeraldTrimMat);
    northBand.position.set(0, wallH - 0.38, -FLOOR_D / 2 - 0.2);
    scene.add(northBand);
    const northGold = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.62, 0.14, 0.52), goldTrimMat);
    northGold.position.set(0, wallH - 0.8, -FLOOR_D / 2 - 0.2);
    scene.add(northGold);

    // MedFlow brand sign on north wall
    const brandTex = trackTex(
      makeTextTexture('MEDFLOW TOSHKENT', {
        width: 512,
        height: 96,
        bg: '#0B3D2E',
        fg: '#FAF6EB',
        border: '#C6922B',
        fontSize: 38,
      }),
    );
    const brandSign = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 1.95),
      new THREE.MeshBasicMaterial({ map: brandTex }),
    );
    brandSign.position.set(-1.5, wallH - 1.9, -FLOOR_D / 2 + 0.04);
    scene.add(brandSign);

    // West receiving wall
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, wallH, FLOOR_D + 0.4), wallMat);
    westWall.position.set(-FLOOR_W / 2 - 0.2, wallH / 2, 0);
    westWall.receiveShadow = true;
    scene.add(westWall);

    const westBand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.75, FLOOR_D + 0.5), emeraldTrimMat);
    westBand.position.set(-FLOOR_W / 2 - 0.2, wallH - 0.38, 0);
    scene.add(westBand);

    // Receiving shutter door on west wall
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0xb9c9c1, roughness: 0.45, metalness: 0.5 });
    const recDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 4.6), shutterMat);
    recDoor.position.set(-FLOOR_W / 2 + 0.06, 1.8, toWorldZ(RECEIVING_POINT.y));
    scene.add(recDoor);

    // Structural pillars along north/west walls
    const pillarGeo = new THREE.BoxGeometry(0.55, wallH + 0.1, 0.55);
    for (let x = -FLOOR_W / 2; x <= FLOOR_W / 2; x += 9.6) {
      const p = new THREE.Mesh(pillarGeo, steelMat);
      p.position.set(x, wallH / 2, -FLOOR_D / 2 - 0.05);
      p.castShadow = !isSoftwareGl;
      scene.add(p);
    }

    // Low cutaway perimeter curbs on South & East so view is open from isometric angle
    const curbH = 0.52;
    const southCurb = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.4, curbH, 0.32), emeraldTrimMat);
    southCurb.position.set(0, curbH / 2, FLOOR_D / 2 + 0.16);
    scene.add(southCurb);

    const eastCurbTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, curbH, 12.2), emeraldTrimMat);
    eastCurbTop.position.set(FLOOR_W / 2 + 0.16, curbH / 2, -5.1);
    scene.add(eastCurbTop);

    // Loading bay portal frame on East side (open to trucks!)
    const dockPortalZ = toWorldZ(LOADING_BAY_POINT.y);
    const portalPostGeo = new THREE.BoxGeometry(0.45, 4.4, 0.45);
    const postL = new THREE.Mesh(portalPostGeo, new THREE.MeshStandardMaterial({ color: 0x1b5e7a, roughness: 0.45, metalness: 0.4 }));
    postL.position.set(FLOOR_W / 2 + 0.16, 2.2, dockPortalZ - 2.4);
    scene.add(postL);
    const postR = postL.clone();
    postR.position.z = dockPortalZ + 2.4;
    scene.add(postR);
    const portalBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.55, 5.25),
      new THREE.MeshStandardMaterial({ color: 0x1b5e7a, roughness: 0.42, metalness: 0.42 }),
    );
    portalBeam.position.set(FLOOR_W / 2 + 0.16, 4.35, dockPortalZ);
    scene.add(portalBeam);

    // ===== 3. Zone overhead sign helper =====
    const addZoneSign = (text: string, x: number, y: number, z: number, bg: string, border: string, w = 4.6) => {
      const tex = trackTex(makeTextTexture(text, { width: 320, height: 68, bg, border, fg: '#FFFFFF', fontSize: 27 }));
      const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.21), mat);
      sign.position.set(x, y, z);
      scene.add(sign);
    };

    addZoneSign(labelsRef.current.receiving, toWorldX(80), 4.2, toWorldZ(56), '#0B3D2E', '#C6922B', 4.2);
    addZoneSign(labelsRef.current.scanner, toWorldX(186), 3.35, toWorldZ(120), '#082F23', '#C6922B', 3.4);
    addZoneSign(labelsRef.current.coldRoom, toWorldX(833), 4.45, toWorldZ(42), '#0E5B88', '#8ED3F8', 5.4);
    addZoneSign(labelsRef.current.loadingBay, toWorldX(856), 4.85, toWorldZ(LOADING_BAY_POINT.y), '#1B5E7A', '#E4BE67', 4.6);

    // ===== 4. Receiving Bay Pallet & Inbound Boxes =====
    const palletGroup = new THREE.Group();
    palletGroup.position.set(toWorldX(RECEIVING_POINT.x - 10), 0, toWorldZ(RECEIVING_POINT.y + 4));
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb78b56, roughness: 0.88, metalness: 0.0 });
    const palletBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.0), woodMat);
    palletBase.position.y = 0.11;
    palletBase.castShadow = !isSoftwareGl;
    palletBase.receiveShadow = true;
    palletGroup.add(palletBase);

    const recBoxMat1 = new THREE.MeshStandardMaterial({ color: 0xc6922b, roughness: 0.65 });
    const recBoxMat2 = new THREE.MeshStandardMaterial({ color: 0x16804d, roughness: 0.6 });
    const recBoxMat3 = new THREE.MeshStandardMaterial({ color: 0x1e6f9f, roughness: 0.5 });
    const boxPlacements = [
      { x: -0.65, y: 0.57, z: -0.35, s: [0.9, 0.7, 0.8], m: recBoxMat1 },
      { x: 0.45, y: 0.52, z: -0.3, s: [0.85, 0.6, 0.85], m: recBoxMat2 },
      { x: -0.55, y: 0.52, z: 0.52, s: [0.75, 0.6, 0.65], m: recBoxMat3 },
      { x: -0.6, y: 1.22, z: -0.35, s: [0.7, 0.58, 0.68], m: recBoxMat2 },
    ];
    for (const bp of boxPlacements) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bp.s[0], bp.s[1], bp.s[2]), bp.m);
      m.position.set(bp.x, bp.y, bp.z);
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
      palletGroup.add(m);
    }
    scene.add(palletGroup);

    // ===== 5. Conveyor Belt & Optical Scanner Arch =====
    const convX1 = toWorldX(CONVEYOR_START.x);
    const convX2 = toWorldX(CONVEYOR_END.x);
    const convZ = toWorldZ(CONVEYOR_START.y);
    const convLen = convX2 - convX1;
    const convMidX = (convX1 + convX2) / 2;

    const conveyorGroup = new THREE.Group();
    const beltTex = trackTex(makeBeltTexture());
    const beltMesh = new THREE.Mesh(
      new THREE.BoxGeometry(convLen, 0.16, 1.35),
      [
        steelMat,
        steelMat,
        new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.65, metalness: 0.08 }),
        steelMat,
        steelMat,
        steelMat,
      ],
    );
    beltMesh.position.set(convMidX, 0.86, convZ);
    beltMesh.castShadow = !isSoftwareGl;
    beltMesh.receiveShadow = true;
    conveyorGroup.add(beltMesh);

    // Side rails & support legs
    const railGeo = new THREE.BoxGeometry(convLen + 0.15, 0.24, 0.14);
    for (const dz of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(railGeo, emeraldTrimMat);
      rail.position.set(convMidX, 0.9, convZ + dz);
      conveyorGroup.add(rail);
    }
    const legGeo = new THREE.BoxGeometry(0.14, 0.82, 0.14);
    for (const lx of [convX1 + 0.35, convMidX, convX2 - 0.35]) {
      for (const lz of [-0.58, 0.58]) {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(lx, 0.41, convZ + lz);
        conveyorGroup.add(leg);
      }
    }
    scene.add(conveyorGroup);

    // Optical Scanner Arch Gantry
    const scanX = toWorldX(186);
    const scannerGroup = new THREE.Group();
    scannerGroup.position.set(scanX, 0, convZ);
    const archDark = new THREE.MeshStandardMaterial({ color: 0x082f23, roughness: 0.38, metalness: 0.55 });
    const sideColGeo = new THREE.BoxGeometry(1.1, 2.75, 0.32);
    const sCol1 = new THREE.Mesh(sideColGeo, archDark);
    sCol1.position.set(0, 1.375, -0.95);
    sCol1.castShadow = !isSoftwareGl;
    scannerGroup.add(sCol1);
    const sCol2 = sCol1.clone();
    sCol2.position.z = 0.95;
    scannerGroup.add(sCol2);

    const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.58, 2.24), archDark);
    archTop.position.set(0, 2.65, 0);
    archTop.castShadow = !isSoftwareGl;
    scannerGroup.add(archTop);

    const archTrim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 2.28), goldTrimMat);
    archTrim.position.set(0, 2.38, 0);
    scannerGroup.add(archTrim);

    // Sweeping red laser plane inside scanner
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xff2e2e,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const laserBeam = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1.55), laserMat);
    laserBeam.rotation.x = Math.PI / 2;
    laserBeam.position.set(0, 1.65, 0);
    scannerGroup.add(laserBeam);

    // Parcel moving under scanner when activeScanOrder is present
    const scanBoxMat = new THREE.MeshStandardMaterial({ color: 0xc6922b, roughness: 0.5 });
    const scanParcel = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.62, 0.72), scanBoxMat);
    scanParcel.position.set(0, 1.25, 0);
    scanParcel.visible = false;
    scanParcel.castShadow = !isSoftwareGl;
    scannerGroup.add(scanParcel);
    scene.add(scannerGroup);

    // ===== 6. Cold Room (Semi-transparent glacial blue chamber) =====
    const coldX1 = toWorldX(740);
    const coldX2 = toWorldX(926);
    const coldZ1 = toWorldZ(38);
    const coldZ2 = toWorldZ(286);
    const coldW = coldX2 - coldX1;
    const coldD = coldZ2 - coldZ1;
    const coldMidX = (coldX1 + coldX2) / 2;
    const coldMidZ = (coldZ1 + coldZ2) / 2;
    const coldH = 4.05;

    const coldGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x6ec3ef,
      transparent: true,
      opacity: 0.22,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const coldFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e6f9f, roughness: 0.36, metalness: 0.65 });

    const coldGroup = new THREE.Group();
    // South glass wall
    const cSouth = new THREE.Mesh(new THREE.BoxGeometry(coldW, coldH, 0.12), coldGlassMat);
    cSouth.position.set(coldMidX, coldH / 2, coldZ2);
    cSouth.renderOrder = 2;
    coldGroup.add(cSouth);

    // West glass wall (split into 3 sections leaving 2 door openings matching 2D)
    const westGlassSegments = [
      { z1: 38, z2: 128 },
      { z1: 172, z2: 210 },
      { z1: 254, z2: 286 },
    ];
    for (const seg of westGlassSegments) {
      const sz1 = toWorldZ(seg.z1);
      const sz2 = toWorldZ(seg.z2);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.12, coldH, sz2 - sz1), coldGlassMat);
      pane.position.set(coldX1, coldH / 2, (sz1 + sz2) / 2);
      pane.renderOrder = 2;
      coldGroup.add(pane);
    }

    // Translucent roof canopy
    const cRoof = new THREE.Mesh(new THREE.BoxGeometry(coldW, 0.1, coldD), coldGlassMat);
    cRoof.position.set(coldMidX, coldH, coldMidZ);
    cRoof.renderOrder = 2;
    coldGroup.add(cRoof);

    // Aluminum mullions/frames around cold room
    const mullionGeo = new THREE.BoxGeometry(0.18, coldH + 0.08, 0.18);
    for (const [mx, mz] of [
      [coldX1, coldZ1],
      [coldX1, coldZ2],
      [coldX2, coldZ1],
      [coldX2, coldZ2],
      [coldX1, toWorldZ(128)],
      [coldX1, toWorldZ(172)],
      [coldX1, toWorldZ(210)],
      [coldX1, toWorldZ(254)],
    ]) {
      const m = new THREE.Mesh(mullionGeo, coldFrameMat);
      m.position.set(mx, coldH / 2, mz);
      coldGroup.add(m);
    }
    // Top frame rails
    const cTopS = new THREE.Mesh(new THREE.BoxGeometry(coldW + 0.2, 0.2, 0.2), coldFrameMat);
    cTopS.position.set(coldMidX, coldH, coldZ2);
    coldGroup.add(cTopS);
    const cTopW = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, coldD + 0.2), coldFrameMat);
    cTopW.position.set(coldX1, coldH, coldMidZ);
    coldGroup.add(cTopW);

    // Evaporator AC unit inside cold room
    const acUnit = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.65, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xe6f4fc, roughness: 0.35, metalness: 0.35 }),
    );
    acUnit.position.set(coldMidX, 3.45, coldZ1 + 0.65);
    coldGroup.add(acUnit);

    // Subtle cool interior point light
    const coldLight = new THREE.PointLight(0x5eb8eb, 6, 12, 1.5);
    coldLight.position.set(coldMidX, 3.0, coldMidZ);
    coldGroup.add(coldLight);

    scene.add(coldGroup);

    // ===== 7. Charging Station Bollards (D1–D4) =====
    const chargerMat = new THREE.MeshStandardMaterial({ color: 0x0b3d2e, roughness: 0.45, metalness: 0.4 });
    const chargerCapMat = new THREE.MeshStandardMaterial({ color: 0xc6922b, roughness: 0.35, metalness: 0.65 });
    for (const dock of CHARGING_DOCKS) {
      const dx = toWorldX(dock.point.x);
      const dz = toWorldZ(dock.point.y) + 1.45;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.36), chargerMat);
      body.position.set(dx, 0.575, dz);
      body.castShadow = !isSoftwareGl;
      scene.add(body);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.42), chargerCapMat);
      cap.position.set(dx, 1.18, dz);
      scene.add(cap);
    }

    // ===== 8. 16 Digital Racks (A1–A4, B1–B4, C1–C4, S1–S4) =====
    const shelfRigs: ShelfRig[] = [];
    const clickableProxies: THREE.Object3D[] = [];
    const rackPostMat = new THREE.MeshStandardMaterial({ color: 0x1e3830, roughness: 0.42, metalness: 0.65 });
    const rackColdPostMat = new THREE.MeshStandardMaterial({ color: 0x175a82, roughness: 0.38, metalness: 0.68 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xd9e3dd, roughness: 0.7, metalness: 0.15 });
    const coldDeckMat = new THREE.MeshStandardMaterial({ color: 0xcce8f8, roughness: 0.6, metalness: 0.2 });

    const boxGeo = new THREE.BoxGeometry(0.58, 0.46, 0.56);
    const boxMatOk = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.58 });
    const boxMatGold = new THREE.MeshStandardMaterial({ color: 0xc6922b, roughness: 0.56 });
    const boxMatCold = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48 });
    const boxMatNear = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const boxMatExpired = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52 });

    for (const shelf of SHELVES) {
      const isCold = shelf.zone === 'cold';
      const rw = shelf.w * SCALE;
      const rd = shelf.h * SCALE;
      const rh = 3.15;
      const rx = toWorldX(shelf.x + shelf.w / 2);
      const rz = toWorldZ(shelf.y + shelf.h / 2);

      const group = new THREE.Group();
      group.position.set(rx, 0, rz);

      const postM = isCold ? rackColdPostMat : rackPostMat;
      const postGeo = new THREE.BoxGeometry(0.11, rh, 0.11);
      for (const sx of [-rw / 2 + 0.06, rw / 2 - 0.06]) {
        for (const sz of [-rd / 2 + 0.06, rd / 2 - 0.06]) {
          const post = new THREE.Mesh(postGeo, postM);
          post.position.set(sx, rh / 2, sz);
          post.castShadow = !isSoftwareGl;
          group.add(post);
        }
      }

      // 3 shelf tier plates
      const tiers = [0.22, 1.2, 2.18, 3.05];
      const deckGeo = new THREE.BoxGeometry(rw, 0.09, rd);
      for (const ty of tiers) {
        const deck = new THREE.Mesh(deckGeo, isCold ? coldDeckMat : deckMat);
        deck.position.y = ty;
        deck.receiveShadow = true;
        group.add(deck);
      }

      // Digital shelf plaque facing aisle
      const plaqueTex = trackTex(
        makeTextTexture(shelf.id, {
          width: 128,
          height: 64,
          bg: isCold ? '#0E5B88' : '#0B3D2E',
          fg: '#FFFFFF',
          border: isCold ? '#8ED3F8' : '#C6922B',
          fontSize: 34,
        }),
      );
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.48),
        new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide }),
      );
      plaque.position.set(0, rh + 0.28, isCold ? 0 : rd / 2 + 0.02);
      if (isCold) plaque.rotation.y = -Math.PI / 2;
      group.add(plaque);

      // Boxes group updated dynamically from live `medicines`
      const boxesGroup = new THREE.Group();
      group.add(boxesGroup);

      // Highlight wireframe for selected shelf
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(rw + 0.22, rh + 0.16, rd + 0.22));
      const selectionOutline = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0xc6922b }),
      );
      selectionOutline.position.y = rh / 2;
      selectionOutline.visible = false;
      group.add(selectionOutline);

      // Invisible fast raycasting proxy
      const hitProxy = new THREE.Mesh(
        new THREE.BoxGeometry(rw + 0.15, rh + 0.5, rd + 0.15),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitProxy.position.y = rh / 2;
      hitProxy.userData = { selectType: 'shelf', selectId: shelf.id };
      group.add(hitProxy);
      clickableProxies.push(hitProxy);

      scene.add(group);
      shelfRigs.push({ shelf, group, boxesGroup, selectionOutline });
    }

    const rebuildShelfBoxes = () => {
      const meds = medicinesRef.current;
      const nearDays = assumptionsRef.current?.nearExpiryDays ?? 45;
      const lowStock = assumptionsRef.current?.lowStockThreshold ?? 20;

      for (const rig of shelfRigs) {
        while (rig.boxesGroup.children.length > 0) {
          rig.boxesGroup.remove(rig.boxesGroup.children[0]);
        }
        const shelfMeds = meds.filter((m) => m.shelfId === rig.shelf.id);
        const totalQty = shelfMeds.reduce((sum, m) => sum + m.quantity, 0);
        if (totalQty <= 0) continue;

        const maxBoxes = 9;
        const count = Math.min(maxBoxes, Math.max(1, Math.ceil((totalQty / rig.shelf.capacity) * maxBoxes)));
        const hasExpired = shelfMeds.some((m) => getMedicineStatus(m, nearDays, lowStock) === 'expired');
        const hasNear = shelfMeds.some((m) => {
          const st = getMedicineStatus(m, nearDays, lowStock);
          return st === 'nearExpiry' || st === 'low';
        });
        const isCold = rig.shelf.zone === 'cold';

        const rw = rig.shelf.w * SCALE;
        const tierYs = [0.5, 1.48, 2.46];

        for (let i = 0; i < count; i++) {
          const tier = Math.floor(i / 3);
          const col = i % 3;
          let mat = isCold ? boxMatCold : i % 2 === 0 ? boxMatOk : boxMatGold;
          if (i === 0 && hasExpired) mat = boxMatExpired;
          else if (i === 1 && hasNear) mat = boxMatNear;

          const box = new THREE.Mesh(boxGeo, mat);
          box.position.set(
            (col - 1) * (rw * 0.27),
            tierYs[tier] ?? 0.5,
            (col % 2 === 0 ? -0.18 : 0.18),
          );
          box.castShadow = !isSoftwareGl;
          box.receiveShadow = true;
          rig.boxesGroup.add(box);
        }
      }
    };
    rebuildShelfBoxes();
    let lastShelfSig = shelfSigRef.current;

    // ===== 9. Composite Delivery Trucks Parked at Loading Bay Apron =====
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1d2422, roughness: 0.9, metalness: 0.05 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0xd0dad5, roughness: 0.3, metalness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x264a5e, roughness: 0.15, metalness: 0.85 });
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
    wheelGeo.rotateZ(Math.PI / 2);

    const buildTruck = (refrigerated: boolean, plate: string, zPos: number) => {
      const truck = new THREE.Group();
      truck.position.set(FLOOR_W / 2 + 5.2, 0, zPos);
      // Face East (away from warehouse dock, rear cargo aligned to dock)
      truck.rotation.y = Math.PI / 2;

      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.32, 6.2),
        new THREE.MeshStandardMaterial({ color: 0x2b3632, roughness: 0.7, metalness: 0.5 }),
      );
      chassis.position.set(0, 0.62, 0);
      truck.add(chassis);

      // Cargo box
      const cargoMat = new THREE.MeshStandardMaterial({
        color: refrigerated ? 0xf3f9fd : 0xf6f8f6,
        roughness: 0.38,
        metalness: 0.12,
      });
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.25, 4.4), cargoMat);
      cargo.position.set(0, 1.9, -0.85);
      cargo.castShadow = !isSoftwareGl;
      cargo.receiveShadow = true;
      truck.add(cargo);

      // Accent stripe along cargo sides
      const stripeMat = new THREE.MeshStandardMaterial({
        color: refrigerated ? 0x0284c7 : 0x0b3d2e,
        roughness: 0.4,
        metalness: 0.3,
      });
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.34, 4.42), stripeMat);
      stripe.position.set(0, 1.62, -0.85);
      truck.add(stripe);

      // Cooling unit on front of refrigerated truck box
      if (refrigerated) {
        const fridge = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.55, 0.42),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.55 }),
        );
        fridge.position.set(0, 2.8, 1.5);
        truck.add(fridge);
      }

      // Cab
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 1.72, 1.55),
        new THREE.MeshStandardMaterial({
          color: refrigerated ? 0x1e6f9f : 0x0b3d2e,
          roughness: 0.42,
          metalness: 0.35,
        }),
      );
      cab.position.set(0, 1.62, 2.22);
      cab.castShadow = !isSoftwareGl;
      truck.add(cab);

      // Windshield
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.72, 0.08), glassMat);
      windshield.position.set(0, 1.95, 3.0);
      truck.add(windshield);

      // Headlights
      const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
      for (const hx of [-0.68, 0.68]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
        hl.position.set(hx, 1.05, 3.0);
        truck.add(hl);
      }

      // Plate badge
      const plateTex = trackTex(
        makeTextTexture(plate, { width: 160, height: 42, bg: '#FFFFFF', fg: '#10211B', border: '#0B3D2E', fontSize: 22 }),
      );
      const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.22), new THREE.MeshBasicMaterial({ map: plateTex }));
      plateMesh.position.set(0, 0.78, 3.02);
      truck.add(plateMesh);

      // Wheels
      for (const wx of [-1.05, 1.05]) {
        for (const wz of [-1.85, 1.95]) {
          const w = new THREE.Mesh(wheelGeo, tireMat);
          w.position.set(wx, 0.42, wz);
          w.castShadow = !isSoftwareGl;
          truck.add(w);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.31, 10).rotateZ(Math.PI / 2), hubMat);
          hub.position.set(wx, 0.42, wz);
          truck.add(hub);
        }
      }

      scene.add(truck);
    };

    const truckZSlots = [toWorldZ(LOADING_BAY_POINT.y) - 4.6, toWorldZ(LOADING_BAY_POINT.y), toWorldZ(LOADING_BAY_POINT.y) + 4.8];
    truckRef.current.slice(0, truckCount).forEach((tr, idx) => {
      buildTruck(tr.refrigerated, tr.label, truckZSlots[idx] ?? 4 + idx * 4.6);
    });

    // ===== 10. 4 Composite Autonomous Warehouse Robots =====
    const robotRigs: RobotRig[] = [];
    const rHullMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f5, roughness: 0.38, metalness: 0.25 });
    const rSkirtMat = new THREE.MeshStandardMaterial({ color: 0x162b24, roughness: 0.55, metalness: 0.5 });
    const rWheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14);
    rWheelGeo.rotateZ(Math.PI / 2);

    for (const r of robotsRef.current) {
      const group = new THREE.Group();
      const startX = toWorldX(r.x);
      const startZ = toWorldZ(r.y);
      group.position.set(startX, 0, startZ);

      // Selection ring on floor
      const ringGeo = new THREE.RingGeometry(0.95, 1.18, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const selectionRing = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0xc6922b, side: THREE.DoubleSide }),
      );
      selectionRing.position.y = 0.03;
      selectionRing.visible = false;
      group.add(selectionRing);

      // Lower chassis skirt
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 1.48), rSkirtMat);
      skirt.position.y = 0.24;
      skirt.castShadow = !isSoftwareGl;
      skirt.receiveShadow = true;
      group.add(skirt);

      // Upper body shell
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 1.38), rHullMat);
      hull.position.y = 0.54;
      hull.castShadow = !isSoftwareGl;
      hull.receiveShadow = true;
      group.add(hull);

      // Front status LED bar
      const ledMat = new THREE.MeshStandardMaterial({
        color: STATE_HEX[r.state],
        emissive: STATE_HEX[r.state],
        emissiveIntensity: 0.85,
        roughness: 0.25,
      });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.08), ledMat);
      ledBar.position.set(0, 0.44, 0.72);
      group.add(ledBar);

      // Rear LED stripe
      const rearLed = ledBar.clone();
      rearLed.position.z = -0.72;
      group.add(rearLed);

      // Gold bumper accent
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.09, 1.52), goldTrimMat);
      bumper.position.y = 0.36;
      group.add(bumper);

      // Lift mast + platform (moves up/down during picking & dropping!)
      const liftPlatform = new THREE.Group();
      liftPlatform.position.y = 0.78;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.02), rSkirtMat);
      liftPlatform.add(plate);

      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), steelMat);
      mast.position.set(0, -0.32, 0);
      liftPlatform.add(mast);

      // Carried medicine box
      const carryBoxMat = new THREE.MeshStandardMaterial({ color: 0xc6922b, roughness: 0.5 });
      const carryBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.72), carryBoxMat);
      carryBox.position.y = 0.31;
      carryBox.castShadow = !isSoftwareGl;
      carryBox.visible = false;
      liftPlatform.add(carryBox);

      group.add(liftPlatform);

      // LiDAR sensor dome + status beacon on front roof
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.18, 14), rSkirtMat);
      dome.position.set(0, 0.81, 0.54);
      group.add(dome);
      const beaconMat = new THREE.MeshStandardMaterial({
        color: STATE_HEX[r.state],
        emissive: STATE_HEX[r.state],
        emissiveIntensity: 1.1,
      });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), beaconMat);
      beacon.position.set(0, 0.94, 0.54);
      group.add(beacon);

      // Floating ID tag sprite above robot
      const idTex = trackTex(
        makeTextTexture(r.id, {
          width: 140,
          height: 52,
          bg: '#082F23',
          fg: '#FAF6EB',
          border: '#C6922B',
          fontSize: 28,
        }),
      );
      const idSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: idTex, depthTest: false }));
      idSprite.scale.set(1.15, 0.43, 1);
      idSprite.position.set(0, 2.05, 0);
      idSprite.renderOrder = 5;
      group.add(idSprite);

      // 4 wheels
      const wheels: THREE.Mesh[] = [];
      for (const wx of [-0.58, 0.58]) {
        for (const wz of [-0.46, 0.46]) {
          const wh = new THREE.Mesh(rWheelGeo, tireMat);
          wh.position.set(wx, 0.2, wz);
          wh.castShadow = !isSoftwareGl;
          group.add(wh);
          wheels.push(wh);
        }
      }

      // Click proxy
      const hitProxy = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2.2, 1.8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitProxy.position.y = 1.0;
      hitProxy.userData = { selectType: 'robot', selectId: r.id };
      group.add(hitProxy);
      clickableProxies.push(hitProxy);

      scene.add(group);
      robotRigs.push({
        id: r.id,
        group,
        liftPlatform,
        carryBox,
        carryBoxMat,
        ledMat,
        beaconMat,
        selectionRing,
        wheels,
        liftHeight: 0.78,
        heading: 0,
        hasInitialized: true,
      });
    }

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ===== Raycasting (distinguish drag vs click) =====
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // User was orbiting/panning

      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(clickableProxies, false);
      if (hits.length > 0) {
        const { selectType, selectId } = hits[0].object.userData as {
          selectType: 'robot' | 'shelf';
          selectId: string;
        };
        setSelection({ type: selectType, id: selectId });
        if (selectType === 'shelf') setFollowRobot(false);
      } else {
        setSelection(null);
        setFollowRobot(false);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ===== Resize Handling =====
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(240, entry.contentRect.width);
      const h = Math.max(300, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // ===== Animation Loop (software-WebGL safe pacing) =====
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastResetToken = resetTriggerRef.current;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Rebuild shelf boxes if inventory changed
      if (shelfSigRef.current !== lastShelfSig) {
        lastShelfSig = shelfSigRef.current;
        rebuildShelfBoxes();
      }

      // Check camera reset button trigger
      if (resetTriggerRef.current !== lastResetToken) {
        lastResetToken = resetTriggerRef.current;
        resettingCamera = true;
      }

      // Conveyor belt scroll animation
      if (isRunningRef.current) {
        beltTex.offset.x -= dt * 0.9;
      }

      // Scanner laser & parcel animation
      const scanOrder = activeScanRef.current;
      if (scanOrder) {
        scanParcel.visible = true;
        scanBoxMat.color.setHex(scanOrder.requiresCold ? 0x0284c7 : 0xc6922b);
        scanParcel.position.x = Math.sin(now * 0.0022) * 0.25;
        laserMat.opacity = 0.72;
        laserBeam.position.y = 1.65 + Math.sin(now * 0.009) * 0.28;
      } else {
        scanParcel.visible = false;
        laserMat.opacity = 0;
      }

      // Update shelf selection outlines
      const sel = selectionRef.current;
      for (const sRig of shelfRigs) {
        sRig.selectionOutline.visible = sel?.type === 'shelf' && sel.id === sRig.shelf.id;
      }

      // Update all 4 robots synced 1:1 with live 2D simulation state
      let followedRig: RobotRig | null = null;
      const robotsNow = robotsRef.current;
      for (const rig of robotRigs) {
        const data = robotsNow.find((item) => item.id === rig.id);
        if (!data) continue;

        const targetX = toWorldX(data.x);
        const targetZ = toWorldZ(data.y);

        _prevPos.copy(rig.group.position);
        const nx = THREE.MathUtils.damp(rig.group.position.x, targetX, 11, dt);
        const nz = THREE.MathUtils.damp(rig.group.position.z, targetZ, 11, dt);
        rig.group.position.set(nx, 0, nz);

        // Rotate smoothly along travel vector
        const dx = nx - _prevPos.x;
        const dz = nz - _prevPos.z;
        const moveDist = Math.hypot(dx, dz);
        if (moveDist > 0.004) {
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - rig.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          rig.heading += diff * Math.min(1, dt * 10);
          rig.group.rotation.y = rig.heading;
          for (const wh of rig.wheels) {
            wh.rotation.x += moveDist * 4.5;
          }
        }

        // State LED & beacon colors
        const colorHex = STATE_HEX[data.state];
        rig.ledMat.color.setHex(colorHex);
        rig.ledMat.emissive.setHex(colorHex);
        rig.beaconMat.color.setHex(colorHex);
        rig.beaconMat.emissive.setHex(colorHex);

        // Carry box & scissor lift height synced with task phase
        const task = data.task;
        let targetLift = 0.78;
        if (task) {
          if (task.phase === 'picking') {
            targetLift = 1.48;
            rig.carryBox.visible = true;
          } else if (task.phase === 'toDrop') {
            targetLift = 1.28;
            rig.carryBox.visible = true;
          } else if (task.phase === 'dropping') {
            targetLift = 0.92;
            rig.carryBox.visible = true;
          } else {
            rig.carryBox.visible = false;
          }
          rig.carryBoxMat.color.setHex(task.storageTemp === 'cold' ? 0x0284c7 : 0xc6922b);
        } else {
          rig.carryBox.visible = false;
        }
        rig.liftHeight = THREE.MathUtils.damp(rig.liftHeight, targetLift, 7, dt);
        rig.liftPlatform.position.y = rig.liftHeight;

        const isSel = sel?.type === 'robot' && sel.id === rig.id;
        rig.selectionRing.visible = isSel;
        if (isSel && followRobotRef.current) {
          followedRig = rig;
        }
      }

      // Smooth camera reset or robot-following tracking
      if (resettingCamera) {
        camera.position.lerp(_camGoal.copy(DEFAULT_CAM_POS), 1 - Math.exp(-5 * dt));
        controls.target.lerp(_tgtGoal.copy(DEFAULT_CAM_TARGET), 1 - Math.exp(-5 * dt));
        if (
          camera.position.distanceTo(DEFAULT_CAM_POS) < 0.08 &&
          controls.target.distanceTo(DEFAULT_CAM_TARGET) < 0.08
        ) {
          camera.position.copy(DEFAULT_CAM_POS);
          controls.target.copy(DEFAULT_CAM_TARGET);
          resettingCamera = false;
        }
      } else if (followedRig) {
        _tgtGoal.set(followedRig.group.position.x, 1.0, followedRig.group.position.z);
        _deltaVec.copy(_tgtGoal).sub(controls.target).multiplyScalar(1 - Math.exp(-5 * dt));
        controls.target.add(_deltaVec);
        camera.position.add(_deltaVec);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        } else if ((obj as THREE.Sprite).isSprite) {
          (obj as THREE.Sprite).material?.dispose();
        }
      });
      texturesToDispose.forEach((tex) => tex.dispose());
      renderer.dispose();
    };
  }, [truckCount]);

  // Derived selection info for crisp overlay panel
  const selectedRobot = selection?.type === 'robot'
    ? robots.find((r) => r.id === selection.id) ?? null
    : null;
  const selectedShelf = selection?.type === 'shelf'
    ? SHELVES.find((s) => s.id === selection.id) ?? null
    : null;

  const selectedShelfMeds = useMemo(() => {
    if (!selectedShelf) return [];
    return medicines.filter((m) => m.shelfId === selectedShelf.id);
  }, [selectedShelf, medicines]);

  const phaseLabel = (phase: NonNullable<Robot['task']>['phase']) => {
    if (phase === 'toPickup') return t.warehouse.phaseToPickup;
    if (phase === 'picking') return t.warehouse.phasePicking;
    if (phase === 'toDrop') return t.warehouse.phaseToDrop;
    return t.warehouse.phaseDropping;
  };

  const handleResetView = () => {
    setFollowRobot(false);
    resetTriggerRef.current += 1;
  };

  const nearDays = assumptions?.nearExpiryDays ?? 45;
  const lowStock = assumptions?.lowStockThreshold ?? 20;

  return (
    <div className="relative w-full h-[540px] sm:h-[580px] bg-[#DBE6E1] overflow-hidden select-none">
      {/* Isolated WebGL canvas container (zero sibling clutter inside) */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Selected Robot or Shelf Info Card (solid white, zero backdrop-blur over WebGL) */}
      {selectedRobot && (
        <div
          className="absolute top-3 left-3 w-[270px] max-w-[calc(100%-1.5rem)] rounded-2xl bg-white/95 border border-[#C6922B]/65 shadow-xl p-3.5 space-y-2.5 text-[12.5px]"
          style={{ zIndex: 5 }}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5ECE7]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-6 h-6 rounded-md text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: STATE_CSS[selectedRobot.state] }}
              >
                {selectedRobot.id.replace('R-', '')}
              </span>
              <span className="font-mono font-bold text-[#10211B]">{selectedRobot.id}</span>
              <span
                className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: STATE_CSS[selectedRobot.state] }}
              >
                {t.warehouse.robotStates[selectedRobot.state]}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelection(null);
                setFollowRobot(false);
              }}
              className="p-1 rounded-md text-[#5E736A] hover:text-[#10211B] hover:bg-[#EAF2EE] cursor-pointer"
              aria-label={t.warehouse.closePanel}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#435A51]">{t.warehouse.battery}</span>
              <span className="font-mono font-bold text-[#10211B] tabular-nums">
                {Math.round(selectedRobot.battery)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#E6EFE9] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(0, Math.min(100, selectedRobot.battery))}%`,
                  backgroundColor: selectedRobot.battery < 25 ? '#DC2626' : STATE_CSS[selectedRobot.state],
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#435A51]">{t.warehouse.completed}</span>
              <span className="font-mono font-bold text-[#0B3D2E]">{selectedRobot.tasksCompleted}</span>
            </div>
            {selectedRobot.task && (
              <div className="p-2 rounded-lg bg-[#F4F8F5] border border-[#D5E0D9] space-y-0.5">
                <div className="text-[11px] font-semibold text-[#5E736A]">{t.warehouse.currentTask}</div>
                <div className="font-semibold text-[#10211B] flex items-center gap-1">
                  {selectedRobot.task.storageTemp === 'cold' && (
                    <Snowflake className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                  )}
                  <span className="truncate">{selectedRobot.task.medicineName}</span>
                </div>
                <div className="text-[11px] text-[#0369A1] font-medium">
                  {phaseLabel(selectedRobot.task.phase)} · {selectedRobot.task.shelfId} ({selectedRobot.task.quantity})
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setFollowRobot((f) => !f)}
              className={`h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer border ${
                followRobot
                  ? 'bg-[#0B3D2E] text-[#FAF6EB] border-[#0B3D2E]'
                  : 'bg-[#F8FBF9] text-[#0B3D2E] border-[#C9D6CE] hover:bg-[#EAF2EE]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              {followRobot ? t.warehouse.stopFollow : t.warehouse.followRobot}
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onToggleFault(selectedRobot.id)}
                className={`h-8 px-2 rounded-lg text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer border ${
                  selectedRobot.state === 'fault'
                    ? 'bg-[#E6F7EE] text-[#15803D] border-[#16A34A]/50'
                    : 'bg-[#FDECEC] text-[#B91C1C] border-[#DC2626]/45'
                }`}
              >
                <Wrench className="w-3 h-3" />
                {selectedRobot.state === 'fault' ? t.warehouse.repairRobot : t.warehouse.triggerFault}
              </button>
              <button
                type="button"
                onClick={() => onSendCharge(selectedRobot.id)}
                disabled={selectedRobot.state === 'fault' || selectedRobot.state === 'charging'}
                className="h-8 px-2 rounded-lg text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer border bg-[#FEF5DC] text-[#B45309] border-[#D97706]/45 disabled:opacity-40"
              >
                {selectedRobot.state === 'charging' ? (
                  <BatteryCharging className="w-3 h-3" />
                ) : (
                  <Zap className="w-3 h-3" />
                )}
                {t.warehouse.sendCharge}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedShelf && (
        <div
          className="absolute top-3 left-3 w-[290px] max-w-[calc(100%-1.5rem)] max-h-[calc(100%-5.5rem)] flex flex-col rounded-2xl bg-white/95 border border-[#C6922B]/65 shadow-xl p-3.5 text-[12.5px]"
          style={{ zIndex: 5 }}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5ECE7] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`px-2 py-0.5 rounded-md font-mono font-bold text-white text-[12px] ${
                  selectedShelf.zone === 'cold' ? 'bg-[#0284C7]' : 'bg-[#0B3D2E]'
                }`}
              >
                {selectedShelf.id}
              </span>
              <span className="font-bold text-[#10211B] truncate">{t.warehouse.shelfInfoTitle}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="p-1 rounded-md text-[#5E736A] hover:text-[#10211B] hover:bg-[#EAF2EE] cursor-pointer"
              aria-label={t.warehouse.closePanel}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="py-2 space-y-1.5 shrink-0 border-b border-[#EDF3EF]">
            <div className="flex items-center justify-between text-[12px]">
              <span className={selectedShelf.zone === 'cold' ? 'text-[#0284C7] font-semibold inline-flex items-center gap-1' : 'text-[#435A51] font-medium'}>
                {selectedShelf.zone === 'cold' && <Snowflake className="w-3.5 h-3.5" />}
                {selectedShelf.zone === 'cold' ? t.warehouse.zoneCold : t.warehouse.zoneAmbient}
              </span>
            </div>
            {(() => {
              const total = selectedShelfMeds.reduce((s, m) => s + m.quantity, 0);
              const pct = Math.min(100, Math.round((total / selectedShelf.capacity) * 100));
              return (
                <>
                  <div className="flex items-center justify-between text-[11.5px] text-[#435A51]">
                    <span>{t.warehouse.totalStock}</span>
                    <span className="font-mono font-bold text-[#10211B]">
                      {total} / {selectedShelf.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E6EFE9] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: selectedShelf.zone === 'cold' ? '#0284C7' : '#0F7646',
                      }}
                    />
                  </div>
                </>
              );
            })()}
          </div>

          <div className="pt-2 overflow-y-auto custom-scroll space-y-1.5">
            <div className="text-[11px] font-semibold text-[#5E736A]">{t.warehouse.storedMedicines}</div>
            {selectedShelfMeds.length === 0 ? (
              <p className="text-[12px] text-[#5E736A] italic py-2">{t.warehouse.shelfEmpty}</p>
            ) : (
              selectedShelfMeds.map((med) => {
                const st = getMedicineStatus(med, nearDays, lowStock);
                const badgeCls =
                  st === 'expired'
                    ? 'bg-[#FDECEC] text-[#B91C1C] border-[#DC2626]/45'
                    : st === 'nearExpiry' || st === 'low'
                      ? 'bg-[#FEF5DC] text-[#B45309] border-[#D97706]/45'
                      : 'bg-[#E6F7EE] text-[#15803D] border-[#16A34A]/45';
                return (
                  <div
                    key={med.id}
                    className="p-2 rounded-lg bg-[#F8FBF9] border border-[#DDE6DF] space-y-0.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#10211B] text-[12px] leading-snug">
                        {med.name}
                      </span>
                      <span className="font-mono font-bold text-[#0B3D2E] shrink-0">
                        {med.quantity}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-[#5E736A]">{med.expiryDate}</span>
                      <span className={`px-1.5 py-0.5 rounded-full border font-bold ${badgeCls}`}>
                        {t.medicines.statuses[st]}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Compact Bottom Control Bar (no backdrop-blur over WebGL, center stays unobstructed) */}
      <div
        className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-1.5rem)] flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-2xl bg-white/95 border border-[#C6922B]/55 shadow-lg"
        style={{ zIndex: 5 }}
      >
        <button
          type="button"
          onClick={handleResetView}
          className="h-8 px-3 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#E4BE67]" />
          {t.warehouse.resetView}
        </button>

        {followRobot && selectedRobot && (
          <span className="px-2.5 py-1 rounded-lg bg-[#E0F2FE] border border-[#0284C7]/45 text-[#0369A1] text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
            <Crosshair className="w-3 h-3" />
            {t.warehouse.followingRobot}: {selectedRobot.id}
          </span>
        )}

        <span className="hidden md:inline text-[11.5px] text-[#435A51] whitespace-nowrap px-1">
          {t.warehouse.hint3d}
        </span>
      </div>
    </div>
  );
}
