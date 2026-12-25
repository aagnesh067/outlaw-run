// =============================================================================
// WASTELAND RUN — Sculpted High-Detail 3D Racing & Combat Vehicles
// Smooth beveled ExtrudeGeometry automotive profiles, articulated per-wheel
// suspension arms & coilovers, brake discs/calipers, interior cockpits,
// side mirrors, superchargers, headers, emissive headlights/brakelights/nitro,
// and progressive visual damage states.
// =============================================================================
import * as THREE from 'three';

function createExtrudedSideProfile(points, width, bevel = 0.08, bevelSegs = 3) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const pt = points[i];
    if (pt.length === 4) shape.quadraticCurveTo(pt[0], pt[1], pt[2], pt[3]);
    else shape.lineTo(pt[0], pt[1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: bevelSegs,
    curveSegments: 14
  });
  // Center along Z then rotate so profile's X runs along +Z (forward!)
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Reusable wheel + articulated suspension arm builder
function createDetailedWheel(textures, wx, restY, wz, scale, isFront, withSpike, chassisGroup, root) {
  const suspGrp = new THREE.Group();
  suspGrp.position.set(wx, restY, wz);
  const steerGrp = new THREE.Group();
  const spinGrp = new THREE.Group();
  suspGrp.add(steerGrp);
  steerGrp.add(spinGrp);

  // Chunky off-road tire barrel + rounded sidewalls + tread blocks
  const tireGeo = new THREE.CylinderGeometry(0.58 * scale, 0.58 * scale, 0.54 * scale, 28);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, textures.mats.tireRubber);
  tire.castShadow = true;
  spinGrp.add(tire);

  const sideWallGeo = new THREE.TorusGeometry(0.47 * scale, 0.125 * scale, 10, 26);
  sideWallGeo.rotateY(Math.PI / 2);
  const swL = new THREE.Mesh(sideWallGeo, textures.mats.tireRubber); swL.position.x = -0.20 * scale;
  const swR = new THREE.Mesh(sideWallGeo, textures.mats.tireRubber); swR.position.x =  0.20 * scale;
  spinGrp.add(swL, swR);

  // Deep-dish machined steel rim barrel + 6 sculpted spokes
  const rimBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35 * scale, 0.35 * scale, 0.50 * scale, 20).rotateZ(Math.PI / 2),
    textures.mats.matteBlack
  );
  spinGrp.add(rimBarrel);

  const rimLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.34 * scale, 0.036 * scale, 8, 22).rotateY(Math.PI / 2),
    textures.mats.chrome
  );
  rimLip.position.x = (wx < 0 ? -0.25 : 0.25) * scale;
  spinGrp.add(rimLip);

  const spokeFaceX = (wx < 0 ? -0.20 : 0.20) * scale;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(
      new THREE.BoxGeometry(0.05 * scale, 0.30 * scale, 0.068 * scale),
      textures.mats.brushedSteel
    );
    sp.position.set(spokeFaceX, Math.cos(a) * 0.16 * scale, Math.sin(a) * 0.16 * scale);
    sp.rotation.x = a;
    spinGrp.add(sp);
  }

  // Lug nut ring + chrome hub cap
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.12 * scale, 0.18 * scale, 12).rotateZ(Math.PI / 2),
    textures.mats.chrome
  );
  hub.position.x = (wx < 0 ? -0.24 : 0.24) * scale;
  spinGrp.add(hub);

  if (withSpike) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085 * scale, 0.44 * scale, 8), textures.mats.spikeSteel);
    spike.rotation.z = wx < 0 ? Math.PI / 2 : -Math.PI / 2;
    spike.position.x = (wx < 0 ? -0.44 : 0.44) * scale;
    spinGrp.add(spike);
  }

  // Non-spinning ventilated brake disc & red caliper inside wheel
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.28 * scale, 0.045 * scale, 18).rotateZ(Math.PI / 2),
    textures.mats.brakeDisc
  );
  disc.position.x = (wx < 0 ? 0.08 : -0.08) * scale;
  steerGrp.add(disc);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.09 * scale, 0.15 * scale, 0.11 * scale),
    textures.mats.caliperRed
  );
  caliper.position.set((wx < 0 ? 0.08 : -0.08) * scale, 0.19 * scale, -0.14 * scale);
  steerGrp.add(caliper);

  // Articulated double-wishbone A-arm & coilover shock strut connecting hub to chassis
  const armLen = Math.abs(wx) * 0.62;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.07, 0.14), textures.mats.darkSteel);
  arm.position.set(wx * 0.56, restY + 0.02, wz);
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.56, 8), textures.mats.coilSpring);
  strut.position.set(wx * 0.78, restY + 0.26, wz);
  strut.rotation.z = wx > 0 ? 0.26 : -0.26;
  chassisGroup.add(arm, strut);
  root.add(suspGrp);

  return {
    suspGrp,
    steerGrp,
    spinGrp,
    arm,
    strut,
    restY,
    wx,
    wz,
    isFront,
    radius: 0.58 * scale
  };
}

function createContactShadow(scene, textures, w = 3.5, l = 6.0) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    map: textures.fxContactAO,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), mat);
  m.position.y = 0.04;
  grp.add(m);
  scene.add(grp);
  return { grp, mat, baseOp: 0.78 };
}

function addNitroExhaust(textures, bodyGroup, xOffsets, y, z) {
  const nitroGroup = new THREE.Group();
  const coneGeo = new THREE.ConeGeometry(0.32, 2.5, 14, 6, true).rotateX(-Math.PI / 2);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xebfcff, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x22aaff, transparent: true, opacity: 0.68,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });

  const flames = [];
  for (const sx of xOffsets) {
    const outer = new THREE.Mesh(coneGeo, outerMat);
    outer.position.set(sx, y, z - 1.25);
    const core = new THREE.Mesh(coneGeo, coreMat);
    core.scale.set(0.55, 0.55, 0.72);
    core.position.set(sx, y, z - 0.92);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.fxNitro, color: 0x52d6ff, transparent: true, opacity: 0.92,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    halo.scale.set(3.2, 3.2, 1);
    halo.position.set(sx, y, z - 0.55);
    const warm = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.fxBloom, color: 0xff8c24, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    warm.scale.set(4.2, 3.4, 1);
    warm.position.set(sx, y, z - 0.85);
    nitroGroup.add(outer, core, halo, warm);
    flames.push(outer, core, halo, warm);
  }
  const nitroLight = new THREE.PointLight(0x45c8ff, 0, 26, 1.8);
  nitroLight.position.set(0, y + 0.3, z - 1.0);
  nitroGroup.add(nitroLight);
  nitroGroup.visible = false;
  bodyGroup.add(nitroGroup);
  return { nitroGroup, flames, nitroLight };
}

function addSharedExteriorDetails(bodyGroup, textures, isPlayer, width, zFront, zRear, yLights, yRoof, cabZ) {
  // Side mirrors
  for (const sx of [-width * 0.55, width * 0.55]) {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.08), textures.mats.matteBlack);
    stem.position.set(sx, yRoof - 0.58, cabZ + 0.70);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.12), textures.mats.darkSteel);
    housing.position.set(sx + (sx > 0 ? 0.10 : -0.10), yRoof - 0.56, cabZ + 0.68);
    bodyGroup.add(stem, housing);
  }

  // Headlight housings (clean bright halogen lenses — subtle lens flare, no milky daylight cone!)
  const headLights = [];
  for (const sx of [-width * 0.36, width * 0.36]) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.12), textures.mats.matteBlack);
    bezel.position.set(sx, yLights, zFront - 0.02);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.06), textures.mats.headlight);
    lens.position.set(sx, yLights, zFront + 0.04);
    bodyGroup.add(bezel, lens);
  }

  // Active brake/tail lamps (intensity boosted when braking!)
  const brakeMats = [];
  for (const sx of [-width * 0.35, width * 0.35]) {
    const tlMat = textures.mats.taillight.clone();
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.17, 0.07), tlMat);
    tl.position.set(sx, yLights + 0.06, zRear - 0.02);
    bodyGroup.add(tl);
    brakeMats.push(tlMat);
  }

  return { brakeMats, headLights };
}

export function buildVehicleVisual(scene, textures, cfg) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = textures.makeCarPaint(cfg.color, cfg.rustAmount || 0.38);
  const secondaryMat = textures.makeCarPaint(cfg.secondaryColor || 0x202226, 0.5);
  const accentMat = textures.makeCarPaint(cfg.accentColor || 0xc44818, 0.32);

  let pulleys = [];
  let hoodMesh = null;
  let extra = { brakeMats: [], headLights: [] };
  let nitro = null;
  let wheels = [];

  if (cfg.type === 'interceptor') {
    // Crisp, sharp, low-slung muscular 1973 Falcon XB / Razor Cola fastback profile
    // (+X in 2D shape becomes +Z forward after rotateY(-PI/2)!)
    const lowerPts = [
      [-2.42, 0.44],
      [ 2.40, 0.42],
      [ 2.48, 0.84],
      [ 2.38, 1.00],
      [ 0.82, 1.08],
      [-1.12, 1.12],
      [-2.38, 1.06],
      [-2.46, 0.72]
    ];
    const bodyShell = new THREE.Mesh(createExtrudedSideProfile(lowerPts, 1.94, 0.04, 2), paintMat);
    bodyShell.castShadow = bodyShell.receiveShadow = true;
    bodyGroup.add(bodyShell);

    // Distinct crisp angular fastback greenhouse roof (separate from flat muscle hood & trunk!)
    const cabinPts = [
      [-1.76, 1.06],
      [ 0.68, 1.06],
      [ 0.20, 1.56],
      [-0.78, 1.58],
      [-1.72, 1.14]
    ];
    const cabinShell = new THREE.Mesh(createExtrudedSideProfile(cabinPts, 1.62, 0.035, 2), paintMat);
    cabinShell.castShadow = cabinShell.receiveShadow = true;
    bodyGroup.add(cabinShell);

    // Dark recessed side window glass bands (makes cabin instantly read like a real car!)
    const sideGlassPts = [
      [-1.38, 1.14],
      [ 0.48, 1.14],
      [ 0.14, 1.48],
      [-0.72, 1.49],
      [-1.34, 1.18]
    ];
    const sideGlass = new THREE.Mesh(createExtrudedSideProfile(sideGlassPts, 1.70, 0.008, 1), textures.mats.matteBlack);
    bodyGroup.add(sideGlass);

    // Crisp body-colored B-pillars separating front door glass & rear quarter glass
    for (const sx of [-0.845, 0.845]) {
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.10), paintMat);
      bPillar.position.set(sx, 1.32, -0.34);
      bPillar.rotation.x = 0.08;
      bodyGroup.add(bPillar);
    }

    // Matte-black racing flank stripe & lower rocker skirts
    for (const sx of [-1.01, 1.01]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 4.30), secondaryMat);
      stripe.position.set(sx, 0.78, 0.02); bodyGroup.add(stripe);
      const redPin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.035, 4.30), accentMat);
      redPin.position.set(sx, 0.68, 0.02); bodyGroup.add(redPin);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.92), textures.mats.matteBlack);
      skirt.position.set(sx * 0.98, 0.44, 0.02); bodyGroup.add(skirt);
    }

    // Muscular flared fender wheel-well arches hugging the tires tightly
    const archGeo = new THREE.TorusGeometry(0.55, 0.075, 8, 20, Math.PI * 1.02).rotateY(Math.PI / 2);
    for (const sx of [-1.01, 1.01]) {
      const fArch = new THREE.Mesh(archGeo, secondaryMat);
      fArch.position.set(sx, 0.50, 1.48); fArch.castShadow = true; bodyGroup.add(fArch);
      const rArch = new THREE.Mesh(archGeo, secondaryMat);
      rArch.scale.set(1.06, 1.06, 1.12);
      rArch.position.set(sx * 1.01, 0.54, -1.44); rArch.castShadow = true; bodyGroup.add(rArch);
    }

    // Flat muscular matte-black hood panel bolted flush on top of front deck
    hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.66), secondaryMat);
    hoodMesh.position.set(0, 1.10, 1.48);
    hoodMesh.rotation.x = 0.038;
    hoodMesh.castShadow = true;
    bodyGroup.add(hoodMesh);

    // Raked dark reflective glass windshield + rear fastback slats
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 0.045), textures.mats.windshieldGlass);
    wind.position.set(0, 1.32, 0.46); wind.rotation.x = -0.82; bodyGroup.add(wind);

    for (let s = 0; s < 5; s++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.035, 0.18), textures.mats.matteBlack);
      louver.position.set(0, 1.50 - s * 0.088, -0.92 - s * 0.17);
      louver.rotation.x = -0.14;
      bodyGroup.add(louver);
    }

    // Interior cockpit rollcage, bucket seats, dash & steering wheel
    for (const sx of [-0.40, 0.40]) {
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.11), textures.mats.leatherSeat);
      seatBack.position.set(sx, 1.16, -0.44); seatBack.rotation.x = -0.22; bodyGroup.add(seatBack);
    }
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.20, 0.32), textures.mats.matteBlack);
    dash.position.set(0, 1.10, 0.32); bodyGroup.add(dash);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 14), textures.mats.matteBlack);
    wheel.position.set(0.38, 1.22, 0.18); wheel.rotation.x = 0.42; bodyGroup.add(wheel);

    // Recessed mesh front grille + armored steel ramming bumper + twin spear spikes
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 0.08), textures.mats.grille);
    grille.position.set(0, 0.72, 2.46); bodyGroup.add(grille);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.20, 0.28), textures.mats.darkSteel);
    bumper.position.set(0, 0.50, 2.58); bumper.castShadow = true; bodyGroup.add(bumper);
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.40, 0.11), textures.mats.matteBlack);
    bullBar.position.set(0, 0.74, 2.66); bodyGroup.add(bullBar);
    const spikeGeo = new THREE.ConeGeometry(0.075, 0.70, 8).rotateX(Math.PI / 2);
    for (const sx of [-0.52, 0.52]) {
      const sp = new THREE.Mesh(spikeGeo, textures.mats.spikeSteel);
      sp.position.set(sx, 0.72, 3.00); sp.castShadow = true; bodyGroup.add(sp);
    }

    // Twin-stacked chrome V8 Weiand supercharger BOLTED FLUSH ONTO THE HOOD!
    if (cfg.isPlayer) {
      const bz = 1.38;
      // Intake manifold riser solidly seated into hoodMesh
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.94), textures.mats.darkSteel);
      riser.position.set(0, 1.18, bz); bodyGroup.add(riser);
      for (const by of [1.34, 1.62]) {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.84, 14).rotateX(Math.PI / 2), textures.mats.chrome);
        core.position.set(0, by, bz); core.castShadow = true; bodyGroup.add(core);
        const block = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.86), textures.mats.chrome);
        block.position.set(0, by, bz); bodyGroup.add(block);
        for (let f = -3; f <= 3; f++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.025, 0.036), textures.mats.matteBlack);
          fin.position.set(0, by, bz + f * 0.11); bodyGroup.add(fin);
        }
      }
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.62), textures.mats.matteBlack);
      scoop.position.set(0, 1.82, bz - 0.02); bodyGroup.add(scoop);
      for (const sx of [-0.10, 0.10]) {
        const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 12).rotateX(Math.PI / 2), textures.mats.caliperRed);
        valve.position.set(sx, 1.82, bz + 0.30); bodyGroup.add(valve);
      }
      for (const [px, py, pz, pr] of [[0, 1.34, bz + 0.45, 0.125], [0, 1.62, bz + 0.45, 0.125], [0.16, 1.48, bz + 0.45, 0.09]]) {
        const pul = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 0.09, 16).rotateX(Math.PI / 2), textures.mats.chrome);
        pul.position.set(px, py, pz); bodyGroup.add(pul); pulleys.push(pul);
      }
    } else {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.82), textures.mats.chrome);
      scoop.position.set(0, 1.24, 1.38); bodyGroup.add(scoop);
    }

    // Swept chrome side-pipes, crisp rear deck wing, diffuser fins & dual tailpipes
    for (const sx of [-1.06, 1.06]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 1.56, 10).rotateX(Math.PI / 2), textures.mats.chrome);
      pipe.position.set(sx, 0.44, 0.08); pipe.castShadow = true; bodyGroup.add(pipe);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.72, 10).rotateX(Math.PI / 2 - 0.45), textures.mats.chrome);
      tip.position.set(sx * 1.03, 0.64, -0.82); bodyGroup.add(tip);
    }
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.075, 0.40), accentMat);
    wing.position.set(0, 1.32, -2.26); wing.rotation.x = -0.16; wing.castShadow = true; bodyGroup.add(wing);
    for (const sx of [-0.66, 0.66]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.26), textures.mats.matteBlack);
      pylon.position.set(sx, 1.18, -2.22); bodyGroup.add(pylon);
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.125, 0.52, 12).rotateX(Math.PI / 2), textures.mats.chrome);
      ex.position.set(sx, 0.56, -2.44); bodyGroup.add(ex);
    }
    for (let f = -2; f <= 2; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.30), textures.mats.matteBlack);
      fin.position.set(f * 0.32, 0.44, -2.38); bodyGroup.add(fin);
    }

    extra = addSharedExteriorDetails(bodyGroup, textures, cfg.isPlayer, 2.02, 2.48, -2.46, 0.80, 1.58, -0.16);
    nitro = addNitroExhaust(textures, bodyGroup, [-0.66, 0.66], 0.58, -2.60);
    wheels = [
      createDetailedWheel(textures, -1.00, 0.50,  1.48, 0.84, true,  !cfg.isPlayer, bodyGroup, root),
      createDetailedWheel(textures,  1.00, 0.50,  1.48, 0.84, true,  !cfg.isPlayer, bodyGroup, root),
      createDetailedWheel(textures, -1.04, 0.54, -1.44, 0.92, false, !cfg.isPlayer, bodyGroup, root),
      createDetailedWheel(textures,  1.04, 0.54, -1.44, 0.92, false, !cfg.isPlayer, bodyGroup, root)
    ];

  } else if (cfg.type === 'rig') {
    // Armored Wasteland War Rig Hauler
    const cabPts = [
      [-2.58, 0.62],
      [ 2.56, 0.58],
      [ 2.66, 1.18],
      [ 2.38, 1.48],
      [ 1.08, 1.56],
      [ 0.82, 2.26],
      [-0.36, 2.28],
      [-0.46, 1.38],
      [-2.54, 1.32]
    ];
    const shell = new THREE.Mesh(createExtrudedSideProfile(cabPts, 2.12, 0.08, 2), paintMat);
    shell.castShadow = shell.receiveShadow = true;
    bodyGroup.add(shell);

    // Armored rear tanker drum & steel retaining bands
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 2.15, 20).rotateX(Math.PI / 2),
      textures.mats.darkSteel
    );
    tank.position.set(0, 1.72, -1.58); tank.castShadow = true; bodyGroup.add(tank);
    for (const tz of [-2.25, -1.58, -0.92]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 8, 20), accentMat);
      band.position.set(0, 1.72, tz); bodyGroup.add(band);
    }

    // Sloped cowcatcher plow & vertical dual smokestacks
    const plow = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.72, 0.36), textures.mats.darkSteel);
    plow.position.set(0, 0.76, 2.74); plow.rotation.x = 0.36; plow.castShadow = true; bodyGroup.add(plow);
    const spikeGeo = new THREE.ConeGeometry(0.095, 0.82, 8).rotateX(Math.PI / 2);
    for (let i = -2; i <= 2; i++) {
      const sp = new THREE.Mesh(spikeGeo, textures.mats.spikeSteel);
      sp.position.set(i * 0.52, 0.82, 3.16); bodyGroup.add(sp);
    }
    for (const sx of [-1.14, 1.14]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 12), textures.mats.chrome);
      stack.position.set(sx, 1.98, -0.35); stack.castShadow = true; bodyGroup.add(stack);
    }

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 0.06), textures.mats.windshieldGlass);
    wind.position.set(0, 1.88, 0.96); wind.rotation.x = -0.32; bodyGroup.add(wind);
    // Windshield armor cage slats
    for (let s = -1; s <= 1; s++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.05, 0.06), textures.mats.darkSteel);
      bar.position.set(0, 1.88 + s * 0.15, 1.02); bar.rotation.x = -0.32; bodyGroup.add(bar);
    }

    extra = addSharedExteriorDetails(bodyGroup, textures, false, 2.18, 2.66, -2.58, 1.05, 2.28, 0.25);
    nitro = addNitroExhaust(textures, bodyGroup, [-0.8, 0.8], 0.92, -2.72);
    wheels = [
      createDetailedWheel(textures, -1.26, 0.64,  1.58, 1.10, true,  true, bodyGroup, root),
      createDetailedWheel(textures,  1.26, 0.64,  1.58, 1.10, true,  true, bodyGroup, root),
      createDetailedWheel(textures, -1.32, 0.72, -1.52, 1.24, false, true, bodyGroup, root),
      createDetailedWheel(textures,  1.32, 0.72, -1.52, 1.24, false, true, bodyGroup, root)
    ];

  } else if (cfg.type === 'buggy') {
    // Open-frame tubular Sand Rail Buggy
    const panPts = [
      [-2.12, 0.52], [2.22, 0.48], [2.36, 0.78], [1.45, 0.98], [-0.45, 1.05], [-1.95, 1.18], [-2.22, 0.84]
    ];
    const chassis = new THREE.Mesh(createExtrudedSideProfile(panPts, 1.56, 0.06, 2), paintMat);
    chassis.castShadow = chassis.receiveShadow = true;
    bodyGroup.add(chassis);

    // Sculpted tubular roll cage hoops
    const cageCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.74, 0.92, 1.05),
      new THREE.Vector3(-0.68, 1.72, 0.28),
      new THREE.Vector3(-0.66, 1.76, -0.82),
      new THREE.Vector3(-0.74, 1.08, -1.85)
    ]);
    const cageCurveR = new THREE.CatmullRomCurve3(cageCurveL.points.map(p => new THREE.Vector3(-p.x, p.y, p.z)));
    for (const c of [cageCurveL, cageCurveR]) {
      const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.055, 8, false), accentMat);
      tube.castShadow = true; bodyGroup.add(tube);
    }
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.36, 8).rotateZ(Math.PI / 2), accentMat);
    crossBar.position.set(0, 1.74, -0.25); bodyGroup.add(crossBar);

    // Exposed rear spare tire & wing
    const spare = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.17, 10, 20), textures.mats.tireRubber);
    spare.position.set(0, 1.36, -1.84); spare.rotation.x = 0.55; bodyGroup.add(spare);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.36), accentMat);
    wing.position.set(0, 1.66, -2.14); wing.rotation.x = -0.18; bodyGroup.add(wing);

    // Bucket seats visible inside open cage
    for (const sx of [-0.36, 0.36]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.14), textures.mats.leatherSeat);
      seat.position.set(sx, 1.24, -0.28); seat.rotation.x = -0.20; bodyGroup.add(seat);
    }

    extra = addSharedExteriorDetails(bodyGroup, textures, false, 1.68, 2.34, -2.22, 0.84, 1.72, 0.0);
    nitro = addNitroExhaust(textures, bodyGroup, [-0.52, 0.52], 0.78, -2.30);
    wheels = [
      createDetailedWheel(textures, -1.16, 0.58,  1.42, 0.98, true,  true, bodyGroup, root),
      createDetailedWheel(textures,  1.16, 0.58,  1.42, 0.98, true,  true, bodyGroup, root),
      createDetailedWheel(textures, -1.24, 0.68, -1.40, 1.22, false, true, bodyGroup, root),
      createDetailedWheel(textures,  1.24, 0.68, -1.40, 1.22, false, true, bodyGroup, root)
    ];

  } else {
    // Widebody Desert Muscle Coupe ('Scorch')
    const pts = [
      [-2.34, 0.50], [2.36, 0.48], [2.52, 0.78], [2.34, 1.06],
      [0.72, 1.18], [0.22, 1.66], [-0.98, 1.68], [-1.72, 1.24],
      [-2.36, 1.18], [-2.44, 0.84]
    ];
    const shell = new THREE.Mesh(createExtrudedSideProfile(pts, 1.94, 0.08, 3), paintMat);
    shell.castShadow = shell.receiveShadow = true;
    bodyGroup.add(shell);

    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 1.08), secondaryMat);
    scoop.position.set(0, 1.26, 1.22); bodyGroup.add(scoop);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.50, 0.05), textures.mats.windshieldGlass);
    wind.position.set(0, 1.44, 0.46); wind.rotation.x = -0.62; bodyGroup.add(wind);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.30, 0.34), textures.mats.darkSteel);
    bumper.position.set(0, 0.62, 2.58); bumper.castShadow = true; bodyGroup.add(bumper);
    const spikeGeo = new THREE.ConeGeometry(0.085, 0.76, 8).rotateX(Math.PI / 2);
    for (let i = -2; i <= 2; i++) {
      const sp = new THREE.Mesh(spikeGeo, textures.mats.spikeSteel);
      sp.position.set(i * 0.48, 0.68, 2.98); bodyGroup.add(sp);
    }

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.14, 0.36), accentMat);
    spoiler.position.set(0, 1.32, -2.26); spoiler.rotation.x = -0.35; bodyGroup.add(spoiler);

    extra = addSharedExteriorDetails(bodyGroup, textures, false, 2.04, 2.52, -2.44, 0.88, 1.68, -0.22);
    nitro = addNitroExhaust(textures, bodyGroup, [-0.68, 0.68], 0.66, -2.56);
    wheels = [
      createDetailedWheel(textures, -1.16, 0.58,  1.48, 1.0,  true,  true, bodyGroup, root),
      createDetailedWheel(textures,  1.16, 0.58,  1.48, 1.0,  true,  true, bodyGroup, root),
      createDetailedWheel(textures, -1.22, 0.68, -1.46, 1.18, false, true, bodyGroup, root),
      createDetailedWheel(textures,  1.22, 0.68, -1.46, 1.18, false, true, bodyGroup, root)
    ];
  }

  // Roof combat spikes on rival cars
  if (!cfg.isPlayer && cfg.spikes > 0) {
    const rSpikeGeo = new THREE.ConeGeometry(0.075, 0.58, 7);
    const roofY = cfg.type === 'rig' ? 2.48 : 1.92;
    for (let i = 0; i < Math.min(4, cfg.spikes); i++) {
      const zOff = -0.75 + i * 0.45;
      const sl = new THREE.Mesh(rSpikeGeo, textures.mats.spikeSteel);
      sl.position.set(-0.72, roofY, zOff); sl.rotation.z = 0.25; bodyGroup.add(sl);
      const sr = new THREE.Mesh(rSpikeGeo, textures.mats.spikeSteel);
      sr.position.set( 0.72, roofY, zOff); sr.rotation.z = -0.25; bodyGroup.add(sr);
    }
  }

  const shadow = createContactShadow(scene, textures, cfg.type === 'rig' ? 4.0 : 3.5, cfg.type === 'rig' ? 6.6 : 5.9);
  scene.add(root);

  return {
    root,
    bodyGroup,
    hoodMesh,
    paintMat,
    wheels,
    pulleys,
    brakeMats: extra.brakeMats,
    headLights: extra.headLights,
    nitroGroup: nitro.nitroGroup,
    flames: nitro.flames,
    nitroLight: nitro.nitroLight,
    shadow
  };
}
