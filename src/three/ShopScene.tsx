import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FLOOR_SLOTS } from '../game/catalog';
import {
  getCatCoatById,
  getProductById,
  getShelfTypeById,
} from '../game/engine';
import type { GameState, ShelfTypeId } from '../game/types';
import {
  buildCatModel,
  buildCustomerModel,
  buildDeliveryBox,
  buildProductItemMesh,
  buildShelfModel,
  buildShopEnvironment,
  type ShopEnvironmentRefs,
} from './modelBuilders';
import { createContactShadowTexture } from './proceduralTextures';

export interface ShopSceneProps {
  gameState: GameState;
  selectedShelfType: ShelfTypeId;
  selectedPlacedShelfId: string | null;
  onPlaceShelfAtSlot: (slotId: string) => void;
  onSelectPlacedShelf: (shelfId: string | null) => void;
  onClickShelfInOverview: (shelfId: string) => void;
  onClickPallet: () => void;
  onClickTill: () => void;
  onPetCat: () => void;
  onScanItem: (customerId: string, itemId: string) => void;
  particleBurstNonce: { count: number; x: number; y: number; z: number; color: string };
}

// Reusable scratch math objects outside the loop (zero GC)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _curLookAt = new THREE.Vector3(0.1, 1.8, -4.5);
const _mouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _dummy = new THREE.Object3D();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
}

const PARTICLE_POOL_SIZE = 48;

export function ShopScene(props: ShopSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Refs for syncing dynamic 3D sub-groups without tearing down WebGL
  const sceneSyncRef = useRef<{
    rebuildCat?: (coatId: string) => void;
    rebuildShelves?: () => void;
    rebuildBoxes?: () => void;
    rebuildCustomers?: () => void;
    rebuildBeltItems?: () => void;
    updateSlotsVisibility?: () => void;
    spawnBurst?: (x: number, y: number, z: number, colorHex: string) => void;
  }>({});

  // Mount Three.js renderer & scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#DCEBF5');
    scene.fog = new THREE.Fog('#DCEBF5', 26, 62);

    // Mandatory studio environment map for PBR depth on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      47,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.15,
      100,
    );
    camera.position.set(-0.3, 5.15, -17.4);
    _curLookAt.set(0.0, 2.05, -4.6);
    camera.lookAt(_curLookAt);

    // Warm/cool 3-point cozy daylight lighting rig (balanced so pastel floor tiles pop!)
    const hemiLight = new THREE.HemisphereLight('#EAF5FF', '#ECC6A4', 0.92);
    scene.add(hemiLight);

    const sunKey = new THREE.DirectionalLight('#FFF2D8', 1.32);
    sunKey.position.set(7.5, 13.0, -9.0);
    sunKey.castShadow = !isSoftwareGl;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.camera.left = -12;
    sunKey.shadow.camera.right = 12;
    sunKey.shadow.camera.top = 12;
    sunKey.shadow.camera.bottom = -12;
    sunKey.shadow.camera.near = 1;
    sunKey.shadow.camera.far = 36;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.02;
    scene.add(sunKey);

    const interiorFill = new THREE.DirectionalLight('#FFE5C8', 0.55);
    interiorFill.position.set(-5, 6, 7);
    scene.add(interiorFill);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const env: ShopEnvironmentRefs = buildShopEnvironment(
      propsRef.current.gameState.shopName,
      maxAniso,
    );
    scene.add(env.group);

    // Dynamic groups
    const shelvesGroup = new THREE.Group();
    const boxesGroup = new THREE.Group();
    const customersGroup = new THREE.Group();
    const beltItemsGroup = new THREE.Group();
    const slotsGroup = new THREE.Group();
    scene.add(shelvesGroup, boxesGroup, customersGroup, beltItemsGroup, slotsGroup);

    const shadowTex = createContactShadowTexture();

    // Build clickable floor placement slots (visible in Edit Mode)
    const slotMeshes: Map<string, THREE.Mesh> = new Map();
    const slotGeo = new THREE.PlaneGeometry(1.55, 0.92);
    for (const slot of FLOOR_SLOTS) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#6ED4A0',
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const tile = new THREE.Mesh(slotGeo, mat);
      tile.rotation.x = -Math.PI / 2;
      tile.rotation.z = -slot.rotY;
      tile.position.set(slot.x, 0.032, slot.z);
      tile.userData = { interactType: 'slot', slotId: slot.id };
      slotsGroup.add(tile);
      slotMeshes.set(slot.id, tile);
    }

    // Pooled instanced particles (zero GC bursts!)
    const particleGeo = new THREE.OctahedronGeometry(0.085, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#FFE07D',
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const particleInst = new THREE.InstancedMesh(
      particleGeo,
      particleMat,
      PARTICLE_POOL_SIZE,
    );
    particleInst.frustumCulled = false;
    scene.add(particleInst);

    const particlePool: ParticleSlot[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 0.6,
      scale: 0,
    }));
    let poolCursor = 0;

    const spawnBurst = (x: number, y: number, z: number, colorHex: string) => {
      const c = new THREE.Color(colorHex);
      for (let i = 0; i < 10; i++) {
        const slot = particlePool[poolCursor];
        poolCursor = (poolCursor + 1) % PARTICLE_POOL_SIZE;
        const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 0.7 + Math.random() * 1.1;
        slot.active = true;
        slot.x = x;
        slot.y = y;
        slot.z = z;
        slot.vx = Math.cos(ang) * spd;
        slot.vy = 1.6 + Math.random() * 1.4;
        slot.vz = Math.sin(ang) * spd;
        slot.age = 0;
        slot.life = 0.55 + Math.random() * 0.3;
        slot.scale = 0.7 + Math.random() * 0.6;
        particleInst.setColorAt(poolCursor, c);
      }
      if (particleInst.instanceColor) {
        particleInst.instanceColor.needsUpdate = true;
      }
    };

    // Cat mesh management
    let activeCatMesh: THREE.Group | null = null;
    const rebuildCat = (coatId: string) => {
      if (activeCatMesh) {
        env.catMount.remove(activeCatMesh);
      }
      activeCatMesh = buildCatModel(getCatCoatById(coatId));
      env.catMount.add(activeCatMesh);
    };

    // Shelf mesh management
    const rebuildShelves = () => {
      while (shelvesGroup.children.length > 0) {
        shelvesGroup.remove(shelvesGroup.children[0]);
      }
      const { gameState, selectedPlacedShelfId } = propsRef.current;
      for (const ps of gameState.placedShelves) {
        const slot = FLOOR_SLOTS.find((f) => f.id === ps.slotId);
        const def = getShelfTypeById(ps.typeId);
        if (!slot || !def) continue;
        const prod = ps.productId ? getProductById(ps.productId) : undefined;
        const mesh = buildShelfModel(def, prod, ps.quantity, ps.id);
        mesh.position.set(slot.x, 0, slot.z);
        mesh.rotation.y = slot.rotY;

        if (gameState.shopMode === 'edit' && selectedPlacedShelfId === ps.id) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.85, 1.0, 24),
            new THREE.MeshBasicMaterial({
              color: '#F06454',
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.04;
          mesh.add(ring);
        }
        shelvesGroup.add(mesh);
      }
    };

    // Delivery boxes on wooden pallet
    const rebuildBoxes = () => {
      while (boxesGroup.children.length > 0) {
        boxesGroup.remove(boxesGroup.children[0]);
      }
      const count = Math.min(12, propsRef.current.gameState.stockroom.length);
      for (let i = 0; i < count; i++) {
        const box = buildDeliveryBox();
        const layer = Math.floor(i / 4);
        const idx = i % 4;
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        box.position.set(
          env.palletAnchor.x - 0.25 + col * 0.5,
          env.palletAnchor.y + layer * 0.35,
          env.palletAnchor.z - 0.2 + row * 0.4,
        );
        box.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.06;
        boxesGroup.add(box);
      }
    };

    // Customer mesh map (preserved across frames for smooth interpolation!)
    const customerMeshes = new Map<string, THREE.Group>();
    const rebuildCustomers = () => {
      const activeIds = new Set(propsRef.current.gameState.customers.map((c) => c.id));
      for (const [id, mesh] of customerMeshes.entries()) {
        if (!activeIds.has(id)) {
          customersGroup.remove(mesh);
          customerMeshes.delete(id);
        }
      }
      for (const c of propsRef.current.gameState.customers) {
        if (!customerMeshes.has(c.id)) {
          const m = buildCustomerModel(c.shirtHex, c.hairHex, c.skinHex, shadowTex);
          m.position.set(c.x, 0, c.z);
          customersGroup.add(m);
          customerMeshes.set(c.id, m);
        }
      }
    };

    // 3D Items sitting on the checkout conveyor belt for the active at-till customer
    const rebuildBeltItems = () => {
      while (beltItemsGroup.children.length > 0) {
        beltItemsGroup.remove(beltItemsGroup.children[0]);
      }
      const atTill = propsRef.current.gameState.customers.find(
        (c) => c.stage === 'at-till',
      );
      if (!atTill) return;

      atTill.items.forEach((it, idx) => {
        if (it.scanned) return;
        const prod = getProductById(it.productId);
        if (!prod) return;
        const itemMesh = buildProductItemMesh(prod);
        itemMesh.scale.setScalar(1.35);
        // Conveyor is at world x = -2.85 + 0.06 = -2.79, y = 1.03, z = -1.05 - 0.2 = -1.25
        itemMesh.position.set(-2.79, 1.03, -1.75 + idx * 0.45);
        itemMesh.traverse((child) => {
          child.userData = {
            interactType: 'belt-item',
            customerId: atTill.id,
            itemId: it.id,
          };
        });
        beltItemsGroup.add(itemMesh);
      });
    };

    const updateSlotsVisibility = () => {
      const { gameState } = propsRef.current;
      const show = gameState.phase === 'playing' && gameState.shopMode === 'edit';
      slotsGroup.visible = show;
      const occupied = new Set(gameState.placedShelves.map((s) => s.slotId));
      for (const [slotId, mesh] of slotMeshes.entries()) {
        mesh.visible = show && !occupied.has(slotId);
      }
    };

    sceneSyncRef.current = {
      rebuildCat,
      rebuildShelves,
      rebuildBoxes,
      rebuildCustomers,
      rebuildBeltItems,
      updateSlotsVisibility,
      spawnBurst,
    };

    // Initial build
    rebuildCat(propsRef.current.gameState.catCoatId);
    rebuildShelves();
    rebuildBoxes();
    rebuildCustomers();
    rebuildBeltItems();
    updateSlotsVisibility();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Subtle keyboard camera pan inside interior overview (A/D or ArrowLeft/ArrowRight)
    let panOffset = 0;
    const keysHeld = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      keysHeld.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
    };
    const onBlur = () => {
      keysHeld.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Raycast hover + click handling on interactive objects only
    let hoveredSlotId: string | null = null;
    let lastMoveTime = 0;

    const getInteractables = (): THREE.Object3D[] => {
      const { gameState } = propsRef.current;
      if (gameState.phase !== 'playing' || gameState.activeModal !== 'none') return [];
      if (gameState.shopMode === 'edit') {
        return [...slotsGroup.children.filter((c) => c.visible), ...shelvesGroup.children];
      }
      if (gameState.shopMode === 'till') {
        return [...beltItemsGroup.children, ...(activeCatMesh ? [activeCatMesh] : [])];
      }
      return [
        env.tillCollider,
        env.palletCollider,
        ...(activeCatMesh ? [activeCatMesh] : []),
        ...shelvesGroup.children,
      ];
    };

    const updateMouseFromEvent = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTime < 55) return;
      lastMoveTime = now;

      const interactables = getInteractables();
      if (interactables.length === 0) {
        renderer.domElement.style.cursor = 'default';
        return;
      }
      updateMouseFromEvent(ev);
      _raycaster.setFromCamera(_mouse, camera);
      const hits = _raycaster.intersectObjects(interactables, true);

      if (hoveredSlotId) {
        const prev = slotMeshes.get(hoveredSlotId);
        if (prev) {
          (prev.material as THREE.MeshBasicMaterial).color.set('#6ED4A0');
          (prev.material as THREE.MeshBasicMaterial).opacity = 0.52;
        }
        hoveredSlotId = null;
      }

      if (hits.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        const hitData = hits[0].object.userData;
        if (hitData.interactType === 'slot' && hitData.slotId) {
          hoveredSlotId = hitData.slotId;
          const m = slotMeshes.get(hitData.slotId);
          if (m) {
            (m.material as THREE.MeshBasicMaterial).color.set('#30B578');
            (m.material as THREE.MeshBasicMaterial).opacity = 0.85;
          }
        }
      } else {
        renderer.domElement.style.cursor = 'default';
      }
    };

    const onPointerDown = (ev: PointerEvent) => {
      const interactables = getInteractables();
      if (interactables.length === 0) return;

      updateMouseFromEvent(ev);
      _raycaster.setFromCamera(_mouse, camera);
      const hits = _raycaster.intersectObjects(interactables, true);
      if (hits.length === 0) {
        if (propsRef.current.gameState.shopMode === 'edit') {
          propsRef.current.onSelectPlacedShelf(null);
        }
        return;
      }

      // Walk up parent chain to find interactType
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData?.interactType) {
        obj = obj.parent;
      }
      if (!obj) return;
      const data = obj.userData;

      if (data.interactType === 'slot' && data.slotId) {
        propsRef.current.onPlaceShelfAtSlot(data.slotId);
        const s = FLOOR_SLOTS.find((f) => f.id === data.slotId);
        if (s) spawnBurst(s.x, 0.8, s.z, '#74D9AB');
      } else if (data.interactType === 'shelf' && data.shelfId) {
        if (propsRef.current.gameState.shopMode === 'edit') {
          propsRef.current.onSelectPlacedShelf(data.shelfId);
        } else {
          propsRef.current.onClickShelfInOverview(data.shelfId);
        }
      } else if (data.interactType === 'cat') {
        propsRef.current.onPetCat();
        spawnBurst(-4.2, 1.55, -1.1, '#FF8A80');
      } else if (data.interactType === 'pallet') {
        propsRef.current.onClickPallet();
        spawnBurst(env.palletAnchor.x, 0.9, env.palletAnchor.z, '#FFE07D');
      } else if (data.interactType === 'till') {
        propsRef.current.onClickTill();
      } else if (data.interactType === 'belt-item' && data.customerId && data.itemId) {
        propsRef.current.onScanItem(data.customerId, data.itemId);
        spawnBurst(-2.79, 1.35, -1.25, '#68D391');
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // ResizeObserver for crisp viewport sizing
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Handle WebGL context loss safely
    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Software-WebGL friendly frame pacing (fenceSync + 80ms rest on software GL)
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastCameraZone: 'exterior' | 'interior' | 'edit' | 'till' =
      propsRef.current.gameState.phase === 'title' ? 'exterior' : 'interior';

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) {
        gl.flush();
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const { gameState } = propsRef.current;

      // Hide ceiling & back wall cleanly in overhead Edit Mode so nothing ever blocks the camera!
      const isEditView = gameState.phase !== 'title' && gameState.shopMode === 'edit';
      env.ceilingGroup.visible = !isEditView;
      env.backWallGroup.visible = !isEditView;

      // 1. Camera target choreography (instant clean cut across exterior<->interior wall; smooth damping inside!)
      const nextZone: 'exterior' | 'interior' | 'edit' | 'till' =
        gameState.phase === 'title'
          ? 'exterior'
          : gameState.shopMode === 'edit'
            ? 'edit'
            : gameState.shopMode === 'till'
              ? 'till'
              : 'interior';

      if (nextZone === 'exterior') {
        const sway = Math.sin(elapsed * 0.4) * 0.35;
        _camTargetPos.set(-0.3 + sway, 5.15, -17.4);
        _camTargetLook.set(0.0, 2.05, -4.6);
      } else if (nextZone === 'edit') {
        // Elevated wide view matching Screenshot 4: STAFF door on left, counter, doors, pallet, and all floor slots!
        _camTargetPos.set(0.25, 6.4, 6.2);
        _camTargetLook.set(0.15, 0.35, -1.35);
      } else if (nextZone === 'till') {
        _camTargetPos.set(-4.25, 2.05, -0.3);
        _camTargetLook.set(-2.25, 1.15, -1.25);
      } else {
        // Overview interior view matching Screenshot 3
        if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) {
          panOffset = Math.max(-1.6, panOffset - dt * 2.2);
        }
        if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) {
          panOffset = Math.min(1.8, panOffset + dt * 2.2);
        }
        _camTargetPos.set(-0.25 + panOffset, 2.38, 3.25);
        _camTargetLook.set(0.1 + panOffset * 0.6, 1.48, -4.4);
      }

      const crossedWall =
        (lastCameraZone === 'exterior' && nextZone !== 'exterior') ||
        (lastCameraZone !== 'exterior' && nextZone === 'exterior');
      const switchedMajorView = crossedWall || (isSoftwareGl && lastCameraZone !== nextZone);
      lastCameraZone = nextZone;

      if (switchedMajorView) {
        camera.position.copy(_camTargetPos);
        _curLookAt.copy(_camTargetLook);
      } else {
        const dampAlpha = 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(_camTargetPos, dampAlpha);
        _curLookAt.lerp(_camTargetLook, dampAlpha);
      }
      camera.lookAt(_curLookAt);

      // 2. Sliding Glass Doors animation (open when shop is open or customer near entrance)
      const customerNearDoor = gameState.customers.some(
        (c) => Math.abs(c.z + 4.4) < 1.8,
      );
      const doorsOpen = gameState.dayPhase === 'open' || customerNearDoor;
      const targetSlide = doorsOpen ? 0.88 : 0;
      const doorAlpha = 1 - Math.exp(-6.0 * dt);
      env.leftDoor.position.x = THREE.MathUtils.lerp(
        env.leftDoor.position.x,
        0.55 - 0.49 - targetSlide,
        doorAlpha,
      );
      env.rightDoor.position.x = THREE.MathUtils.lerp(
        env.rightDoor.position.x,
        0.55 + 0.49 + targetSlide,
        doorAlpha,
      );

      // Door sign texture toggle
      const signMat = env.doorSignMesh.material as THREE.MeshStandardMaterial;
      const expectedTex =
        gameState.dayPhase === 'open' ? env.doorSignOpenTex : env.doorSignClosedTex;
      if (signMat.map !== expectedTex) {
        signMat.map = expectedTex;
        signMat.needsUpdate = true;
      }

      // 3. Wall clock hands synced to day clock
      const mins = gameState.clockMinutes;
      env.clockMinuteHand.rotation.z = -((mins % 60) / 60) * Math.PI * 2;
      env.clockHourHand.rotation.z = -((mins / 60) / 12) * Math.PI * 2;

      // 4. Passing coral-red car cruising along street
      env.carGroup.position.x += dt * 2.8;
      if (env.carGroup.position.x > 16) {
        env.carGroup.position.x = -16;
      }

      // 5. Cute Cat idle tail sway & head tilt
      if (activeCatMesh) {
        const tail = activeCatMesh.getObjectByName('catTail');
        if (tail) tail.rotation.z = Math.sin(elapsed * 3.1) * 0.28;
        const head = activeCatMesh.getObjectByName('catHead');
        if (head) head.rotation.z = Math.sin(elapsed * 1.6) * 0.08;
      }

      // 6. Animate conveyor belt when customer is at till
      const hasTillCustomer = gameState.customers.some((c) => c.stage === 'at-till');
      if (hasTillCustomer) {
        for (const s of env.conveyorStripes) {
          s.position.z += dt * 0.35;
          if (s.position.z > 0.65) s.position.z -= 1.8;
        }
      }

      // 7. Smooth customer positions & walking leg bob
      for (const c of gameState.customers) {
        const mesh = customerMeshes.get(c.id);
        if (!mesh) continue;
        const dx = c.x - mesh.position.x;
        const dz = c.z - mesh.position.z;
        const dist = Math.hypot(dx, dz);
        mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, c.x, 1 - Math.exp(-8 * dt));
        mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, c.z, 1 - Math.exp(-8 * dt));
        if (dist > 0.02) {
          const targetRot = Math.atan2(dx, dz);
          mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, targetRot, 0.18);
          const bob = Math.abs(Math.sin(elapsed * 10)) * 0.08;
          mesh.position.y = bob;
        } else {
          mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, 0, 0.2);
          if (c.stage === 'at-till') {
            mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, -Math.PI / 2, 0.15);
          }
        }
      }

      // 8. Pooled particles update (zero allocations)
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = particlePool[i];
        if (!p.active) {
          _dummy.position.set(0, -10, 0);
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          particleInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          _dummy.position.set(0, -10, 0);
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          particleInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        p.vy -= 4.2 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const lifeT = 1 - p.age / p.life;
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.age * 5, p.age * 3, 0);
        _dummy.scale.setScalar(p.scale * lifeT);
        _dummy.updateMatrix();
        particleInst.setMatrixAt(i, _dummy.matrix);
      }
      particleInst.instanceMatrix.needsUpdate = true;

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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  // Reactive syncs into Three.js sub-groups (never re-mounting WebGL!)
  useEffect(() => {
    sceneSyncRef.current.rebuildCat?.(props.gameState.catCoatId);
  }, [props.gameState.catCoatId]);

  useEffect(() => {
    sceneSyncRef.current.rebuildShelves?.();
    sceneSyncRef.current.updateSlotsVisibility?.();
  }, [
    props.gameState.placedShelves,
    props.gameState.shopMode,
    props.gameState.phase,
    props.selectedPlacedShelfId,
  ]);

  useEffect(() => {
    sceneSyncRef.current.rebuildBoxes?.();
  }, [props.gameState.stockroom.length]);

  useEffect(() => {
    sceneSyncRef.current.rebuildCustomers?.();
    sceneSyncRef.current.rebuildBeltItems?.();
  }, [props.gameState.customers]);

  useEffect(() => {
    if (props.particleBurstNonce.count > 0) {
      sceneSyncRef.current.spawnBurst?.(
        props.particleBurstNonce.x,
        props.particleBurstNonce.y,
        props.particleBurstNonce.z,
        props.particleBurstNonce.color,
      );
    }
  }, [props.particleBurstNonce]);

  return (
    <div
      ref={mountRef}
      data-testid="shop-3d-canvas"
      className="fixed inset-0 w-full h-full z-0"
    />
  );
}
