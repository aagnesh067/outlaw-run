// =============================================================================
// WASTELAND RUN — Pickups, Volumetric Fire Barrels, Spike Strips &
// Dynamic Falling Rockslide Canyon Hazards
// =============================================================================
import * as THREE from 'three';
import { WATER_Y, RAMP_START, GAP_END, trackPos, roadElevation, terrainHeight } from './track.js';
import { applyFresnelRim } from './textures.js';

export function createHazardsSystem(scene, textures, timeUniform, rockFactory, vfx, audio) {
  // ---- 1. Detailed 3D Jerrycan Pickups ----
  const pickups = [];
  const jerryMat = applyFresnelRim(new THREE.MeshPhysicalMaterial({
    color: 0xcc2014,
    map: textures.carPaint.map,
    normalMap: textures.carPaint.normalMap,
    roughness: 0.42,
    metalness: 0.62,
    clearcoat: 0.45,
    emissive: 0x8a1408,
    emissiveIntensity: 0.85
  }), 0xff7844, 0.72, 2.6);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca84a, metalness: 0.90, roughness: 0.25 });
  const ringGeo = new THREE.RingGeometry(0.95, 1.32, 28).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xff4c24, side: THREE.DoubleSide, transparent: true,
    opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false
  });

  function buildJerrycan() {
    const g = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, metalness: 0.85, roughness: 0.34 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xdca84a, metalness: 0.92, roughness: 0.22, emissive: 0x5c3608, emissiveIntensity: 0.55 });

    // Grounded contact shadow disc beneath floating pickup
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.92, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x090705, transparent: true, opacity: 0.42, depthWrite: false })
    );
    shadowDisc.position.y = 0.06;
    g.add(shadowDisc);

    // Beveled/welded main steel fuel body with reinforced seam flanges
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.06, 0.38), jerryMat);
    body.position.y = 0.86; body.castShadow = true; g.add(body);
    const seamTop = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.065, 0.42), steelMat);
    seamTop.position.y = 1.38; g.add(seamTop);
    const seamBot = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.065, 0.42), steelMat);
    seamBot.position.y = 0.34; g.add(seamBot);

    // Stamped X-ribs on both faces for crisp specular highlights
    for (const sz of [-0.195, 0.195]) {
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.065, 0.045), jerryMat);
      r1.position.set(0, 0.86, sz); r1.rotation.z = 0.78; g.add(r1);
      const r2 = r1.clone(); r2.rotation.z = -0.78; g.add(r2);
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12).rotateX(Math.PI / 2), trimMat);
      badge.position.set(0, 0.86, sz + (sz > 0 ? 0.015 : -0.015)); g.add(badge);
    }

    // Hinged triple-bar military handle
    for (const hx of [-0.13, 0, 0.13]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 8).rotateZ(Math.PI / 2), steelMat);
      bar.position.set(-0.08, 1.54, hx * 0.75); g.add(bar);
    }
    for (const px of [-0.30, 0.14]) {
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.24), steelMat);
      riser.position.set(px, 1.46, 0); g.add(riser);
    }

    // Brass pour spout + flip-top steel latch cap
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.28, 12), brassMat);
    spout.position.set(0.28, 1.45, 0); spout.rotation.z = -0.45; g.add(spout);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 12), steelMat);
    cap.position.set(0.35, 1.57, 0); cap.rotation.z = -0.45; g.add(cap);
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.06), brassMat);
    latch.position.set(0.27, 1.56, 0); latch.rotation.z = 0.25; g.add(latch);

    // Glowing ground halo ring + tilted orbiting metallic gold beacon ring
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.y = 0.12; g.add(ring);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.032, 8, 28),
      trimMat
    );
    orbit.position.y = 0.90;
    orbit.rotation.x = Math.PI * 0.36;
    orbit.name = 'orbitRing';
    g.add(orbit);
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.20, 0),
      new THREE.MeshStandardMaterial({ color: 0xffc842, emissive: 0xff6218, emissiveIntensity: 1.4, metalness: 0.7, roughness: 0.2 })
    );
    diamond.position.y = 1.96; g.add(diamond);
    return g;
  }

  for (let i = 0; i < 14; i++) {
    let u = (i / 14 + 0.038) % 1;
    if (u > RAMP_START - 0.025 && u < GAP_END + 0.045) u = (u + 0.16) % 1;
    const lat = ((i % 3) - 1) * 5.4;
    const p = trackPos(u, lat);
    const yBase = Math.max(WATER_Y + 0.22, roadElevation(u) || 0.32);
    const g = buildJerrycan();
    g.position.set(p.x, yBase, p.z);
    scene.add(g);
    pickups.push({ g, x: p.x, z: p.z, u, lat, baseY: yBase, active: true, respawnTimer: 0 });
  }

  // ---- 1B. Glowing Beach-Buggy-Style Speed Boost Pads right on the Canyon Road! ----
  const bpC = document.createElement('canvas'); bpC.width = 256; bpC.height = 512;
  const bpg = bpC.getContext('2d');
  bpg.fillStyle = '#0c1d2e'; bpg.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 86) {
    bpg.fillStyle = y % 172 === 0 ? '#00e5ff' : '#ffd82e';
    bpg.beginPath();
    bpg.moveTo(28, y + 72); bpg.lineTo(128, y + 10); bpg.lineTo(228, y + 72);
    bpg.lineTo(228, y + 98); bpg.lineTo(128, y + 36); bpg.lineTo(28, y + 98);
    bpg.closePath(); bpg.fill();
  }
  const boostPadTex = new THREE.CanvasTexture(bpC);
  boostPadTex.wrapS = boostPadTex.wrapT = THREE.RepeatWrapping;
  boostPadTex.colorSpace = THREE.SRGBColorSpace;
  const boostPadMat = new THREE.MeshBasicMaterial({ map: boostPadTex, polygonOffset: true, polygonOffsetFactor: -3 });
  const boostPadGeo = new THREE.PlaneGeometry(5.6, 11.0).rotateX(-Math.PI / 2);
  const boostPads = [];
  [0.06, 0.16, 0.27, 0.41, 0.54, 0.67, 0.79, 0.91].forEach((u, i) => {
    const lat = (i % 2 === 0 ? 0 : (i % 4 === 1 ? -4.2 : 4.2));
    const p = trackPos(u, lat);
    const yBase = Math.max(WATER_Y + 0.18, roadElevation(u) || 1.2);
    const m = new THREE.Mesh(boostPadGeo, boostPadMat);
    m.position.set(p.x, yBase + 0.12, p.z);
    m.rotation.y = Math.atan2(p.tx, p.tz);
    scene.add(m);
    boostPads.push({ x: p.x, z: p.z, u, lat, tx: p.tx, tz: p.tz, cooldown: {} });
  });

  // ---- 2. Volumetric 4D Shader Fire Plume Material ----
  const volFireMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: timeUniform },
    vertexShader: `
      uniform float uTime;
      varying float vH;
      void main() {
        vec3 p = position;
        vH = clamp((p.y + 1.3) / 2.6, 0.0, 1.0);
        float sway = sin(uTime * 11.5 + p.y * 3.4 + p.x * 2.5) * 0.28 * vH;
        float twist = cos(uTime * 9.2 + p.y * 2.8 + p.z * 2.5) * 0.24 * vH;
        p.x += sway; p.z += twist;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vH;
      void main() {
        float flicker = 0.85 + 0.25 * sin(uTime * 19.0 - vH * 8.0);
        vec3 core = vec3(1.0, 0.96, 0.72);
        vec3 mid  = vec3(1.0, 0.44, 0.06);
        vec3 tip  = vec3(0.75, 0.07, 0.01);
        vec3 col = mix(core, mid, smoothstep(0.05, 0.55, vH));
        col = mix(col, tip, smoothstep(0.55, 0.98, vH));
        float alpha = (1.0 - smoothstep(0.50, 1.0, vH)) * smoothstep(0.0, 0.14, vH) * flicker * 0.92;
        gl_FragColor = vec4(col * 1.55, alpha);
      }
    `
  });

  // ---- 3. Track Hazards (Burning Barrels, Steel Spike Strips, Rock Piles) ----
  const hazardDefs = [
    { u: 0.11, lat: 4.8, type: 'barrel' }, { u: 0.18, lat: -4.4, type: 'spikes' },
    { u: 0.24, lat: 4.0, type: 'rock' },   { u: 0.30, lat: -5.0, type: 'barrel' },
    { u: 0.36, lat: 4.8, type: 'spikes' }, { u: 0.41, lat: -3.6, type: 'rock' },
    { u: 0.61, lat: 4.8, type: 'barrel' }, { u: 0.68, lat: -4.4, type: 'spikes' },
    { u: 0.76, lat: 4.4, type: 'rock' },   { u: 0.84, lat: -4.4, type: 'barrel' },
    { u: 0.90, lat: 4.8, type: 'spikes' }, { u: 0.95, lat: -4.0, type: 'rock' }
  ];

  const hazards = [];
  const drumMat = textures.makeCarPaint(0x284056, 0.6);
  const spikeGeo = new THREE.ConeGeometry(0.09, 0.82, 8);

  hazardDefs.forEach((sp, idx) => {
    const p = trackPos(sp.u, sp.lat);
    const yBase = Math.max(WATER_Y + 0.06, roadElevation(sp.u) || 0.25);
    const g = new THREE.Group();
    g.position.set(p.x, yBase, p.z);
    let radius = 2.4, dmg = 14, slow = 0.6, fireLight = null;

    if (sp.type === 'barrel') {
      for (const [ox, oz] of [[-0.65, 0], [0.65, 0.45]]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.65, 16), drumMat);
        drum.position.set(ox, 0.82, oz); drum.castShadow = true; g.add(drum);
        for (const hy of [0.35, 0.82, 1.30]) {
          const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.045, 6, 16).rotateX(Math.PI / 2), textures.mats.darkSteel);
          hoop.position.set(ox, hy, oz); g.add(hoop);
        }
      }
      const outerPlume = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.7, 12, 8, true), volFireMat);
      outerPlume.position.set(0, 2.55, 0.2); g.add(outerPlume);
      const innerPlume = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.1, 10, 6, true), volFireMat);
      innerPlume.position.set(0.1, 2.35, 0.25); g.add(innerPlume);
      // Pure 3D volumetric fire plume — zero flat 2D glow sprite!
      fireLight = null;
      dmg = 6; slow = 0.72; radius = 2.5;
    } else if (sp.type === 'spikes') {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 2.4), textures.mats.darkSteel);
      plate.position.y = 0.11; plate.castShadow = plate.receiveShadow = true; g.add(plate);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.14, 0.28), textures.mats.chrome);
      beam.position.set(0, 0.24, 0); g.add(beam);
      for (let i = 0; i < 10; i++) {
        const s = new THREE.Mesh(spikeGeo, textures.mats.spikeSteel);
        s.position.set(-1.8 + (i % 5) * 0.9, 0.60, i < 5 ? -0.68 : 0.68);
        s.castShadow = true; g.add(s);
      }
      g.rotation.y = Math.atan2(p.tx, p.tz);
      dmg = 8; slow = 0.62; radius = 2.55;
    } else {
      const b1 = rockFactory(2.0, idx + 200); b1.position.set(0, 0.65, 0); g.add(b1);
      const b2 = rockFactory(1.2, idx + 230); b2.position.set(1.4, 0.35, 0.6); g.add(b2);
      const b3 = rockFactory(1.0, idx + 260); b3.position.set(-1.2, 0.30, -0.5); g.add(b3);
      dmg = 10; slow = 0.45; radius = 2.65;
    }

    scene.add(g);
    const solidRadius = sp.type === 'barrel' ? 1.28 : (sp.type === 'rock' ? 2.15 : 0);
    hazards.push({ g, x: p.x, z: p.z, u: sp.u, lat: sp.lat, radius, solidRadius, dmg, slow, type: sp.type, fireLight, cooldown: {} });
  });

  // ---- 4. Dynamic Falling Canyon Rockslide Event ----
  const fallingRocks = [];
  let slideTimer = 10.0;

  function spawnRockslideNearPlayer(player) {
    if (!player || !player.alive) return;
    const aheadU = (player.u + 0.052) % 1;
    if (aheadU > RAMP_START - 0.04 && aheadU < GAP_END + 0.05) return;
    const spawnLat = 16.5;
    const p = trackPos(aheadU, spawnLat);
    const startY = terrainHeight(p.x, p.z) + 18;
    const targetP = trackPos(aheadU, (Math.random() - 0.5) * 10);

    for (let i = 0; i < 3; i++) {
      const r = 1.2 + Math.random() * 0.9;
      const m = rockFactory(r, Math.floor(Math.random() * 900) + 400);
      m.position.set(p.x + (Math.random() - 0.5) * 6, startY + i * 3.5, p.z + (Math.random() - 0.5) * 6);
      scene.add(m);
      const dirX = (targetP.x - p.x) * 0.32;
      const dirZ = (targetP.z - p.z) * 0.32;
      fallingRocks.push({
        mesh: m, r,
        x: m.position.x, y: m.position.y, z: m.position.z,
        vx: dirX, vy: -2, vz: dirZ,
        rotX: (Math.random() - 0.5) * 4, rotZ: (Math.random() - 0.5) * 4,
        life: 9.0, hitCooldown: {}
      });
    }
    return true;
  }

  function reset() {
    for (const p of pickups) {
      p.active = true; p.respawnTimer = 0; p.g.visible = true;
    }
    for (const h of hazards) h.cooldown = {};
    for (const bp of boostPads) bp.cooldown = {};
    while (fallingRocks.length) {
      const fr = fallingRocks.pop();
      scene.remove(fr.mesh);
    }
    slideTimer = 9.0;
  }

  function update(dt, timeSec, cars, player, applyDamage, showBanner) {
    // Scroll Boost Pad chevrons & trigger instant speed surge!
    boostPadTex.offset.y = -(timeSec * 1.6) % 1;
    for (const bp of boostPads) {
      for (const c of cars) {
        if (!c.alive || c.airborne) continue;
        if (bp.cooldown[c.id] > 0) { bp.cooldown[c.id] -= dt; continue; }
        if (Math.hypot(c.x - bp.x, c.z - bp.z) < 4.8) {
          bp.cooldown[c.id] = 1.6;
          c.vx += bp.tx * 28;
          c.vz += bp.tz * 28;
          c.nitro = Math.min(100, c.nitro + 30);
          if (c.isPlayer) { audio.playPickup(); showBanner('SPEED BOOST! +30% NITRO', 0.9); }
        }
      }
    }

    // Pickups bobbing & collection
    for (const p of pickups) {
      if (!p.active) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) { p.active = true; p.g.visible = true; }
        continue;
      }
      p.g.rotation.y = timeSec * 2.1;
      p.g.position.y = p.baseY + Math.sin(timeSec * 3.4 + p.x) * 0.20;
      const orb = p.g.getObjectByName('orbitRing');
      if (orb) orb.rotation.z = timeSec * 2.6;
      for (const c of cars) {
        if (!c.alive) continue;
        if (Math.hypot(c.x - p.x, c.z - p.z) < 3.6) {
          c.fuel = Math.min(100, c.fuel + 45);
          c.nitro = Math.min(100, c.nitro + 42);
          p.active = false; p.g.visible = false; p.respawnTimer = 14;
          if (c.isPlayer) {
            audio.playPickup();
            showBanner('+45% FUEL  +42% NITRO', 1.15);
          }
          break;
        }
      }
    }

    // Track hazards
    for (const h of hazards) {
      if (h.fireLight) {
        h.fireLight.intensity = 3.2 + Math.sin(timeSec * 16 + h.x) * 0.9;
      }
      for (const c of cars) {
        if (!c.alive || c.airborne) continue;
        if (h.cooldown[c.id] > 0) { h.cooldown[c.id] -= dt; continue; }
        // Solid push-out is now permanently enforced EVERY sub-step inside physics.js!
        // Here we only trigger damage/sparks/slowdown feedback.
        if (Math.hypot(c.x - h.x, c.z - h.z) < h.radius + 1.65) {
          h.cooldown[c.id] = 0.85;
          applyDamage(c, h.dmg, null, { x: h.x, z: h.z });
          vfx.spawnSparks(c.x, c.y + 0.9, c.z, 14);
          if (h.type === 'barrel') {
            vfx.spawnDust(h.x, c.y + 1.6, h.z, 0, 0, 4.2, false, 0x26221e);
          } else if (h.type === 'spikes') {
            c.vx *= h.slow; c.vz *= h.slow;
          }
          if (c.isPlayer) {
            audio.crash(0.9, { x: h.x, y: c.y, z: h.z });
            const lbl = h.type === 'barrel' ? 'OIL BARREL!' : h.type === 'spikes' ? 'SPIKE TRAP!' : 'ROCKSLIDE!';
            showBanner(`${lbl} -${h.dmg} ARMOR`, 1.1);
          }
        }
      }
    }

    // Dynamic Canyon Rockslide Event
    slideTimer -= dt;
    if (slideTimer <= 0) {
      slideTimer = 18 + Math.random() * 14;
      if (spawnRockslideNearPlayer(player)) {
        showBanner('WARNING: ROCKSLIDE AHEAD!', 1.8);
      }
    }

    for (let i = fallingRocks.length - 1; i >= 0; i--) {
      const fr = fallingRocks[i];
      fr.life -= dt;
      if (fr.life <= 0) {
        scene.remove(fr.mesh);
        fallingRocks.splice(i, 1);
        continue;
      }
      fr.vy -= 24 * dt;
      fr.x += fr.vx * dt;
      fr.y += fr.vy * dt;
      fr.z += fr.vz * dt;
      const gY = terrainHeight(fr.x, fr.z) + fr.r * 0.55;
      if (fr.y < gY) {
        if (fr.vy < -8) vfx.spawnDust(fr.x, gY, fr.z, 0, 0, 3.8, false, 0xcab088);
        fr.y = gY;
        fr.vy *= -0.32;
        fr.vx *= 0.85;
        fr.vz *= 0.85;
      }
      fr.mesh.position.set(fr.x, fr.y, fr.z);
      fr.mesh.rotation.x += fr.rotX * dt;
      fr.mesh.rotation.z += fr.rotZ * dt;

      for (const c of cars) {
        if (!c.alive || fr.hitCooldown[c.id] > 0) continue;
        if (Math.hypot(c.x - fr.x, c.z - fr.z) < fr.r + 1.8 && Math.abs(c.y - fr.y) < 2.8) {
          fr.hitCooldown[c.id] = 1.0;
          applyDamage(c, 16, null, { x: fr.x, z: fr.z });
          c.vx *= 0.65; c.vz *= 0.65;
          vfx.spawnSparks(c.x, c.y + 1.0, c.z, 12);
          if (c.isPlayer) audio.crash(0.95, { x: fr.x, y: fr.y, z: fr.z });
        }
      }
    }
  }

  return { pickups, hazards, boostPads, fallingRocks, reset, update };
}
