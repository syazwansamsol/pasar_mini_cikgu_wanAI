import * as THREE from 'three';
import type { CatCoat, ProductDef, ShelfType } from '../game/types';
import {
  createChalkboardTexture,
  createCheckeredFloorTexture,
  createClapboardTexture,
  createCobblestoneTexture,
  createContactShadowTexture,
  createDoorSignTexture,
  createShopSignTexture,
  createStaffDoorSignTexture,
  createWainscotingTexture,
} from './proceduralTextures';

export interface ShopEnvironmentRefs {
  group: THREE.Group;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
  doorSignMesh: THREE.Mesh;
  doorSignOpenTex: THREE.CanvasTexture;
  doorSignClosedTex: THREE.CanvasTexture;
  clockMinuteHand: THREE.Object3D;
  clockHourHand: THREE.Object3D;
  carGroup: THREE.Group;
  catMount: THREE.Group;
  palletAnchor: THREE.Vector3;
  conveyorStripes: THREE.Mesh[];
  tillCollider: THREE.Mesh;
  palletCollider: THREE.Mesh;
  ceilingGroup: THREE.Group;
  backWallGroup: THREE.Group;
}

function makeMat(
  color: string | number,
  roughness = 0.72,
  metalness = 0.04,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

// Helper: soft grounded shadow circle (y offset >= 0.018 to avoid Z-fighting)
export function createContactShadow(
  radius: number,
  shadowTex: THREE.Texture,
): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 24);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.018;
  return mesh;
}

// Build composite 3-12+ part potted plant
function buildPottedPlant(variant: 'tulip' | 'snake' | 'cactus'): THREE.Group {
  const g = new THREE.Group();

  const potMat = makeMat(variant === 'tulip' ? '#B9B5B8' : '#D97B59', 0.8);
  const soilMat = makeMat('#5D4437', 0.95);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 14), potMat);
  pot.position.y = 0.18;
  pot.castShadow = true;
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.06, 14), potMat);
  rim.position.y = 0.36;
  g.add(rim);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), soilMat);
  soil.position.y = 0.36;
  g.add(soil);

  const leafMat = makeMat('#6EA665', 0.65);

  if (variant === 'tulip') {
    const petalColors = ['#F26B5E', '#F8C456', '#F48FB1', '#FF9F68'];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.3;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 6), leafMat);
      stem.position.set(Math.cos(ang) * 0.06, 0.54, Math.sin(ang) * 0.06);
      stem.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.1;
      g.add(stem);

      const bud = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        makeMat(petalColors[i], 0.45),
      );
      bud.scale.set(0.85, 1.25, 0.85);
      bud.position.set(Math.cos(ang) * 0.08, 0.76, Math.sin(ang) * 0.08);
      g.add(bud);
    }
  } else if (variant === 'snake') {
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.72 + (i % 2) * 0.18, 5),
        makeMat(i % 2 === 0 ? '#6EA85C' : '#588E4A', 0.6),
      );
      blade.position.set(Math.cos(ang) * 0.07, 0.66, Math.sin(ang) * 0.07);
      blade.rotation.z = Math.cos(ang) * 0.18;
      blade.rotation.x = Math.sin(ang) * 0.18;
      blade.scale.set(1.2, 1, 0.35);
      g.add(blade);
    }
  } else {
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 12),
      makeMat('#74B878', 0.7),
    );
    body.scale.set(1, 1.12, 1);
    body.position.y = 0.54;
    g.add(body);
    const flowerColors = ['#F5829D', '#FFD166', '#9B89F5'];
    for (let i = 0; i < 3; i++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        makeMat(flowerColors[i], 0.5),
      );
      const ang = (i / 3) * Math.PI * 2;
      fl.position.set(Math.cos(ang) * 0.1, 0.78, Math.sin(ang) * 0.1);
      g.add(fl);
    }
  }
  return g;
}

// Build composite 3-12 part cute low-poly coral-red car (passing on street)
function buildPassingCar(shadowTex: THREE.Texture): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = makeMat('#EB6D5E', 0.38, 0.12);
  const glassMat = makeMat('#B5DDF2', 0.15, 0.1);
  const bumperMat = makeMat('#E5DDD5', 0.35, 0.35);
  const tireMat = makeMat('#35353B', 0.85, 0.05);
  const hubMat = makeMat('#DFDCD8', 0.3, 0.5);
  const lightMat = makeMat('#FFF3C4', 0.2, 0.1, { emissive: '#FFE89E', emissiveIntensity: 0.4 });

  // Lower hull
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.68, 1.35), bodyMat);
  lower.position.y = 0.58;
  lower.castShadow = true;
  car.add(lower);

  // Upper cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.58, 1.2), bodyMat);
  cabin.position.set(-0.15, 1.15, 0);
  cabin.castShadow = true;
  car.add(cabin);

  // Front & rear windshields + side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 1.06), glassMat);
  windshield.position.set(-0.15, 1.15, 0);
  car.add(windshield);

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.4, 1.24), glassMat);
  sideWin.position.set(-0.15, 1.15, 0);
  car.add(sideWin);

  // Bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.42), bumperMat);
  frontBumper.position.set(1.42, 0.36, 0);
  car.add(frontBumper);
  const rearBumper = frontBumper.clone();
  rearBumper.position.x = -1.42;
  car.add(rearBumper);

  // Headlights
  [-0.45, 0.45].forEach((z) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), lightMat);
    hl.position.set(1.4, 0.66, z);
    car.add(hl);
  });

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 16);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12);
  [
    [0.82, 0.68],
    [0.82, -0.68],
    [-0.82, 0.68],
    [-0.82, -0.68],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.28, wz);
    car.add(wheel);

    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.28, wz);
    car.add(hub);
  });

  const shadow = createContactShadow(1.6, shadowTex);
  shadow.scale.set(1.25, 0.72, 1);
  car.add(shadow);

  return car;
}

// Build composite checkout till + conveyor + POS + pet cabinet (matching Screenshot 3 & 4)
function buildCheckoutCounter(): {
  group: THREE.Group;
  catMount: THREE.Group;
  conveyorStripes: THREE.Mesh[];
  tillCollider: THREE.Mesh;
} {
  const g = new THREE.Group();
  const mintBodyMat = makeMat('#B5D5C0', 0.65);
  const woodTopMat = makeMat('#E5B983', 0.58);
  const darkMetalMat = makeMat('#3B3D42', 0.35, 0.45);
  const beltMat = makeMat('#4A4D54', 0.85);
  const creamMat = makeMat('#FFF7EB', 0.6);

  // Main L-shaped counter body
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.92, 2.55), mintBodyMat);
  mainBody.position.set(0, 0.46, 0);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // Wood countertop
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 2.66), woodTopMat);
  counterTop.position.set(0, 0.94, 0);
  counterTop.receiveShadow = true;
  g.add(counterTop);

  // Conveyor belt bed
  const beltBed = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 1.75), beltMat);
  beltBed.position.set(0.06, 0.99, -0.2);
  g.add(beltBed);

  // Animated conveyor stripes
  const conveyorStripes: THREE.Mesh[] = [];
  const stripeGeo = new THREE.BoxGeometry(0.6, 0.015, 0.05);
  const stripeMat = makeMat('#666A73', 0.8);
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(stripeGeo, stripeMat);
    s.position.set(0.06, 1.022, -0.95 + i * 0.3);
    g.add(s);
    conveyorStripes.push(s);
  }

  // POS Monitor + Stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.25, 10), darkMetalMat);
  stand.position.set(0.28, 1.1, 0.72);
  g.add(stand);

  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.48), darkMetalMat);
  monitor.position.set(0.28, 1.32, 0.72);
  monitor.rotation.y = -0.25;
  g.add(monitor);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.3),
    makeMat('#68D391', 0.2, 0.05, { emissive: '#38A169', emissiveIntensity: 0.4 }),
  );
  screen.position.set(0.22, 1.32, 0.72);
  screen.rotation.y = -Math.PI / 2 - 0.25;
  g.add(screen);

  // Card terminal & barcode scanner
  const cardTerm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.22), darkMetalMat);
  cardTerm.position.set(-0.28, 1.04, 0.65);
  cardTerm.rotation.x = 0.25;
  g.add(cardTerm);

  const cashDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.44), creamMat);
  cashDrawer.position.set(-0.22, 1.03, 0.15);
  g.add(cashDrawer);

  // Cute retro mint radio on front end of counter
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.14), makeMat('#7CCBB0', 0.5));
  radio.position.set(0.32, 1.07, -1.12);
  g.add(radio);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), creamMat);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0.37, 1.07, -1.04);
  g.add(dial);

  // Mini desk cactus
  const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.1, 10), makeMat('#D97B59', 0.8));
  miniPot.position.set(-0.34, 1.03, -1.1);
  g.add(miniPot);
  const miniCactus = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), makeMat('#65A863', 0.7));
  miniCactus.position.set(-0.34, 1.12, -1.1);
  g.add(miniCactus);

  // Gumball dispenser jar
  const jarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 12), makeMat('#EF6351', 0.4));
  jarBase.position.set(-0.44, 1.05, 0.98);
  g.add(jarBase);
  const jarGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    makeMat('#FFFFFF', 0.15, 0.05, { transparent: true, opacity: 0.45 }),
  );
  jarGlass.position.set(-0.44, 1.22, 0.98);
  g.add(jarGlass);

  // Adjacent Pet Cabinet (with red pet bowl & raised cushion where the 3D cat sits!)
  const petCabinet = new THREE.Group();
  petCabinet.position.set(-1.35, 0, 0.15);

  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.86, 1.22), woodTopMat);
  cabBody.position.y = 0.43;
  cabBody.castShadow = true;
  petCabinet.add(cabBody);

  const cabFront = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 1.06), mintBodyMat);
  cabFront.position.set(0.37, 0.43, 0);
  petCabinet.add(cabFront);

  // Paw print accent on pet cabinet
  const pawPad = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12), makeMat('#EA7163', 0.6));
  pawPad.rotation.z = Math.PI / 2;
  pawPad.position.set(0.39, 0.42, 0.22);
  petCabinet.add(pawPad);

  // Food bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 14), makeMat('#EA6958', 0.45));
  bowl.position.set(0.02, 0.9, 0.34);
  petCabinet.add(bowl);

  // Cat cushion pedestal
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.08, 16), makeMat('#D9564A', 0.75));
  cushion.position.set(0, 0.9, -0.22);
  petCabinet.add(cushion);

  const catMount = new THREE.Group();
  catMount.position.set(0, 0.94, -0.22);
  catMount.rotation.y = Math.PI * 0.42;
  petCabinet.add(catMount);

  g.add(petCabinet);

  // Invisible click proxy for clicking the checkout counter
  const tillCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 2.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  tillCollider.position.set(0, 0.75, 0);
  tillCollider.userData = { interactType: 'till' };
  g.add(tillCollider);

  return { group: g, catMount, conveyorStripes, tillCollider };
}

// Build composite 3D Cat Mascot matching all 12 coats from Screenshot 1!
export function buildCatModel(coat: CatCoat): THREE.Group {
  const cat = new THREE.Group();
  cat.userData = { interactType: 'cat' };

  const bodyMat = makeMat(coat.bodyHex, 0.78);
  const secMat = makeMat(coat.secondaryHex, 0.78);
  const earInnerMat = makeMat(coat.earInnerHex, 0.7);
  const stripeMat = makeMat(coat.stripeHex, 0.8);
  const collarMat = makeMat(coat.collarHex, 0.45);
  const eyeMat = makeMat('#2E221D', 0.15, 0.1);
  const cheekMat = makeMat('#F79A9A', 0.6);
  const bellMat = makeMat('#F6C945', 0.25, 0.75);

  // Sitting torso
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), bodyMat);
  body.scale.set(0.95, 1.18, 1.05);
  body.position.set(0, 0.21, -0.02);
  body.castShadow = true;
  cat.add(body);

  // Chest fluff
  const chest = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10),
    coat.pattern === 'tuxedo' || coat.pattern === 'stripes' ? secMat : bodyMat,
  );
  chest.position.set(0, 0.22, 0.11);
  cat.add(chest);

  // Front paws
  [-0.08, 0.08].forEach((px) => {
    const paw = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.042, 0.1, 6, 10),
      coat.pattern === 'tuxedo' ? secMat : bodyMat,
    );
    paw.position.set(px, 0.09, 0.11);
    cat.add(paw);
  });

  // Collar + gold bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.024, 8, 18), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.36, 0.02);
  cat.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), bellMat);
  bell.position.set(0, 0.34, 0.16);
  cat.add(bell);

  // Head group (for cute gentle bobbing)
  const headGroup = new THREE.Group();
  headGroup.name = 'catHead';
  headGroup.position.set(0, 0.5, 0.04);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), bodyMat);
  head.scale.set(1.1, 0.94, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Pattern markings on head
  if (coat.pattern === 'stripes') {
    [-0.055, 0, 0.055].forEach((sx, idx) => {
      const st = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.07 - Math.abs(idx - 1) * 0.015, 0.04),
        stripeMat,
      );
      st.position.set(sx, 0.145, 0.11);
      st.rotation.x = -0.35;
      headGroup.add(st);
    });
  } else if (coat.pattern === 'calico' || coat.pattern === 'split') {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), secMat);
    patch.position.set(0.08, 0.05, 0.05);
    headGroup.add(patch);
  } else if (coat.pattern === 'siamese') {
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), secMat);
    mask.scale.set(1.1, 0.78, 0.6);
    mask.position.set(0, -0.02, 0.12);
    headGroup.add(mask);
  }

  // Ears (outer + inner pink)
  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.072, 0.135, 4),
      coat.pattern === 'siamese' ? secMat : bodyMat,
    );
    earOuter.position.set(side * 0.125, 0.165, 0);
    earOuter.rotation.z = -side * 0.24;
    earOuter.rotation.y = Math.PI / 4;
    headGroup.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.085, 4), earInnerMat);
    earInner.position.set(side * 0.125, 0.155, 0.032);
    earInner.rotation.z = -side * 0.24;
    earInner.rotation.y = Math.PI / 4;
    headGroup.add(earInner);
  });

  // Eyes, pink cheeks, tiny nose
  [-0.072, 0.072].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), eyeMat);
    eye.position.set(ex, 0.015, 0.165);
    headGroup.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(ex * 1.45, -0.032, 0.155);
    headGroup.add(cheek);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), earInnerMat);
  nose.position.set(0, -0.018, 0.182);
  headGroup.add(nose);

  cat.add(headGroup);

  // Tail (sways in animation loop)
  const tailPivot = new THREE.Group();
  tailPivot.name = 'catTail';
  tailPivot.position.set(0, 0.12, -0.18);
  const tailMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.035, 0.22, 6, 10),
    coat.pattern === 'siamese' ? secMat : bodyMat,
  );
  tailMesh.position.set(0, 0.12, -0.07);
  tailMesh.rotation.x = -0.55;
  tailPivot.add(tailMesh);
  cat.add(tailPivot);

  // Invisible easier click proxy for petting
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.85, 0.55),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.y = 0.42;
  hitBox.userData = { interactType: 'cat' };
  cat.add(hitBox);

  return cat;
}

// Build complete Shop Interior + Exterior Street Environment matching all 5 screenshots
export function buildShopEnvironment(
  shopName: string,
  maxAnisotropy: number,
): ShopEnvironmentRefs {
  const group = new THREE.Group();
  const shadowTex = createContactShadowTexture();

  // Floor textures
  const checkerTex = createCheckeredFloorTexture(maxAnisotropy);
  const cobbleTex = createCobblestoneTexture(maxAnisotropy);
  const wainscotTex = createWainscotingTexture(maxAnisotropy);
  const clapboardTex = createClapboardTexture(maxAnisotropy);
  const shopSignTex = createShopSignTexture(shopName, maxAnisotropy);
  const doorSignOpenTex = createDoorSignTexture(true, maxAnisotropy);
  const doorSignClosedTex = createDoorSignTexture(false, maxAnisotropy);
  const chalkTex = createChalkboardTexture(maxAnisotropy);
  const staffSignTex = createStaffDoorSignTexture();

  // Palette materials
  const peachWallMat = makeMat('#FDE0C6', 0.85);
  const upperFacadeMat = makeMat('#E5C3B6', 0.82);
  const coralTrimMat = makeMat('#EA6F5E', 0.55);
  const tealFrameMat = makeMat('#3F7F7D', 0.55);
  const woodMat = makeMat('#D9A56C', 0.7);
  const whiteTrimMat = makeMat('#F7F1E8', 0.65);
  const glassMat = makeMat('#D7F2F7', 0.12, 0.08, {
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  // 1. INTERIOR FLOOR (11m wide x 9m deep, centered at x=0, z=0)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(11.2, 9.2),
    makeMat(0xffffff, 0.72, 0.04, { map: checkerTex }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle ceiling & pendant lamps (hidden cleanly in overhead Edit Mode)
  const ceilingGroup = new THREE.Group();
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 9.4),
    makeMat('#FFF3E3', 0.9),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.85;
  ceilingGroup.add(ceiling);

  // Hanging golden pendant lamps positioned near front entrance transom
  [-3.2, 0.55, 3.6].forEach((lx) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), makeMat('#4A3A32', 0.7));
    cord.position.set(lx, 3.58, -3.55);
    ceilingGroup.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 14), makeMat('#E2C06C', 0.35, 0.35));
    shade.position.set(lx, 3.24, -3.55);
    ceilingGroup.add(shade);
  });
  group.add(ceilingGroup);

  // 2. INTERIOR WALLS (Back wall at z=4.5, Left wall at x=-5.5, Right wall at x=5.5)
  const wainscotMat = makeMat(0xffffff, 0.75, 0.02, { map: wainscotTex });

  // Back wall (grouped so overhead Edit Mode camera looking from +Z never gets blocked!)
  const backWallGroup = new THREE.Group();
  const backUpper = new THREE.Mesh(new THREE.BoxGeometry(11.4, 2.5, 0.25), peachWallMat);
  backUpper.position.set(0, 2.6, 4.55);
  backWallGroup.add(backUpper);
  const backLower = new THREE.Mesh(new THREE.BoxGeometry(11.3, 1.35, 0.28), wainscotMat);
  backLower.position.set(0, 0.675, 4.52);
  backWallGroup.add(backLower);
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.12, 0.32), coralTrimMat);
  backTrim.position.set(0, 0.06, 4.5);
  backWallGroup.add(backTrim);
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.08, 0.32), coralTrimMat);
  backRail.position.set(0, 1.36, 4.5);
  backWallGroup.add(backRail);
  group.add(backWallGroup);

  // Left wall
  const leftUpper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.5, 9.2), peachWallMat);
  leftUpper.position.set(-5.55, 2.6, 0);
  group.add(leftUpper);
  const leftLower = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 9.1), wainscotMat);
  leftLower.position.set(-5.52, 0.675, 0);
  group.add(leftLower);
  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 9.1), coralTrimMat);
  leftBase.position.set(-5.5, 0.06, 0);
  group.add(leftBase);

  // Right wall
  const rightUpper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.5, 9.2), peachWallMat);
  rightUpper.position.set(5.55, 2.6, 0);
  group.add(rightUpper);
  const rightLower = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 9.1), wainscotMat);
  rightLower.position.set(5.52, 0.675, 0);
  group.add(rightLower);
  const rightBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 9.1), coralTrimMat);
  rightBase.position.set(5.5, 0.06, 0);
  group.add(rightBase);

  // STAFF Door on Left Wall (matching Screenshot 4!)
  const staffDoorGroup = new THREE.Group();
  staffDoorGroup.position.set(-5.38, 0, 1.8);
  staffDoorGroup.rotation.y = Math.PI / 2;
  const staffFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.38, 0.1), coralTrimMat);
  staffFrame.position.y = 1.19;
  staffDoorGroup.add(staffFrame);
  const staffLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.22, 0.12), tealFrameMat);
  staffLeaf.position.y = 1.12;
  staffDoorGroup.add(staffLeaf);
  const staffHandle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), makeMat('#E8C064', 0.3, 0.6));
  staffHandle.position.set(0.42, 1.05, 0.08);
  staffDoorGroup.add(staffHandle);
  const staffSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.25, 0.06),
    makeMat(0xffffff, 0.6, 0.05, { map: staffSignTex }),
  );
  staffSign.position.set(0, 2.52, 0.04);
  staffDoorGroup.add(staffSign);
  group.add(staffDoorGroup);

  // Corkboard with colorful pinned notes on Left Wall
  const corkGroup = new THREE.Group();
  corkGroup.position.set(-5.36, 2.0, -0.3);
  corkGroup.rotation.y = Math.PI / 2;
  const corkFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.95, 0.06), woodMat);
  corkGroup.add(corkFrame);
  const corkInner = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.82, 0.07), makeMat('#C89D70', 0.9));
  corkGroup.add(corkInner);
  const noteColors = ['#FFF3A6', '#B3D9FF', '#F8C4C4', '#D1F2C4'];
  [
    [-0.36, 0.14],
    [0.05, 0.18],
    [0.34, -0.08],
    [-0.2, -0.16],
  ].forEach(([nx, ny], idx) => {
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.08), makeMat(noteColors[idx], 0.8));
    note.position.set(nx, ny, 0.01);
    note.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.08;
    corkGroup.add(note);
  });
  group.add(corkGroup);

  // Wall Clock on Left Wall (animated hands!)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-5.36, 2.65, -2.0);
  clockGroup.rotation.y = Math.PI / 2;
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 20), tealFrameMat);
  clockRim.rotation.x = Math.PI / 2;
  clockGroup.add(clockRim);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), whiteTrimMat);
  clockFace.rotation.x = Math.PI / 2;
  clockGroup.add(clockFace);

  const clockHourHand = new THREE.Group();
  clockHourHand.position.z = 0.05;
  const hhMesh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.015), makeMat('#3B2E28', 0.5));
  hhMesh.position.y = 0.06;
  clockHourHand.add(hhMesh);
  clockGroup.add(clockHourHand);

  const clockMinuteHand = new THREE.Group();
  clockMinuteHand.position.z = 0.055;
  const mhMesh = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.2, 0.015), coralTrimMat);
  mhMesh.position.y = 0.09;
  clockMinuteHand.add(mhMesh);
  clockGroup.add(clockMinuteHand);
  group.add(clockGroup);

  // 3. FRONT GLASS WALL & STOREFRONT FACADE (at z = -4.5)
  // Left wall section (x: -5.5 to -1.7)
  const frontLeftLower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 0.28), wainscotMat);
  frontLeftLower.position.set(-3.6, 0.675, -4.42);
  group.add(frontLeftLower);
  const frontLeftUpper = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.5, 0.28), peachWallMat);
  frontLeftUpper.position.set(-3.6, 2.6, -4.42);
  group.add(frontLeftUpper);
  // Exterior clapboard over front left
  const extClapLeft = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 3.2, 0.08),
    makeMat(0xffffff, 0.72, 0.02, { map: clapboardTex }),
  );
  extClapLeft.position.set(-3.6, 1.6, -4.58);
  group.add(extClapLeft);

  // Right wall section (x: 2.8 to 5.5)
  const frontRightLower = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.35, 0.28), wainscotMat);
  frontRightLower.position.set(4.15, 0.675, -4.42);
  group.add(frontRightLower);
  const frontRightUpper = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.5, 0.28), peachWallMat);
  frontRightUpper.position.set(4.15, 2.6, -4.42);
  group.add(frontRightUpper);
  const extClapRight = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 3.2, 0.08),
    makeMat(0xffffff, 0.72, 0.02, { map: clapboardTex }),
  );
  extClapRight.position.set(4.15, 1.6, -4.58);
  group.add(extClapRight);

  // Transom header beam above glass entrance (x: -1.7 to 2.8)
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.82, 0.34), tealFrameMat);
  frontHeader.position.set(0.55, 3.45, -4.46);
  group.add(frontHeader);

  // Teal storefront window & door frame pillars
  [-1.68, -0.52, 1.62, 2.78].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.15, 0.34), tealFrameMat);
    pillar.position.set(px, 1.575, -4.46);
    group.add(pillar);
  });

  // Left & Right side display windows (x: -1.68..-0.52 and x: 1.62..2.78)
  [-1.1, 2.2].forEach((wx) => {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.62, 0.32), tealFrameMat);
    sill.position.set(wx, 0.31, -4.46);
    group.add(sill);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 2.35), glassMat);
    pane.position.set(wx, 1.82, -4.46);
    pane.renderOrder = 3;
    group.add(pane);
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.42), whiteTrimMat);
    ledge.position.set(wx, 0.64, -4.42);
    group.add(ledge);
  });

  // Animated Coral-Framed Sliding Glass Doors (center x = 0.55, gap width = 2.0m)
  const makeDoorLeaf = (side: -1 | 1) => {
    const leaf = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.75, 0.07), coralTrimMat);
    outer.position.y = 1.38;
    // Hollow glass appearance via front/back panes + frame rails
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 0.09), coralTrimMat);
    topRail.position.y = 2.72;
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.09), coralTrimMat);
    botRail.position.y = 0.08;
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 0.09), coralTrimMat);
    leftRail.position.set(-0.44, 1.38, 0);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 0.09), coralTrimMat);
    rightRail.position.set(0.44, 1.38, 0);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 2.52), glassMat);
    glass.position.y = 1.4;
    glass.renderOrder = 4;

    leaf.add(topRail, botRail, leftRail, rightRail, glass);
    // Subtle decorative safety dots across glass
    for (let d = -2; d <= 2; d++) {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.032, 8), whiteTrimMat);
      dot.position.set(d * 0.15, 1.32, 0.05);
      leaf.add(dot);
    }
    leaf.position.set(0.55 + side * 0.49, 0, -4.46);
    return leaf;
  };
  const leftDoor = makeDoorLeaf(-1);
  const rightDoor = makeDoorLeaf(1);
  group.add(leftDoor, rightDoor);

  // Hanging "TUTUP" / "BUKA" Sign in right window (visible both inside and outside!)
  const doorSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.44, 0.05),
    makeMat(0xffffff, 0.5, 0.05, { map: doorSignClosedTex }),
  );
  doorSignMesh.position.set(2.2, 2.1, -4.34);
  group.add(doorSignMesh);

  // Hanging pastel flower garland across front interior window
  const garlandColors = ['#F49BB4', '#FFE07D', '#9AD9C2', '#B7A4F5'];
  for (let i = 0; i < 12; i++) {
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      makeMat(garlandColors[i % garlandColors.length], 0.5),
    );
    const t = i / 11;
    fl.position.set(-1.5 + t * 4.1, 2.95 - Math.sin(t * Math.PI) * 0.18, -4.25);
    group.add(fl);
  }

  // Red Entrance Doormat (offset Y = 0.025 to prevent Z-fighting)
  const matBorder = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.025, 0.92), whiteTrimMat);
  matBorder.position.set(0.55, 0.015, -3.72);
  group.add(matBorder);
  const doormat = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.032, 0.72), coralTrimMat);
  doormat.position.set(0.55, 0.022, -3.72);
  group.add(doormat);

  // Wooden Delivery Pallet on front-right inside shop
  const palletGroup = new THREE.Group();
  palletGroup.position.set(2.45, 0, -3.45);
  for (let s = 0; s < 4; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.05, 0.18), woodMat);
    slat.position.set(0, 0.14, -0.33 + s * 0.22);
    slat.castShadow = true;
    slat.receiveShadow = true;
    palletGroup.add(slat);
  }
  [-0.48, 0, 0.48].forEach((bx) => {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.88), makeMat('#B5834C', 0.8));
    runner.position.set(bx, 0.06, 0);
    palletGroup.add(runner);
  });
  const palletCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.2, 1.1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  palletCollider.position.y = 0.6;
  palletCollider.userData = { interactType: 'pallet' };
  palletGroup.add(palletCollider);
  group.add(palletGroup);

  // Interior Potted Plants (tulips near entrance, snake plant near right wall)
  const tulipPot = buildPottedPlant('tulip');
  tulipPot.position.set(-0.75, 0, -3.6);
  group.add(tulipPot);

  const snakePot = buildPottedPlant('snake');
  snakePot.position.set(4.55, 0, -3.55);
  group.add(snakePot);

  // Light switch next to front window
  const lightSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.05), coralTrimMat);
  lightSwitch.position.set(-2.05, 1.8, -4.25);
  group.add(lightSwitch);
  const swInner = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.06), whiteTrimMat);
  swInner.position.set(-2.05, 1.8, -4.24);
  group.add(swInner);

  // 4. EXTERIOR UPPER BUILDING FACADE, STRIPED AWNING & SIGNBOARD (matching Screenshot 5!)
  const upperStory = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.6, 0.5), upperFacadeMat);
  upperStory.position.set(0, 5.2, -4.62);
  group.add(upperStory);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.28, 0.72), whiteTrimMat);
  cornice.position.set(0, 3.45, -4.72);
  group.add(cornice);

  // Upper shuttered windows + flower boxes
  [-4.2, -1.5, 1.5, 4.2].forEach((wx) => {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.65, 0.14), whiteTrimMat);
    winFrame.position.set(wx, 5.15, -4.88);
    group.add(winFrame);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 0.16), makeMat('#C8DBE8', 0.25));
    winPane.position.set(wx, 5.15, -4.89);
    group.add(winPane);
    // Teal shutters
    [-0.86, 0.86].forEach((sx) => {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.12), tealFrameMat);
      shutter.position.set(wx + sx, 5.15, -4.88);
      group.add(shutter);
    });
    // Window flower box
    const fbox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.3, 0.34), coralTrimMat);
    fbox.position.set(wx, 4.22, -5.0);
    group.add(fbox);
    for (let f = -2; f <= 2; f++) {
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        makeMat(garlandColors[(Math.abs(f) + Math.round(wx + 5)) % garlandColors.length], 0.55),
      );
      bloom.position.set(wx + f * 0.24, 4.44, -5.02);
      group.add(bloom);
    }
  });

  // Striped Coral & Cream Awning over Entrance
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0.55, 3.22, -5.18);
  for (let i = 0; i < 10; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.14, 1.25),
      i % 2 === 0 ? coralTrimMat : whiteTrimMat,
    );
    stripe.position.set(-2.16 + i * 0.48, 0, 0);
    stripe.rotation.x = 0.36;
    stripe.castShadow = true;
    awningGroup.add(stripe);
  }
  group.add(awningGroup);

  // Exterior Shop Signboard: "Pasar Mini Cikgu Syazwan Samsol"
  const signboard = new THREE.Mesh(
    new THREE.BoxGeometry(3.45, 1.12, 0.14),
    makeMat(0xffffff, 0.55, 0.04, { map: shopSignTex }),
  );
  signboard.position.set(-3.45, 2.38, -4.72);
  signboard.rotation.y = Math.PI; // Faces exterior camera (-Z)
  group.add(signboard);

  // 5 Golden Stars above signboard
  for (let st = 0; st < 5; st++) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      makeMat('#F5C84B', 0.35, 0.45),
    );
    star.position.set(-4.35 + st * 0.45, 3.12, -4.72);
    group.add(star);
  }

  // 5. EXTERIOR SIDEWALK, STREET, NEIGHBORING BAKERY & OPPOSITE SHOPS
  // Wide cobblestone sidewalk
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 5.2),
    makeMat(0xffffff, 0.85, 0.02, { map: cobbleTex }),
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, -0.02, -7.1);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  // Curb
  const curb = new THREE.Mesh(new THREE.BoxGeometry(36, 0.16, 0.25), makeMat('#CFC7BE', 0.85));
  curb.position.set(0, -0.06, -9.65);
  group.add(curb);

  // Asphalt street
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 8.5),
    makeMat('#6D727A', 0.88),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.14, -13.9);
  road.receiveShadow = true;
  group.add(road);

  // Zebra crossing stripes (visible both from exterior & through interior glass doors!)
  for (let z = 0; z < 5; z++) {
    const zebra = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.45), makeMat('#ECE8E1', 0.85));
    zebra.rotation.x = -Math.PI / 2;
    zebra.position.set(0.55, -0.115, -10.8 - z * 0.85);
    group.add(zebra);
  }

  // Neighboring Purple Bakery on the right exterior (x: 5.8..12.2)
  const bakeryWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 7.2, 4.0), makeMat('#7E6B9E', 0.78));
  bakeryWall.position.set(8.8, 3.6, -2.5);
  group.add(bakeryWall);
  // Purple-and-white awning
  for (let i = 0; i < 8; i++) {
    const bStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.14, 1.3),
      makeMat(i % 2 === 0 ? '#7862A3' : '#FAF6F0', 0.6),
    );
    bStripe.position.set(6.5 + i * 0.52, 3.1, -5.15);
    bStripe.rotation.x = 0.36;
    group.add(bStripe);
  }
  // Bakery outdoor bread crate
  const breadCrate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.8), woodMat);
  breadCrate.position.set(7.4, 0.36, -5.3);
  group.add(breadCrate);
  for (let b = 0; b < 4; b++) {
    const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 6, 8), makeMat('#D99B4E', 0.75));
    loaf.rotation.z = Math.PI / 2;
    loaf.position.set(6.95 + b * 0.3, 0.78, -5.3);
    group.add(loaf);
  }

  // Opposite-street buildings (Flower shop & Purple Cafe visible through glass doors!)
  const oppSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(36, 4.5), makeMat('#D2C9BF', 0.88));
  oppSidewalk.rotation.x = -Math.PI / 2;
  oppSidewalk.position.set(0, -0.02, -19.8);
  group.add(oppSidewalk);

  const oppFlowerShop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 3.2), makeMat('#E5D5C3', 0.82));
  oppFlowerShop.position.set(-2.5, 2.6, -22.2);
  group.add(oppFlowerShop);
  const oppDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.2), makeMat('#42734D', 0.65));
  oppDoor.position.set(-0.5, 1.2, -20.55);
  group.add(oppDoor);

  const oppCafe = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 3.2), makeMat('#9785B8', 0.82));
  oppCafe.position.set(4.8, 2.6, -22.2);
  group.add(oppCafe);

  // Exterior Sidewalk Props (matching Screenshot 5):
  // Outdoor wooden fruit display crates
  const crateBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 0.75), woodMat);
  crateBase.position.set(-2.05, 0.39, -5.25);
  crateBase.castShadow = true;
  group.add(crateBase);
  const fruitColors = ['#76B852', '#F5D042', '#E55046', '#F49338'];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const fColor = fruitColors[row * 2 + col];
      for (let i = 0; i < 4; i++) {
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), makeMat(fColor, 0.45));
        fruit.position.set(-2.75 + col * 1.05 + i * 0.22, 0.84 + row * 0.22, -5.12 - row * 0.26);
        group.add(fruit);
      }
    }
  }

  // Chalkboard A-frame
  const chalkFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.08, 0.1), woodMat);
  chalkFrame.position.set(-3.95, 0.56, -5.45);
  chalkFrame.rotation.y = Math.PI + 0.22;
  group.add(chalkFrame);
  const chalkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 0.94),
    makeMat(0xffffff, 0.85, 0, { map: chalkTex }),
  );
  chalkFace.position.set(-3.95, 0.56, -5.51);
  chalkFace.rotation.y = Math.PI + 0.22;
  group.add(chalkFace);

  // Wooden bench on left sidewalk
  const bench = new THREE.Group();
  bench.position.set(-6.1, 0, -5.9);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.55), woodMat);
  seat.position.y = 0.46;
  bench.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.08), woodMat);
  back.position.set(0, 0.78, 0.24);
  bench.add(back);
  [-0.72, 0.72].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.5), makeMat('#4A4A52', 0.6));
    leg.position.set(lx, 0.23, 0);
    bench.add(leg);
  });
  group.add(bench);

  // Potted exterior cacti
  [-4.65, -3.25, -0.75, 3.05].forEach((cx) => {
    const cPot = buildPottedPlant('cactus');
    cPot.position.set(cx, 0, -5.55);
    group.add(cPot);
  });

  // Dark iron street lamps
  [-5.7, 5.7].forEach((lx) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, -8.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 10), makeMat('#2F323A', 0.45, 0.5));
    pole.position.y = 2.2;
    lamp.add(pole);
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.18, 0.52, 6),
      makeMat('#FFF4C8', 0.2, 0.1, { emissive: '#FFE8A0', emissiveIntensity: 0.45 }),
    );
    lantern.position.y = 4.55;
    lamp.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), makeMat('#2F323A', 0.45, 0.5));
    cap.position.y = 4.92;
    lamp.add(cap);
    group.add(lamp);
  });

  // 6. CHECKOUT COUNTER & CAT STAND
  const checkout = buildCheckoutCounter();
  checkout.group.position.set(-2.85, 0, -1.05);
  group.add(checkout.group);

  // 7. PASSING CORAL-RED CAR (starts right in frame on Title Screen like Screenshot 5!)
  const carGroup = buildPassingCar(shadowTex);
  carGroup.position.set(-4.2, -0.14, -11.4);
  group.add(carGroup);

  return {
    group,
    leftDoor,
    rightDoor,
    doorSignMesh,
    doorSignOpenTex,
    doorSignClosedTex,
    clockMinuteHand,
    clockHourHand,
    carGroup,
    catMount: checkout.catMount,
    palletAnchor: new THREE.Vector3(2.45, 0.18, -3.45),
    conveyorStripes: checkout.conveyorStripes,
    tillCollider: checkout.tillCollider,
    palletCollider,
    ceilingGroup,
    backWallGroup,
  };
}

// Build composite 3D Product Mesh (for shelves & checkout conveyor belt)
export function buildProductItemMesh(product: ProductDef): THREE.Group {
  const g = new THREE.Group();
  const mainMat = makeMat(product.primaryColor, 0.55);
  const accMat = makeMat(product.secondaryColor, 0.48);

  if (product.shape === 'can') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 12), mainMat);
    can.position.y = 0.11;
    g.add(can);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.11, 12), accMat);
    label.position.y = 0.11;
    g.add(label);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.015, 12), makeMat('#CFD6DE', 0.3, 0.65));
    lid.position.y = 0.222;
    g.add(lid);
  } else if (product.shape === 'bottle') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.24, 12), mainMat);
    body.position.y = 0.12;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.075, 0.08, 10), mainMat);
    neck.position.y = 0.27;
    g.add(neck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 10), accMat);
    cap.position.y = 0.32;
    g.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 12), accMat);
    band.position.y = 0.12;
    g.add(band);
  } else if (product.shape === 'fruit') {
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), mainMat);
    apple.scale.set(1, 0.92, 1);
    apple.position.y = 0.09;
    g.add(apple);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.03), accMat);
    leaf.position.set(0.03, 0.18, 0);
    leaf.rotation.z = 0.35;
    g.add(leaf);
  } else if (product.shape === 'pastry') {
    const bun = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.14, 6, 10), mainMat);
    bun.rotation.z = Math.PI / 2;
    bun.position.y = 0.085;
    g.add(bun);
    const glaze = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.09), accMat);
    glaze.position.y = 0.145;
    g.add(glaze);
  } else if (product.shape === 'box') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 0.12), mainMat);
    box.position.y = 0.125;
    g.add(box);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.186, 0.08, 0.124), accMat);
    stripe.position.y = 0.15;
    g.add(stripe);
  } else {
    // Pantry bag (Pasta, Beras, Tepung, Gula)
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.25, 0.11), mainMat);
    bag.position.y = 0.125;
    g.add(bag);
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.07), accMat);
    fold.position.y = 0.265;
    g.add(fold);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.118), accMat);
    badge.position.y = 0.12;
    g.add(badge);
  }

  return g;
}

// Build composite 3-12 part Shelf Model + populate 3D stock items!
export function buildShelfModel(
  shelfDef: ShelfType,
  product: ProductDef | undefined,
  quantity: number,
  shelfId: string,
): THREE.Group {
  const g = new THREE.Group();
  g.userData = { interactType: 'shelf', shelfId };

  const w = shelfDef.width;
  const d = shelfDef.depth;
  const h = shelfDef.height;

  const woodFrameMat = makeMat(shelfDef.id === 'fridge' ? '#EEF4F8' : '#E2B47D', 0.65);
  const accentMat = makeMat(shelfDef.accentHex, 0.55);
  const backMat = makeMat(shelfDef.id === 'fridge' ? '#D6ECFA' : '#F4E5CE', 0.72);

  // Base plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), accentMat);
  base.position.y = 0.08;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Side pillars
  [-w / 2 + 0.055, w / 2 - 0.055].forEach((px) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.09, h, d), woodFrameMat);
    side.position.set(px, h / 2, 0);
    side.castShadow = true;
    g.add(side);
  });

  // Back panel
  const back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, h - 0.1, 0.06), backMat);
  back.position.set(0, h / 2, -d / 2 + 0.04);
  g.add(back);

  // Header sign cap
  const header = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.22, d + 0.04), accentMat);
  header.position.set(0, h + 0.06, 0);
  header.castShadow = true;
  g.add(header);

  // Shelves / tiers
  const tierCount = shelfDef.id === 'produce_stand' ? 2 : 3;
  const tierYs: number[] = [];
  for (let t = 0; t < tierCount; t++) {
    const ty = 0.38 + t * ((h - 0.55) / tierCount);
    tierYs.push(ty);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.06, d - 0.08), woodFrameMat);
    board.position.set(0, ty, 0.02);
    if (shelfDef.id === 'produce_stand') board.rotation.x = 0.16;
    board.receiveShadow = true;
    g.add(board);

    // Price rail trim on front edge
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.05, 0.025), makeMat('#FFF7EB', 0.5));
    rail.position.set(0, ty + 0.01, d / 2 - 0.02);
    g.add(rail);
  }

  // Transparent glass front for Fridge
  if (shelfDef.id === 'fridge') {
    const glassDoor = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.16, h - 0.26),
      makeMat('#CBEFFF', 0.12, 0.08, {
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    );
    glassDoor.position.set(0, h / 2, d / 2 + 0.01);
    glassDoor.renderOrder = 3;
    g.add(glassDoor);
  }

  // Populate visible 3D product items across tiers based on live quantity!
  if (product && quantity > 0) {
    const cols = shelfDef.width > 1.8 ? 6 : 4;
    const maxVisible = tierCount * cols;
    const ratio = Math.min(1, quantity / Math.max(1, shelfDef.maxStock));
    const visibleCount = Math.max(1, Math.round(ratio * maxVisible));

    let placed = 0;
    for (let t = 0; t < tierCount && placed < visibleCount; t++) {
      for (let c = 0; c < cols && placed < visibleCount; c++) {
        const itemMesh = buildProductItemMesh(product);
        const span = w - 0.42;
        const ix = -span / 2 + (c / (cols - 1)) * span;
        itemMesh.position.set(ix, tierYs[t] + 0.03, 0.04);
        g.add(itemMesh);
        placed++;
      }
    }
  }

  // Click collider for easy restocking or editing
  const collider = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.12, h + 0.2, d + 0.15),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  collider.position.y = h / 2;
  collider.userData = { interactType: 'shelf', shelfId };
  g.add(collider);

  return g;
}

// Build composite 3D Cardboard Delivery Box for the Pallet
export function buildDeliveryBox(): THREE.Group {
  const g = new THREE.Group();
  const cardMat = makeMat('#D9A875', 0.85);
  const tapeMat = makeMat('#F5E2C4', 0.55);
  const labelMat = makeMat('#FFFBF2', 0.7);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.36), cardMat);
  box.position.y = 0.17;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.02, 0.08), tapeMat);
  tape.position.y = 0.345;
  g.add(tape);

  const label = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.015), labelMat);
  label.position.set(0.08, 0.2, 0.185);
  g.add(label);

  return g;
}

// Build composite 3-12 part stylized Neighborhood Customer
export function buildCustomerModel(
  shirtHex: string,
  hairHex: string,
  skinHex: string,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();

  const skinMat = makeMat(skinHex, 0.75);
  const shirtMat = makeMat(shirtHex, 0.68);
  const pantsMat = makeMat('#4D5A6E', 0.82);
  const hairMat = makeMat(hairHex, 0.78);
  const eyeMat = makeMat('#2B201B', 0.2);

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 6, 8), pantsMat);
  leftLeg.name = 'leftLeg';
  leftLeg.position.set(-0.11, 0.28, 0);
  g.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 6, 8), pantsMat);
  rightLeg.name = 'rightLeg';
  rightLeg.position.set(0.11, 0.28, 0);
  g.add(rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.38, 8, 12), shirtMat);
  torso.position.y = 0.84;
  torso.castShadow = true;
  g.add(torso);

  // Arms
  [-0.28, 0.28].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.3, 6, 8), shirtMat);
    arm.position.set(ax, 0.86, 0);
    arm.rotation.z = ax < 0 ? 0.15 : -0.15;
    g.add(arm);
  });

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skinMat);
  head.position.y = 1.38;
  head.castShadow = true;
  g.add(head);

  // Hair cap
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 1.41, -0.02);
  g.add(hair);

  // Eyes
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
    eye.position.set(ex, 1.39, 0.195);
    g.add(eye);
  });

  // Cute shopping basket carried in right hand
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), makeMat('#F06454', 0.55));
  basket.position.set(0.36, 0.62, 0.12);
  g.add(basket);

  const shadow = createContactShadow(0.38, shadowTex);
  g.add(shadow);

  return g;
}
