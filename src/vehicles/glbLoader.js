// =============================================================================
// WASTELAND RUN — Optimized Real 3D GLB Vehicle Loader + 3D Drivers
// Uses studio-grade ferrari.glb for ALL 6 racers (drops broken rig_truck.glb!),
// seats a visible 3D helmeted driver gripping the wheel inside EVERY cockpit,
// uses fast WebGL-friendly MeshStandardMaterial (ZERO crashes / ZERO lag!),
// shares geometry cleanly, and adds subtle desert combat bullbars & nitro FX.
// =============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildVehicleVisual } from './geometry.js';
import { buildDoctorDoomDriver, attachDoomsdayCarGear } from './doomBuilder.js';
import {
  buildArthurMorganDriver,
  buildHeatherMasonDriver,
  buildLeonKennedyDriver,
  getDriverFPPalette
} from './drivers.js';

export async function preloadVehicleModels(onProgress) {
  const draco = new DRACOLoader();
  draco.setDecoderPath('./draco/gltf/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  if (onProgress) onProgress('Loading 3D Ferrari models...');
  const ferrari = await new Promise((resolve) => {
    loader.load('./assets/models/ferrari.glb', gltf => resolve(gltf.scene), undefined, () => resolve(null));
  });
  draco.dispose();

  // Pre-normalize ferrari template once so every clone is pixel-perfect & grounded
  if (ferrari) {
    ferrari.rotation.y = Math.PI; // native nose faces -Z -> flip so nose faces +Z
    const box = new THREE.Box3().setFromObject(ferrari);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 4.75 / Math.max(size.z, 1);
    ferrari.scale.setScalar(scale);
    ferrari.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(ferrari);
    ferrari.position.y -= box2.min.y;
  }

  return { ferrari };
}

function createContactShadow(scene, textures) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    map: textures.fxContactAO,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.4).rotateX(-Math.PI / 2), mat);
  m.position.y = 0.04;
  grp.add(m);
  scene.add(grp);
  return { grp, mat, baseOp: 0.72 };
}

// Visible 3D Driver Character seated behind the steering wheel of EVERY convertible car!
function createDriverFigure(cfg) {
  const driverGroup = new THREE.Group();
  // Left-hand-drive seat inside normalized ferrari.glb cockpit (+Z forward, +X left)
  driverGroup.position.set(0.36, 0.56, -0.14);

  const suitColor = cfg.isPlayer ? 0x1e2228 : (cfg.secondaryColor || 0x2b241f);
  const helmetColor = cfg.isPlayer ? 0xf2e8d5 : cfg.accentColor;

  const suitMat = new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.82, metalness: 0.08 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.22, metalness: 0.45 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x0b1116, roughness: 0.06, metalness: 0.92 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x151412, roughness: 0.85, metalness: 0.05 });

  // Torso & shoulders (leaning slightly forward toward steering wheel)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.42, 0.24), suitMat);
  torso.position.set(0, 0.16, -0.02);
  torso.rotation.x = 0.18;
  driverGroup.add(torso);

  const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.16, 10).rotateZ(Math.PI / 2), suitMat);
  shoulders.position.set(0, 0.34, 0.0);
  driverGroup.add(shoulders);

  // Arms extending forward gripping steering wheel
  for (const sx of [-0.21, 0.21]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.44, 8), suitMat);
    arm.position.set(sx * 0.92, 0.30, 0.22);
    arm.rotation.x = Math.PI * 0.42;
    arm.rotation.z = sx > 0 ? 0.18 : -0.18;
    driverGroup.add(arm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), gloveMat);
    glove.position.set(sx * 0.72, 0.34, 0.42);
    driverGroup.add(glove);
  }

  // Articulated Head + Full-Face Racing Helmet + Glossy Tinted Visor (rotates when steering!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.46, 0.0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.12, 8), suitMat);
  neck.position.y = 0.02;
  headPivot.add(neck);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), helmetMat);
  helmet.scale.set(0.95, 1.04, 1.08);
  helmet.position.set(0, 0.18, 0.02);
  helmet.castShadow = true;
  headPivot.add(helmet);

  // Visor facing forward (+Z)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.11), visorMat);
  visor.position.set(0, 0.185, 0.145);
  headPivot.add(visor);

  // Center helmet racing stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.26, 0.28),
    new THREE.MeshStandardMaterial({ color: cfg.isPlayer ? 0xe85a20 : 0x1a1a1a, roughness: 0.35 })
  );
  stripe.position.set(0, 0.24, -0.01);
  headPivot.add(stripe);

  driverGroup.add(headPivot);
  return { driverGroup, headPivot };
}

// First-Person Gloved Hands / Dr. Doom Titanium Gauntlets attached DIRECTLY to steering_wheel!
// Compact palms + curled fingers wrap the 9-o'clock & 3-o'clock rim cleanly.
// Real-time forearms are built in bodyGroup space connecting shoulder sockets -> wrists!
function createFirstPersonHands(driverType) {
  const grp = new THREE.Group();
  grp.name = 'fpHandsGroup';
  const pal = getDriverFPPalette(driverType);

  const gloveMat = new THREE.MeshStandardMaterial({ color: pal.glove, roughness: pal.metal > 0.5 ? 0.22 : 0.72, metalness: pal.metal });
  const accentMat = new THREE.MeshStandardMaterial({ color: pal.cuff, roughness: pal.metal > 0.5 ? 0.24 : 0.50, metalness: pal.metal > 0.5 ? 0.90 : 0.20 });

  const wristMarkers = [];
  for (const side of [-1, 1]) {
    const hand = new THREE.Group();
    // Exact 9-o'clock & 3-o'clock grip position on Ferrari steering wheel rim
    hand.position.set(side * 0.168, 0.014, 0.004);

    // Compact sculpted leather palm / armored gauntlet back hugging rim edge
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.056, 0.072), gloveMat);
    palm.position.set(side * 0.010, -0.006, 0.0);
    hand.add(palm);

    // 4 curved gripping fingers wrapping around front (+Y) of rim
    for (let f = 0; f < 4; f++) {
      const fz = -0.024 + f * 0.016;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.032, 4, 6), gloveMat);
      finger.position.set(-side * 0.009, 0.022, fz);
      finger.rotation.z = side * 1.25;
      hand.add(finger);
    }

    // Thumb resting on inner rim spoke facing driver
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.028, 4, 6), gloveMat);
    thumb.position.set(-side * 0.022, -0.018, -0.020);
    thumb.rotation.x = 0.6;
    thumb.rotation.z = side * 0.55;
    hand.add(thumb);

    // Low-profile wrist cuff oriented along forearm toward driver
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.028, 12).rotateX(Math.PI * 0.5), accentMat);
    cuff.position.set(side * 0.012, -0.036, 0.014);
    hand.add(cuff);

    const marker = new THREE.Object3D();
    marker.position.set(side * 0.014, -0.046, 0.018);
    hand.add(marker);
    wristMarkers.push(marker);

    grp.add(hand);
  }
  grp.visible = false;
  return { grp, wristMarkers };
}

function createFirstPersonForearms(driverType) {
  const grp = new THREE.Group();
  grp.name = 'fpForearmsGroup';
  const pal = getDriverFPPalette(driverType);
  const sleeveMat = new THREE.MeshStandardMaterial({ color: pal.sleeve, roughness: 0.80, metalness: 0.08 });
  const armGeo = new THREE.CylinderGeometry(0.024, 0.033, 1.0, 10);
  const arms = [];
  for (const side of [-1, 1]) {
    const mesh = new THREE.Mesh(armGeo, sleeveMat);
    grp.add(mesh);
    // Fixed lower shoulder/elbow anchors in normalized Ferrari bodyGroup space (+Z forward, +X left).
    // Note: inside steering_wheel local space (rotated -110 deg around X & inside flipped Ferrari),
    // side=+1 maps to RIGHT (-X) and side=-1 maps to LEFT (+X), so anchor X uses -side!
    arms.push({ mesh, side, anchor: new THREE.Vector3(0.35 - side * 0.28, 0.52, -0.24) });
  }
  grp.visible = false;
  return { grp, arms };
}

function attachNitroExhaust(textures, bodyGroup, isPlayer, isDoom = false) {
  const nitroGroup = new THREE.Group();
  const coneGeo = new THREE.ConeGeometry(0.26, 2.25, 10, 1, true).rotateX(-Math.PI / 2);
  // Bright HDR emissive colors (>1.0) so Selective Emissive Bloom makes nitro BLAZE!
  const coreColor = new THREE.Color(isDoom ? 0x66ff9c : 0x8beeff).multiplyScalar(3.4);
  const outerColor = new THREE.Color(isDoom ? 0x10ee58 : 0x189cff).multiplyScalar(2.2);
  const coreMat = new THREE.MeshBasicMaterial({
    color: coreColor, transparent: true, opacity: 0.96, side: THREE.DoubleSide
  });
  const outerMat = new THREE.MeshBasicMaterial({
    color: outerColor, transparent: true, opacity: 0.78,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });

  const flames = [];
  for (const sx of [-0.52, 0.52]) {
    const outer = new THREE.Mesh(coneGeo, outerMat);
    outer.position.set(sx, 0.42, -3.35);
    const core = new THREE.Mesh(coneGeo, coreMat);
    core.scale.set(0.55, 0.55, 0.72);
    core.position.set(sx, 0.42, -3.05);
    nitroGroup.add(outer, core);
    flames.push(outer, core);
  }

  // Pure GPU emissive additive ground glow pool behind exhaust — ZERO PointLight recompile freeze!
  const glowTex = isDoom
    ? textures.fxNitro
    : textures.fxNitro;
  const groundPool = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 5.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: isDoom ? 0x24ff72 : 0x38beff,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  groundPool.position.set(0, 0.14, -3.8);
  nitroGroup.add(groundPool);

  nitroGroup.visible = false;
  bodyGroup.add(nitroGroup);
  return { nitroGroup, flames, nitroLight: null };
}

export function buildGLBVehicleVisual(scene, textures, cfg, templates) {
  const template = templates?.ferrari;
  if (!template) {
    return buildVehicleVisual(scene, textures, cfg);
  }

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const model = template.clone(true);

  // Clean studio-grade metallic Ferrari 458 materials (restored sleek original look!)
  const isDoom = cfg.type === 'doom';
  const paintMat = new THREE.MeshStandardMaterial({
    color: cfg.color,
    roughness: 0.16,
    metalness: 0.88,
    envMapIntensity: 1.48
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0e1822,
    roughness: 0.06,
    metalness: 0.92,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 1.45
  });
  const gunmetalRimMat = new THREE.MeshStandardMaterial({
    color: 0x2e3238,
    roughness: 0.34,
    metalness: 0.88,
    envMapIntensity: 0.95
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2208,
    emissive: 0xff1e00,
    emissiveIntensity: 2.0,
    roughness: 0.22
  });
  const doomHeadMat = null;

  const brakeMats = [tailMat];
  const wheels = [];
  const wheelNames = { wheel_fl: true, wheel_fr: true, wheel_rl: false, wheel_rr: false };
  let steeringWheel = null;
  let steerBaseQuat = null;
  let fpHandsGroup = null;
  let fpWristMarkers = null;
  let fpForearmsGroup = null;
  let fpArms = null;

  model.traverse(obj => {
    if (obj.name === 'steering_wheel') {
      steeringWheel = obj;
      steerBaseQuat = obj.quaternion.clone();
      if (cfg.isPlayer) {
        const built = createFirstPersonHands(cfg.type);
        fpHandsGroup = built.grp;
        fpWristMarkers = built.wristMarkers;
        obj.add(fpHandsGroup);
        const fa = createFirstPersonForearms(cfg.type);
        fpForearmsGroup = fa.grp;
        fpArms = fa.arms;
        bodyGroup.add(fpForearmsGroup);
      }
    }
    if (obj.isMesh) {
      obj.castShadow = cfg.isPlayer || isDoom;
      obj.receiveShadow = true;
      const mn = (obj.material && obj.material.name) || '';
      const on = obj.name || '';
      if (mn === 'Body_Color' || on === 'body') {
        obj.material = paintMat;
      } else if (mn === 'Glass_Gray' || on === 'glass') {
        obj.material = glassMat;
      } else if (on.startsWith('rim_') || on === 'wheel') {
        obj.material = gunmetalRimMat;
      } else if (mn === 'Taillight_Glass' || on === 'lights_red') {
        obj.material = tailMat;
      } else if (mn === 'Projector_Glass' || on === 'lights' || mn === 'Turn_Signal_LED') {
        obj.material = textures.mats.headlight;
      }
    }
    if (obj.name in wheelNames) {
      wheels.push({
        directNode: obj,
        isFront: wheelNames[obj.name],
        restY: obj.position.y,
        baseRotX: obj.rotation.x,
        baseRotY: obj.rotation.y,
        wheelSpinSign: -1
      });
    }
  });

  bodyGroup.add(model);

  // Seat iconic Roblox-style character driver inside open-top Ferrari!
  let driverGroup, headPivot, capeMesh = null;
  if (isDoom) {
    const doom = buildDoctorDoomDriver();
    driverGroup = doom.driverGroup;
    headPivot = doom.headPivot;
    capeMesh = doom.capeMesh;
    attachDoomsdayCarGear(bodyGroup, textures);
  } else if (cfg.type === 'arthur') {
    const d = buildArthurMorganDriver();
    driverGroup = d.driverGroup; headPivot = d.headPivot;
  } else if (cfg.type === 'heather') {
    const d = buildHeatherMasonDriver();
    driverGroup = d.driverGroup; headPivot = d.headPivot;
  } else if (cfg.type === 'leon') {
    const d = buildLeonKennedyDriver();
    driverGroup = d.driverGroup; headPivot = d.headPivot;
  } else {
    const std = createDriverFigure(cfg);
    driverGroup = std.driverGroup; headPivot = std.headPivot;
  }
  bodyGroup.add(driverGroup);

  // Clean subtle spoiler matching sleek Ferrari 458 silhouette (NO garish boxy bars on Arthur/Heather/Leon!)
  if (!isDoom) {
    if (cfg.type === 'rig') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.36, 0.18), textures.mats.darkSteel);
      bar.position.set(0, 0.46, 2.44); bodyGroup.add(bar);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.34), textures.mats.darkSteel);
      wing.position.set(0, 1.12, -2.06); bodyGroup.add(wing);
    } else if (cfg.isPlayer || cfg.type === 'arthur' || cfg.type === 'heather' || cfg.type === 'leon') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.055, 0.26), textures.mats.matteBlack);
      wing.position.set(0, 1.06, -2.14); wing.rotation.x = -0.14; bodyGroup.add(wing);
    }
  }

  const nitro = attachNitroExhaust(textures, bodyGroup, cfg.isPlayer, isDoom);
  const shadow = createContactShadow(scene, textures);
  scene.add(root);

  return {
    root, bodyGroup, hoodMesh: null, paintMat, driverGroup, headPivot, capeMesh,
    steeringWheel, steerBaseQuat, fpHandsGroup, fpWristMarkers, fpForearmsGroup, fpArms,
    wheels, pulleys: [], brakeMats, headLights: [],
    nitroGroup: nitro.nitroGroup, flames: nitro.flames, nitroLight: nitro.nitroLight,
    shadow, isGLB: true, isDoom
  };
}
