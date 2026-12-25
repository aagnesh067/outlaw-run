// =============================================================================
// WASTELAND RUN — Grand Senora Desert Canyon Environment & Storytelling Props
// Stratified Sandstone Cliffs, Arches, Organic Joshua Trees, Ribbed Saguaros,
// Sculpted 3D Grass/Agave/Sagebrush, Telegraph Poles, Outposts, Wrecked Cars &
// Subsurface-Scattering Tattered Start/Finish Flags
// =============================================================================
import * as THREE from 'three';
import { clamp, lerp, smoothstep, hash2, fbm, createRng, mergeGeometries, paintVertexAO } from '../core/noise.js';
import {
  TRACK_WIDTH, WATER_Y, RAMP_START, LAND_END,
  trackFrame, trackPos, terrainHeight
} from './track.js';

const CAUSTIC_SNIPPET = `
  float rockCaustic(vec2 p, float t) {
    vec2 i = p;
    float c = 1.0;
    for (int n = 0; n < 3; n++) {
      float tt = t * (1.0 - (3.0 / float(n + 1)));
      i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
      c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.006), p.y / (cos(i.y + tt) / 0.006)));
    }
    return pow(abs(1.15 - pow(c / 3.0, 1.35)), 6.0);
  }
`;

export function createEnvironmentSystem(scene, textures, timeUniform, sunDir, foliageDensity = 1.0) {
  const rng = createRng(2026);
  const dummy = new THREE.Object3D();
  const colliders = []; // Centralized solid physical colliders for zero clipping!

  // Triplanar-inspired weathered sandstone rock materials with wet waterline & caustics
  const rockMats = [0xc2a080, 0xb28f70, 0xa28266].map(hex => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      map: textures.rock.map,
      normalMap: textures.rock.normalMap,
      normalScale: new THREE.Vector2(3.1, 3.1),
      roughnessMap: textures.rock.roughnessMap,
      roughness: 0.90,
      metalness: 0.03,
      envMapIntensity: 0.46,
      vertexColors: true
    });
    m.onBeforeCompile = shader => {
      shader.uniforms.uTime = timeUniform;
      shader.uniforms.uWaterY = { value: WATER_Y };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRkWPos;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRkWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uTime;\nuniform float uWaterY;\nvarying vec3 vRkWPos;\n${CAUSTIC_SNIPPET}`)
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          float rkWet = 1.0 - smoothstep(uWaterY - 0.1, uWaterY + 0.55, vRkWPos.y);
          diffuseColor.rgb *= mix(1.0, 0.44, rkWet);
        `)
        .replace('#include <dithering_fragment>', `
          vec3 vRkDir = normalize(vViewPosition);
          float rkFres = pow(1.0 - clamp(abs(dot(normalize(normal), vRkDir)), 0.0, 1.0), 3.4);
          gl_FragColor.rgb += vec3(0.95, 0.78, 0.54) * rkFres * 0.22;
          if (vRkWPos.y < uWaterY + 0.08) {
            float d = clamp(uWaterY - vRkWPos.y, 0.0, 3.2);
            float cs = rockCaustic(vRkWPos.xz * 0.24, uTime * 0.95);
            gl_FragColor.rgb += vec3(1.0, 0.88, 0.54) * cs * smoothstep(0.0, 0.16, d) * 0.92;
          }
          #include <dithering_fragment>
        `);
    };
    return m;
  });

  function createBoulderMesh(radius, seed) {
    // Optimized subdivision (2 = 320 tris instead of 1,280 -> 4x faster rendering & shadows!)
    const geo = new THREE.IcosahedronGeometry(radius, 2);
    const p = geo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const a1 = hash2(seed, 1.1) * Math.PI * 2;
    const a2 = a1 + 1.9 + hash2(seed, 2.3) * 1.1;
    const p1x = Math.cos(a1), p1z = Math.sin(a1);
    const p2x = Math.cos(a2), p2z = Math.sin(a2);
    const sx = 1.12 + hash2(seed, 3.7) * 0.58;
    const sz = 0.82 + hash2(seed, 4.9) * 0.46;
    const sy = 0.58 + hash2(seed, 5.3) * 0.26;

    for (let j = 0; j < p.count; j++) {
      let vx = p.getX(j), vy = p.getY(j), vz = p.getZ(j);
      const len = Math.hypot(vx, vy, vz) || 1;
      const nx = vx / len, ny = vy / len, nz = vz / len;
      vx *= sx; vz *= sz; vy *= sy;

      // Angular sheared strata cleavage planes (avoids blobby potato look!)
      const topSlope = vy - vx * 0.14 + Math.sin(vy * 3.0) * 0.08;
      if (topSlope > radius * 0.34) vy -= (topSlope - radius * 0.34) * 0.62;
      const d1 = vx * p1x + vz * p1z;
      if (d1 > radius * 0.50) { const c = (d1 - radius * 0.50) * 0.55; vx -= p1x * c; vz -= p1z * c; }
      const d2 = vx * p2x + vz * p2z;
      if (d2 > radius * 0.52) { const c = (d2 - radius * 0.52) * 0.50; vx -= p2x * c; vz -= p2z * c; }

      const w1 = fbm(nx * 2.4 + seed * 3.1, nz * 2.4 + ny * 1.8, 3) - 0.5;
      const w2 = fbm(nx * 5.8 + seed * 7.3, ny * 5.8 + nz * 4.5, 2) - 0.5;
      const strata = Math.sin(vy * 3.6 + w1 * 2.0) * 0.045;
      const disp = 1.0 + w1 * 0.26 + w2 * 0.075 + strata;
      vx *= disp; vy *= disp; vz *= disp;
      p.setXYZ(j, vx, vy, vz);

      // Baked bottom contact AO + wind-blown pale dust cap on upward faces
      const baseAO = 0.28 + 0.72 * smoothstep(-radius * 0.48, radius * 0.22, vy);
      const dustTop = smoothstep(0.24, 0.82, ny) * 0.14;
      cols[j * 3] = clamp((baseAO + dustTop) * 1.02, 0.24, 1.08);
      cols[j * 3 + 1] = clamp((baseAO + dustTop) * 0.99, 0.22, 1.04);
      cols[j * 3 + 2] = clamp((baseAO + dustTop) * 0.93, 0.20, 0.98);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rockMats[seed % rockMats.length]);
    m.castShadow = radius >= 2.4;
    m.receiveShadow = true;
    return m;
  }

  // Expose rock factory for hazards module (rockslides!)
  const rockFactory = createBoulderMesh;

  // ---- 1. Scattered Canyon Boulders, Talus Piles & Shore Rocks (deeply grounded!) ----
  for (let i = 0, placed = 0; placed < 115 && i < 2000; i++) {
    const isShore = i % 4 === 0;
    const lat = isShore ? (-11.6 - rng() * 16) : (14.2 + rng() * 28);
    const p = trackPos(rng(), lat);
    const h = terrainHeight(p.x, p.z);
    if (h < -3.4 || h > 16) continue;
    const hDx = Math.abs(terrainHeight(p.x + 2.5, p.z) - h);
    const hDz = Math.abs(terrainHeight(p.x, p.z + 2.5) - h);
    if (hDx > 1.1 || hDz > 1.1) continue;
    placed++;
    const r = isShore ? (1.0 + rng() * 2.0) : (1.5 + rng() * 3.8);
    const m = createBoulderMesh(r, placed);
    m.position.set(p.x, h - r * 0.68, p.z);
    m.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    scene.add(m);
    if (Math.abs(lat) < TRACK_WIDTH * 1.15) {
      colliders.push({ x: p.x, z: p.z, radius: r * 0.94, type: 'rock', bounce: 0.45 });
    }
  }

  // Sculpted angular stratified sandstone arches (never smooth round donuts!)
  function buildNaturalArch(u, lat, span = 30, height = 21) {
    const p = trackPos(u, lat);
    const h = terrainHeight(p.x, p.z);
    const archGroup = new THREE.Group();
    archGroup.position.set(p.x, h - 2.4, p.z);
    archGroup.rotation.y = Math.atan2(p.tx, p.tz) + Math.PI * 0.5;

    // Two heavy eroded buttress piers + irregular layered sandstone lintel bridge
    for (const side of [-1, 1]) {
      const b1 = createBoulderMesh(5.8, side > 0 ? 311 : 322);
      b1.scale.set(1.1, 2.2, 1.3); b1.position.set(side * span * 0.46, height * 0.28, 0);
      const b2 = createBoulderMesh(4.6, side > 0 ? 333 : 344);
      b2.scale.set(1.2, 1.8, 1.1); b2.position.set(side * span * 0.36, height * 0.66, (side > 0 ? 0.5 : -0.4));
      archGroup.add(b1, b2);
    }
    const lintel1 = createBoulderMesh(6.0, 355);
    lintel1.scale.set(2.5, 0.58, 1.15); lintel1.position.set(-span * 0.14, height * 0.90, 0.2);
    const lintel2 = createBoulderMesh(5.6, 366);
    lintel2.scale.set(2.4, 0.52, 1.05); lintel2.position.set(span * 0.16, height * 0.92, -0.2);
    archGroup.add(lintel1, lintel2);
    // Solid arch pillar colliders (never clip through canyon stone arches!)
    for (const side of [-1, 1]) {
      const lx = side * span * 0.46;
      const cosR = Math.cos(archGroup.rotation.y);
      const sinR = Math.sin(archGroup.rotation.y);
      colliders.push({ x: p.x + lx * cosR, z: p.z - lx * sinR, radius: 4.8, type: 'cliff', bounce: 0.35 });
    }
    scene.add(archGroup);
  }
  buildNaturalArch(0.30, 0, 32, 22);
  buildNaturalArch(0.81, 0, 32, 21);
  buildNaturalArch(0.06, -54, 34, 24);

  // Towering roadside sandstone hoodoos/spires
  [0.19, 0.37, 0.61, 0.77, 0.91].forEach((u, idx) => {
    const p = trackPos(u, 22 + (idx % 2) * 8);
    const h = terrainHeight(p.x, p.z);
    const spire = new THREE.Group();
    spire.position.set(p.x, h - 1.5, p.z);
    const base = createBoulderMesh(6.5, idx + 70); base.scale.set(1.2, 2.2, 1.0); base.position.y = 4.5;
    const mid = createBoulderMesh(4.2, idx + 80); mid.scale.set(0.95, 1.9, 0.95); mid.position.set(0.4, 13.5, -0.3);
    const cap = createBoulderMesh(5.2, idx + 90); cap.scale.set(1.4, 0.52, 1.15); cap.position.set(0.2, 20.5, 0.1);
    spire.add(base, mid, cap);
    scene.add(spire);
  });

  // ---- 3. Wind-Swaying 3D Vegetation (Zero 2D Cards or Floating Spheres!) ----
  function applyWindSway(mat, amp = 0.13) {
    mat.onBeforeCompile = shader => {
      shader.uniforms.uTime = timeUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          float swayMask = clamp(position.y * 0.8, 0.0, 2.4);
          float ph = uTime * 2.0 + instanceMatrix[3][0] * 0.15 + instanceMatrix[3][2] * 0.15;
          transformed.x += sin(ph) * ${amp.toFixed(3)} * swayMask;
          transformed.z += cos(ph * 0.84) * ${(amp * 0.65).toFixed(3)} * swayMask;
        `);
    };
    return mat;
  }

  function createGrassClumpGeo() {
    const pos = [], norm = [], col = [];
    const blades = 11;
    for (let b = 0; b < blades; b++) {
      const ang = (b / blades) * Math.PI * 2 + (b % 3) * 0.3;
      const dist = 0.10 + (b % 3) * 0.22;
      const ox = Math.cos(ang) * dist, oz = Math.sin(ang) * dist;
      const w0 = 0.088, h = 0.72 + (b % 4) * 0.24;
      const bend = 0.28 + (b % 3) * 0.14;
      const dx = Math.cos(ang), dz = Math.sin(ang);
      const px = -dz, pz = dx;
      const segs = 3;
      const gold = b % 2 === 0;
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs, t1 = (s + 1) / segs;
        const y0 = t0 * h, y1 = t1 * h;
        const b0 = t0 * t0 * bend, b1 = t1 * t1 * bend;
        const hw0 = w0 * (1 - t0 * 0.88), hw1 = w0 * (1 - t1 * 0.96);
        const c0x = ox + dx * b0, c0z = oz + dz * b0;
        const c1x = ox + dx * b1, c1z = oz + dz * b1;
        const p00 = [c0x - px * hw0, y0, c0z - pz * hw0];
        const p01 = [c0x + px * hw0, y0, c0z + pz * hw0];
        const p10 = [c1x - px * hw1, y1, c1z - pz * hw1];
        const p11 = [c1x + px * hw1, y1, c1z + pz * hw1];
        const s0 = lerp(0.32, 1.0, t0), s1 = lerp(0.32, 1.0, t1);
        const r0 = (gold ? 0.56 : 0.38) * s0, g0 = (gold ? 0.48 : 0.40) * s0, bl0 = (gold ? 0.24 : 0.18) * s0;
        const r1 = (gold ? 0.66 : 0.46) * s1, g1 = (gold ? 0.56 : 0.48) * s1, bl1 = (gold ? 0.28 : 0.22) * s1;
        const nx = dx * 0.32, ny = 0.90, nz = dz * 0.32;
        pos.push(...p00, ...p01, ...p10);
        norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
        col.push(r0, g0, bl0, r0, g0, bl0, r1, g1, bl1);
        if (s < segs - 1) {
          pos.push(...p01, ...p11, ...p10);
          norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
          col.push(r0, g0, bl0, r1, g1, bl1, r1, g1, bl1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  function createDesertSagebrushGeo() {
    const parts = [];
    // Branching woody stems + olive-sage curved twig tufts
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + hash2(i, 3.1) * 0.4;
      const tilt = 0.35 + hash2(i, 7.2) * 0.72;
      const len = 0.85 + hash2(i, 9.4) * 0.65;
      const stem = new THREE.CylinderGeometry(0.025, 0.055, len, 5);
      stem.translate(0, len * 0.5, 0);
      stem.rotateX(tilt);
      stem.rotateY(ang);
      paintVertexAO(stem, 0.32, 0.28, 0.22, 0.35, 0, len);
      parts.push(stem);

      const tipDist = Math.sin(tilt) * len;
      const tipY = Math.cos(tilt) * len;
      const tx = Math.sin(ang) * tipDist;
      const tz = Math.cos(ang) * tipDist;
      // 3-blade leaf cluster per twig
      for (let k = 0; k < 3; k++) {
        const leaf = new THREE.ConeGeometry(0.16, 0.48, 4);
        leaf.scale(1.0, 1.0, 0.30);
        leaf.rotateX(0.4 + k * 0.4);
        leaf.rotateY(ang + k * 2.1);
        leaf.translate(tx, tipY, tz);
        paintVertexAO(leaf, 0.38, 0.44, 0.28, 0.52, tipY - 0.3, tipY + 0.4);
        parts.push(leaf);
      }
    }
    return mergeGeometries(parts);
  }

  function createAgaveGeo() {
    const parts = [];
    const tiers = [
      { count: 10, len: 1.65, w: 0.22, tilt: 1.12, y: 0.12 },
      { count: 8, len: 1.38, w: 0.18, tilt: 0.70, y: 0.22 },
      { count: 5, len: 1.12, w: 0.15, tilt: 0.30, y: 0.28 }
    ];
    for (const t of tiers) {
      for (let i = 0; i < t.count; i++) {
        const ang = (i / t.count) * Math.PI * 2 + t.tilt;
        const leaf = new THREE.ConeGeometry(t.w, t.len, 5);
        leaf.scale(1.0, 1.0, 0.26);
        leaf.translate(0, t.len * 0.5, 0);
        leaf.rotateX(t.tilt);
        leaf.rotateY(ang);
        leaf.translate(0, t.y, 0);
        paintVertexAO(leaf, 0.28 + (i % 3) * 0.03, 0.42 + (i % 2) * 0.04, 0.26, 0.36, 0, 1.4);
        parts.push(leaf);
      }
    }
    return mergeGeometries(parts);
  }

  function createFlutedSaguaroGeo() {
    const parts = [];
    const fluted = (rB, rT, h, seg = 14) => {
      const g = new THREE.CylinderGeometry(rT, rB, h, seg, 7);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const a = Math.atan2(vz, vx);
        const rib = 1.0 + Math.cos(a * 7) * 0.10;
        p.setXYZ(i, vx * rib, vy, vz * rib);
      }
      g.computeVertexNormals();
      return g;
    };
    const buildArm = (curvePts, rB, rT) => {
      const c = new THREE.CatmullRomCurve3(curvePts.map(p => new THREE.Vector3(...p)));
      const tube = new THREE.TubeGeometry(c, 14, rB, 10, false);
      const tp = tube.attributes.position;
      for (let i = 0; i < tp.count; i++) {
        const u = Math.floor(i / 11) / 14;
        const center = c.getPoint(clamp(u, 0, 1));
        const scale = lerp(1.0, rT / rB, u);
        tp.setXYZ(i, center.x + (tp.getX(i) - center.x) * scale, center.y + (tp.getY(i) - center.y) * scale, center.z + (tp.getZ(i) - center.z) * scale);
      }
      tube.computeVertexNormals();
      const cap = new THREE.SphereGeometry(rT, 10, 8);
      const end = curvePts[curvePts.length - 1];
      cap.translate(end[0], end[1], end[2]);
      return [tube, cap];
    };

    const trunk = fluted(0.46, 0.38, 6.4);
    trunk.translate(0, 3.2, 0);
    const cap = new THREE.SphereGeometry(0.38, 12, 8);
    cap.translate(0, 6.4, 0);
    parts.push(trunk, cap);

    parts.push(...buildArm([[0.15, 2.7, 0], [1.1, 2.85, 0], [1.3, 3.6, 0], [1.26, 5.4, 0]], 0.28, 0.22));
    parts.push(...buildArm([[-0.15, 3.4, 0.1], [-1.0, 3.55, 0.4], [-1.18, 4.3, 0.52], [-1.14, 5.9, 0.55]], 0.26, 0.20));

    const merged = mergeGeometries(parts);
    paintVertexAO(merged, 0.24, 0.38, 0.20, 0.40, 0, 6.6);
    return merged;
  }

  function createOrganicJoshuaTree() {
    const trunkParts = [];
    const rosetteParts = [];
    const makeBranch = (pts, r0, r1) => {
      const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      const t = new THREE.TubeGeometry(c, 12, r0, 8, false);
      const p = t.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const ring = Math.floor(i / 9) / 12;
        const ctr = c.getPoint(clamp(ring, 0, 1));
        const sc = lerp(1.0, r1 / r0, ring);
        p.setXYZ(i, ctr.x + (p.getX(i) - ctr.x) * sc, ctr.y + (p.getY(i) - ctr.y) * sc, ctr.z + (p.getZ(i) - ctr.z) * sc);
      }
      t.computeVertexNormals();
      trunkParts.push(t);
      const tip = pts[pts.length - 1];
      for (let k = 0; k < 16; k++) {
        const phi = Math.acos(1 - 2 * (k + 0.5) / 16);
        const theta = Math.PI * (1 + Math.sqrt(5)) * k;
        const blade = new THREE.ConeGeometry(0.09, 0.92, 4);
        blade.scale(1.0, 1.0, 0.28);
        blade.translate(0, 0.46, 0);
        blade.rotateX(phi * 0.85);
        blade.rotateY(theta);
        blade.translate(tip[0], tip[1], tip[2]);
        paintVertexAO(blade, 0.28 + (k % 3) * 0.03, 0.39 + (k % 2) * 0.05, 0.20, 0.48, tip[1] - 0.5, tip[1] + 0.9);
        rosetteParts.push(blade);
      }
    };

    const mainC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.18, 1.6, -0.1),
      new THREE.Vector3(-0.12, 3.2, 0.14),
      new THREE.Vector3(-0.22, 4.4, 0.06)
    ]);
    const trunk = new THREE.TubeGeometry(mainC, 16, 0.38, 9, false);
    const tp = trunk.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const ring = Math.floor(i / 10) / 16;
      const ctr = mainC.getPoint(clamp(ring, 0, 1));
      const sc = lerp(1.0, 0.52, ring);
      tp.setXYZ(i, ctr.x + (tp.getX(i) - ctr.x) * sc, ctr.y + (tp.getY(i) - ctr.y) * sc, ctr.z + (tp.getZ(i) - ctr.z) * sc);
    }
    trunk.computeVertexNormals();
    trunkParts.push(trunk);

    makeBranch([[-0.18, 3.8, 0.08], [-0.72, 4.8, 0.25], [-0.95, 5.7, 0.38]], 0.19, 0.11);
    makeBranch([[0.05, 2.7, 0.02], [0.75, 3.3, -0.35], [1.18, 4.25, -0.58]], 0.20, 0.11);
    makeBranch([[-0.08, 3.1, 0.12], [-0.15, 3.9, 0.85], [-0.24, 4.75, 1.05]], 0.18, 0.10);
    makeBranch([[0.08, 2.4, -0.10], [-0.35, 3.1, -0.78], [-0.52, 3.95, -1.02]], 0.18, 0.10);

    return { trunkGeo: mergeGeometries(trunkParts), rosetteGeo: mergeGeometries(rosetteParts) };
  }

  // Build instanced vegetation
  const dScale = clamp(foliageDensity, 0.35, 1.0);
  const grassGeo = createGrassClumpGeo();
  const grassMat = applyWindSway(new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.90, metalness: 0.0, envMapIntensity: 0.30
  }), 0.14);
  const grassMats = [];
  for (let i = 0; i < Math.round(1800 * dScale); i++) {
    const u = rng();
    const side = rng() < 0.24 ? -1 : 1;
    const lat = side > 0 ? (10.8 + Math.pow(rng(), 0.85) * 34) : (-10.4 - rng() * 5.0);
    const p = trackPos(u, lat);
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 0.22 || h > 22) continue;
    dummy.position.set(p.x, h - 0.16, p.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sc = 0.72 + rng() * 0.90;
    dummy.scale.set(sc, sc * (0.75 + rng() * 0.50), sc);
    dummy.updateMatrix();
    grassMats.push(dummy.matrix.clone());
  }
  // Optimize shadow map: heavy instanced flora does NOT re-draw inside shadow pass (~85% faster shadows!)
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassMats.length);
  grassMats.forEach((m, i) => grassInst.setMatrixAt(i, m));
  grassInst.receiveShadow = true;
  scene.add(grassInst);

  // Sagebrush (strict slope check + deeply grounded base so zero shrubs float!)
  const sageGeo = createDesertSagebrushGeo();
  const sageMat = applyWindSway(new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.88, metalness: 0.02
  }), 0.08);
  const sageMats = [];
  for (let i = 0; i < Math.round(160 * dScale); i++) {
    const p = trackPos(rng(), 12.2 + rng() * 30);
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 0.45 || h > 16) continue;
    const slope = Math.abs(terrainHeight(p.x + 1.5, p.z) - h) + Math.abs(terrainHeight(p.x, p.z + 1.5) - h);
    if (slope > 1.0) continue;
    dummy.position.set(p.x, h - 0.22, p.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sc = 0.72 + rng() * 0.95;
    dummy.scale.set(sc, sc * (0.78 + rng() * 0.36), sc);
    dummy.updateMatrix();
    sageMats.push(dummy.matrix.clone());
  }
  const sageInst = new THREE.InstancedMesh(sageGeo, sageMat, sageMats.length);
  sageMats.forEach((m, i) => sageInst.setMatrixAt(i, m));
  sageInst.receiveShadow = true;
  scene.add(sageInst);

  // Agave
  const agaveGeo = createAgaveGeo();
  const agaveMat = applyWindSway(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.82, metalness: 0.04, envMapIntensity: 0.34
  }), 0.04);
  const agaveMats = [];
  for (let i = 0; i < Math.round(120 * dScale); i++) {
    const p = trackPos(rng(), 12.6 + rng() * 28);
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 0.45 || h > 16) continue;
    const slope = Math.abs(terrainHeight(p.x + 1.5, p.z) - h) + Math.abs(terrainHeight(p.x, p.z + 1.5) - h);
    if (slope > 1.0) continue;
    dummy.position.set(p.x, h - 0.26, p.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sc = 0.65 + rng() * 0.95;
    dummy.scale.set(sc, sc * (0.8 + rng() * 0.32), sc);
    dummy.updateMatrix();
    agaveMats.push(dummy.matrix.clone());
  }
  const agaveInst = new THREE.InstancedMesh(agaveGeo, agaveMat, agaveMats.length);
  agaveMats.forEach((m, i) => agaveInst.setMatrixAt(i, m));
  agaveInst.receiveShadow = true;
  scene.add(agaveInst);

  // Saguaros
  const sagGeo = createFlutedSaguaroGeo();
  const sagMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02 });
  const sagMats = [];
  for (let i = 0; i < Math.round(80 * dScale); i++) {
    const p = trackPos(rng(), 15.0 + rng() * 34);
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 0.9 || h > 22) continue;
    const slope = Math.abs(terrainHeight(p.x + 2, p.z) - h) + Math.abs(terrainHeight(p.x, p.z + 2) - h);
    if (slope > 1.6) continue;
    dummy.position.set(p.x, h - 0.42, p.z);
    dummy.rotation.set((rng() - 0.5) * 0.06, rng() * Math.PI * 2, (rng() - 0.5) * 0.06);
    const sc = 0.75 + rng() * 0.80;
    dummy.scale.set(sc, sc * (0.85 + rng() * 0.42), sc);
    dummy.updateMatrix();
    sagMats.push(dummy.matrix.clone());
  }
  const sagInst = new THREE.InstancedMesh(sagGeo, sagMat, sagMats.length);
  sagMats.forEach((m, i) => sagInst.setMatrixAt(i, m));
  sagInst.castShadow = sagInst.receiveShadow = true;
  scene.add(sagInst);

  // Organic Joshua Trees
  const josh = createOrganicJoshuaTree();
  const jRosMat = applyWindSway(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.85, metalness: 0.03
  }), 0.03);
  const jMats = [];
  for (let i = 0; i < Math.round(70 * dScale); i++) {
    const p = trackPos(rng(), 16.8 + rng() * 32);
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 1.2 || h > 22) continue;
    const slope = Math.abs(terrainHeight(p.x + 2.5, p.z) - h) + Math.abs(terrainHeight(p.x, p.z + 2.5) - h);
    if (slope > 1.6) continue;
    dummy.position.set(p.x, h - 0.42, p.z);
    dummy.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
    const sc = 0.85 + rng() * 0.78;
    dummy.scale.set(sc, sc * (0.88 + rng() * 0.32), sc);
    dummy.updateMatrix();
    jMats.push(dummy.matrix.clone());
  }
  const jTrunkInst = new THREE.InstancedMesh(josh.trunkGeo, textures.mats.woodBark, jMats.length);
  const jRosInst = new THREE.InstancedMesh(josh.rosetteGeo, jRosMat, jMats.length);
  jMats.forEach((m, i) => { jTrunkInst.setMatrixAt(i, m); jRosInst.setMatrixAt(i, m); });
  jTrunkInst.castShadow = jTrunkInst.receiveShadow = true;
  jRosInst.castShadow = jRosInst.receiveShadow = true;
  scene.add(jTrunkInst, jRosInst);

  // ---- 4. Wooden Telegraph Poles with Sagging Cables (Grand Senora Highway Feel!) ----
  const poleMat = textures.mats.weatheredWood;
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x1c1814 });
  let prevPole = null;
  for (let i = 0; i < 42; i++) {
    const u = i / 42;
    if (u > RAMP_START - 0.025 && u < LAND_END + 0.025) { prevPole = null; continue; }
    const p = trackPos(u, 15.8);
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 0.3 || h > 22) { prevPole = null; continue; }

    const poleG = new THREE.Group();
    poleG.position.set(p.x, h - 0.3, p.z);
    poleG.rotation.y = Math.atan2(p.tx, p.tz);
    poleG.rotation.z = (rng() - 0.5) * 0.07;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 8.8, 7), poleMat);
    shaft.position.y = 4.4; shaft.castShadow = true; poleG.add(shaft);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), poleMat);
    arm.position.set(0, 7.9, 0); poleG.add(arm);
    for (const ix of [-1.05, 0, 1.05]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6), textures.mats.chrome);
      ins.position.set(ix, 8.1, 0); poleG.add(ins);
    }
    scene.add(poleG);
    colliders.push({ x: p.x, z: p.z, radius: 0.85, type: 'pole', bounce: 0.55 });

    const currTop = new THREE.Vector3(p.x, h + 7.8, p.z);
    if (prevPole && prevPole.distanceTo(currTop) < 62) {
      for (const offset of [-0.95, 0.95]) {
        const right = new THREE.Vector3(p.rx * offset, 0, p.rz * offset);
        const a = prevPole.clone().add(right);
        const b = currTop.clone().add(right);
        const mid = a.clone().lerp(b, 0.5);
        mid.y -= 1.35 + a.distanceTo(b) * 0.02;
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.032, 4, false), cableMat);
        scene.add(wire);
      }
    }
    prevPole = currTop;
  }

  // ---- 5. Destructible Roadside Ranch Fence Posts & Static Rails ----
  const destructibleProps = [];
  const fPostGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.85, 6);
  fPostGeo.translate(0, 0.92, 0);
  for (let i = 0; i < 88; i++) {
    const u = i / 88;
    if ((u > RAMP_START - 0.02 && u < LAND_END + 0.02) || Math.sin(u * Math.PI * 10) < 0.12) continue;
    const p = trackPos(u, 11.4);
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 0.25 || h > 16) continue;
    const post = new THREE.Mesh(fPostGeo, textures.mats.weatheredWood);
    post.position.set(p.x, h - 0.12, p.z);
    post.rotation.set((rng() - 0.5) * 0.08, Math.atan2(p.tx, p.tz), (rng() - 0.5) * 0.08);
    post.castShadow = post.receiveShadow = true;
    scene.add(post);
    destructibleProps.push({
      mesh: post,
      x: p.x, y: h - 0.12, z: p.z,
      vx: 0, vy: 0, vz: 0,
      rx: 0, rz: 0,
      radius: 0.9,
      broken: false,
      life: 6.0
    });
  }

  // ---- 6. Environmental Storytelling: Abandoned Rusted Wrecks, Water Towers & Outposts ----
  function buildRustedWreck(u, lat) {
    const p = trackPos(u, lat);
    const h = terrainHeight(p.x, p.z);
    const g = new THREE.Group();
    g.position.set(p.x, h - 0.25, p.z);
    g.rotation.set(0.08, rng() * Math.PI * 2, 0.22);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.65, 4.4), textures.mats.corrugatedRust);
    body.position.y = 0.55; body.castShadow = body.receiveShadow = true; g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.58, 2.0), textures.mats.corrugatedRust);
    cab.position.set(0, 1.08, -0.35); cab.rotation.x = -0.08; cab.castShadow = true; g.add(cab);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.55), textures.mats.darkSteel);
    hood.position.set(0, 0.96, 1.25); hood.rotation.set(-0.22, 0.12, 0.08); g.add(hood);
    for (const [wx, wz] of [[-1.02, 1.35], [1.02, -1.35], [-1.02, -1.35]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 14).rotateZ(Math.PI / 2), textures.mats.tireRubber);
      wheel.position.set(wx, 0.36, wz); g.add(wheel);
    }
    scene.add(g);
    colliders.push({ x: p.x, z: p.z, radius: 2.35, type: 'wreck', bounce: 0.35 });
  }
  [0.10, 0.32, 0.58, 0.76, 0.92].forEach((u, i) => buildRustedWreck(u, i % 2 === 0 ? 15.8 : -14.2));

  function buildWaterTower(x, z) {
    const h = Math.min(
      terrainHeight(x, z),
      terrainHeight(x - 2, z - 2),
      terrainHeight(x + 2, z + 2)
    );
    const g = new THREE.Group();
    g.position.set(x, h - 1.2, z);
    for (const [lx, lz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 10.2, 8), textures.mats.weatheredWood);
      leg.position.set(lx, 5.1, lz);
      leg.rotation.z = lx > 0 ? 0.08 : -0.08; leg.rotation.x = lz > 0 ? -0.08 : 0.08;
      leg.castShadow = true; g.add(leg);
      // Cross braces
      const brace = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.14), textures.mats.weatheredWood);
      brace.position.set(0, 4.4, lz); brace.rotation.z = lx > 0 ? 0.65 : -0.65;
      g.add(brace);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 4.6), textures.mats.weatheredWood);
    deck.position.y = 9.8; deck.castShadow = true; g.add(deck);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 4.4, 18), textures.mats.weatheredWood);
    tank.position.y = 12.1; tank.castShadow = true; g.add(tank);
    for (const hy of [10.6, 12.1, 13.6]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.06, 6, 20).rotateX(Math.PI / 2), textures.mats.darkSteel);
      hoop.position.y = hy; g.add(hoop);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.75, 18), textures.mats.corrugatedRust);
    roof.position.y = 15.15; roof.castShadow = true; g.add(roof);
    scene.add(g);
    colliders.push({ x, z, radius: 2.8, type: 'tower', bounce: 0.38 });
  }

  function buildGasOutpost(x, z, rotY) {
    const h = terrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, h - 0.35, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 5.2), textures.mats.corrugatedRust);
    body.position.y = 1.8; body.castShadow = body.receiveShadow = true; g.add(body);
    // Canopy overhang & support columns
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.28, 8.6), textures.mats.darkSteel);
    canopy.position.set(0, 3.9, 1.5); canopy.rotation.x = 0.06; canopy.castShadow = true; g.add(canopy);
    for (const cx of [-3.3, 3.3]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.8, 8), textures.mats.darkSteel);
      col.position.set(cx, 1.9, 5.1); col.castShadow = true; g.add(col);
    }
    // Weathered fuel storage tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 4.2, 16).rotateZ(Math.PI / 2), textures.mats.darkSteel);
    tank.position.set(5.6, 1.4, 0.2); tank.castShadow = true; g.add(tank);
    // Clean 3D glass lantern bulb (no flat 2D circular billboard glow!)
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd482 })
    );
    bulb.position.set(0, 3.4, 3.4); g.add(bulb);
    scene.add(g);
    colliders.push({ x, z, radius: 3.9, type: 'outpost', bounce: 0.35 });
  }

  [0.07, 0.35, 0.65, 0.87].forEach((u, idx) => {
    const p = trackPos(u, 24 + (idx % 2) * 5);
    if (idx % 2 === 0) buildWaterTower(p.x, p.z);
    else buildGasOutpost(p.x, p.z, Math.atan2(p.tx, p.tz));
  });

  // Roadside Tire Barrier stacks + RDR2 weathered chevron warning signs on sharp curves!
  const chevC = document.createElement('canvas'); chevC.width = 128; chevC.height = 128;
  const cg = chevC.getContext('2d');
  cg.fillStyle = '#d99a1e'; cg.fillRect(0, 0, 128, 128);
  cg.strokeStyle = '#181410'; cg.lineWidth = 22;
  cg.beginPath(); cg.moveTo(32, 20); cg.lineTo(90, 64); cg.lineTo(32, 108); cg.stroke();
  const chevTex = new THREE.CanvasTexture(chevC); chevTex.colorSpace = THREE.SRGBColorSpace;
  const chevMat = new THREE.MeshStandardMaterial({ map: chevTex, roughness: 0.72, metalness: 0.25 });

  const tireStackGeo = new THREE.TorusGeometry(0.55, 0.20, 8, 16).rotateX(Math.PI / 2);
  for (let i = 0; i < 42; i++) {
    const u = i / 42;
    const f = trackFrame(u);
    if (Math.abs(f.curvature) < 0.24 || (u > RAMP_START - 0.03 && u < LAND_END + 0.03)) continue;
    const side = f.curvature > 0 ? -1 : 1; // outside of the curve!
    const p = trackPos(u, side * (TRACK_WIDTH * 0.55));
    const h = terrainHeight(p.x, p.z);
    if (h < WATER_Y + 0.1) continue;
    for (let s = 0; s < 3; s++) {
      const tm = new THREE.Mesh(tireStackGeo, textures.mats.tireRubber);
      tm.position.set(p.x, h + 0.20 + s * 0.36, p.z);
      tm.castShadow = true;
      scene.add(tm);
    }
    colliders.push({ x: p.x, z: p.z, radius: 1.0, type: 'tire', bounce: 0.65 });

    // Weathered warning chevron sign behind tire stack facing oncoming racers
    if (i % 2 === 0) {
      const sp = trackPos(u, side * (TRACK_WIDTH * 0.62));
      const sg = new THREE.Group();
      sg.position.set(sp.x, terrainHeight(sp.x, sp.z), sp.z);
      sg.rotation.y = Math.atan2(-f.tx, -f.tz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.14), textures.mats.weatheredWood);
      post.position.y = 1.4;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 0.08), chevMat);
      plate.position.set(0, 2.6, 0);
      sg.add(post, plate);
      scene.add(sg);
    }
  }

  // ---- 7. Subsurface Scattering Tattered Start/Finish Flags & Truss Gantry ----
  const flagUniforms = {
    uTime: timeUniform,
    uSun: { value: sunDir.clone().normalize() },
    uCamPos: { value: new THREE.Vector3() }
  };
  const flagMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: flagUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos, vWorldNorm;
      void main() {
        vec3 p = position;
        float pin = clamp(p.x / 6.8, 0.0, 1.0);
        float ph = p.x * 1.15 - uTime * 5.6 + p.y * 0.35;
        p.z += sin(ph) * 0.52 * pin + sin(ph * 2.2) * 0.16 * pin;
        float dzdx = cos(ph) * 0.56 * pin + sin(ph) * 0.08;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vWorldNorm = normalize(mat3(modelMatrix) * vec3(-dzdx, 0.0, 1.0));
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSun, uCamPos;
      varying vec2 vUv;
      varying vec3 vWorldPos, vWorldNorm;
      void main() {
        float tat = step(0.88, vUv.x) * step(0.40, fract(sin(floor(vUv.y * 14.0) * 19.3) * 437.5));
        if (tat > 0.5) discard;
        float sx = floor(vUv.x * 8.0), sy = floor(vUv.y * 4.0);
        vec3 base = mod(sx + sy, 2.0) < 1.0 ? vec3(0.74, 0.12, 0.04) : vec3(0.10, 0.08, 0.07);
        vec3 N = normalize(vWorldNorm);
        if (!gl_FrontFacing) N = -N;
        vec3 L = normalize(uSun);
        vec3 V = normalize(uCamPos - vWorldPos);
        // True back-lit subsurface scattering through thin woven banner cloth
        vec3 Hback = normalize(-L + N * 0.38);
        float sss = pow(clamp(dot(V, Hback), 0.0, 1.0), 1.8) * 3.8;
        float wrap = clamp((dot(N, L) + 0.45) / 1.45, 0.0, 1.0);
        vec3 col = base * (0.30 + 0.72 * wrap) + vec3(1.0, 0.62, 0.22) * sss * (base + vec3(0.32, 0.08, 0.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  {
    const f0 = trackFrame(0.0);
    const gantry = new THREE.Group();
    gantry.position.set(f0.x, 0.2, f0.z);
    gantry.rotation.y = Math.atan2(f0.tx, f0.tz);

    const spanW = TRACK_WIDTH + 3.8;
    for (const side of [-1, 1]) {
      const xOff = side * (spanW * 0.5);
      // Heavy lattice steel pylon tower
      for (const pz of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 14.5, 8), textures.mats.darkSteel);
        leg.position.set(xOff, 7.25, pz); leg.castShadow = true; gantry.add(leg);
      }
      for (let h = 1.5; h < 13.5; h += 2.2) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.3), textures.mats.darkSteel);
        cross.position.set(xOff, h, 0); cross.rotation.x = 0.75; gantry.add(cross);
      }
      const flagGeo = new THREE.PlaneGeometry(6.8, 3.2, 24, 10);
      flagGeo.translate(3.4, 0, 0);
      const flagMesh = new THREE.Mesh(flagGeo, flagMat);
      flagMesh.position.set(xOff, 12.6, 0);
      flagMesh.rotation.y = side > 0 ? -0.35 : Math.PI + 0.35;
      gantry.add(flagMesh);
    }

    // Overhead truss span + hanging sign banner
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.8, 0.42, 1.2), textures.mats.darkSteel);
    topBeam.position.set(0, 11.8, 0); topBeam.castShadow = true; gantry.add(topBeam);
    const botBeam = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.8, 0.42, 1.2), textures.mats.darkSteel);
    botBeam.position.set(0, 10.6, 0); botBeam.castShadow = true; gantry.add(botBeam);
    for (let x = -spanW * 0.46; x <= spanW * 0.46; x += 2.4) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), textures.mats.darkSteel);
      diag.position.set(x, 11.2, 0.45); diag.rotation.z = 0.55; gantry.add(diag);
      const diagB = diag.clone(); diagB.position.z = -0.45; diagB.rotation.z = -0.55; gantry.add(diagB);
    }

    // Overhead "WASTELAND RUN" metallic painted start sign
    const sC = document.createElement('canvas'); sC.width = 512; sC.height = 96;
    const sg = sC.getContext('2d');
    sg.fillStyle = '#1b120d'; sg.fillRect(0, 0, 512, 96);
    sg.strokeStyle = '#c97828'; sg.lineWidth = 6; sg.strokeRect(4, 4, 504, 88);
    sg.fillStyle = '#f2dec0'; sg.font = 'bold 46px Impact, sans-serif';
    sg.textAlign = 'center'; sg.textBaseline = 'middle';
    sg.fillText('WASTELAND RUN', 256, 50);
    const signTex = new THREE.CanvasTexture(sC); signTex.colorSpace = THREE.SRGBColorSpace;
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(12.5, 2.2),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.72, metalness: 0.35, side: THREE.DoubleSide })
    );
    signMesh.position.set(0, 11.2, 0.68); gantry.add(signMesh);
    const signBack = signMesh.clone(); signBack.position.z = -0.68; signBack.rotation.y = Math.PI; gantry.add(signBack);

    // Checkered starting grid strip
    const stripC = document.createElement('canvas'); stripC.width = 256; stripC.height = 32;
    const stg = stripC.getContext('2d');
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) {
      stg.fillStyle = (i + j) % 2 === 0 ? '#dfd2ba' : '#241a12';
      stg.fillRect(i * 16, j * 16, 16, 16);
    }
    const stripTex = new THREE.CanvasTexture(stripC); stripTex.colorSpace = THREE.SRGBColorSpace;
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(TRACK_WIDTH, 3.0).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: stripTex, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -3 })
    );
    strip.position.y = 0.24; gantry.add(strip);
    for (const side of [-1, 1]) {
      const xOff = side * (spanW * 0.5);
      colliders.push({ x: f0.x + f0.rx * xOff, z: f0.z + f0.rz * xOff, radius: 1.35, type: 'pole', bounce: 0.5 });
    }
    scene.add(gantry);
  }

  // ---- 8. Real 3D Soaring Canyon Hawks ----
  const birds = [];
  const hawkMat = new THREE.MeshStandardMaterial({ color: 0x221d18, roughness: 0.85 });
  const hBodyGeo = new THREE.ConeGeometry(0.18, 1.1, 7).rotateX(Math.PI / 2);
  const hTailGeo = new THREE.ConeGeometry(0.32, 0.45, 4);
  hTailGeo.scale(1.0, 1.0, 0.16); hTailGeo.rotateX(-Math.PI / 2); hTailGeo.translate(0, 0, -0.64);
  const hWingGeo = new THREE.BoxGeometry(1.22, 0.055, 0.34);
  hWingGeo.translate(0.61, 0, 0);
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Group();
    b.add(new THREE.Mesh(hBodyGeo, hawkMat), new THREE.Mesh(hTailGeo, hawkMat));
    const lw = new THREE.Mesh(hWingGeo, hawkMat);
    const rw = new THREE.Mesh(hWingGeo, hawkMat); rw.scale.x = -1;
    b.add(lw, rw);
    scene.add(b);
    birds.push({
      grp: b, lw, rw,
      ang: i * 0.45, rad: 82 + (i % 4) * 34,
      y: 58 + (i % 5) * 9, spd: 0.11 + (i % 3) * 0.03,
      phase: i * 1.4
    });
  }

  // Pure 3D drifting desert embers/dust geometry (lightweight InstancedMesh octahedrons — zero 2D sprites!)
  const moteCount = 160;
  const moteGeo = new THREE.OctahedronGeometry(0.14, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xe8d0a8,
    transparent: true,
    opacity: 0.32
  });
  const dustMotes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  for (let i = 0; i < moteCount; i++) {
    dummy.position.set((rng() - 0.5) * 420, 1.5 + rng() * 24, (rng() - 0.5) * 420);
    dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    const s = 0.6 + rng() * 1.1;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    dustMotes.setMatrixAt(i, dummy.matrix);
  }
  scene.add(dustMotes);

  function update(dt, timeSec, cars) {
    // Soaring hawks
    for (const b of birds) {
      b.ang += b.spd * dt;
      b.grp.position.set(
        Math.cos(b.ang) * b.rad,
        b.y + Math.sin(timeSec + b.phase) * 2.4,
        Math.sin(b.ang) * b.rad
      );
      b.grp.rotation.y = -b.ang;
      const flap = Math.sin(timeSec * 6.5 + b.phase) * 0.38;
      b.lw.rotation.z = flap;
      b.rw.rotation.z = -flap;
    }

    // Destructible fence posts physics when hit by cars
    for (const prop of destructibleProps) {
      if (!prop.broken) {
        for (const c of cars) {
          if (!c.alive || c.speed < 4) continue;
          const dx = c.x - prop.x;
          const dz = c.z - prop.z;
          if (dx * dx + dz * dz < 4.5) {
            prop.broken = true;
            prop.vx = c.vx * 0.85 + (Math.random() - 0.5) * 6;
            prop.vy = 6.5 + c.speed * 0.22;
            prop.vz = c.vz * 0.85 + (Math.random() - 0.5) * 6;
            prop.rx = (Math.random() - 0.5) * 10;
            prop.rz = (Math.random() - 0.5) * 10;
            break;
          }
        }
      } else if (prop.life > 0) {
        prop.life -= dt;
        prop.vy -= 26 * dt;
        prop.x += prop.vx * dt;
        prop.y += prop.vy * dt;
        prop.z += prop.vz * dt;
        prop.mesh.position.set(prop.x, prop.y, prop.z);
        prop.mesh.rotation.x += prop.rx * dt;
        prop.mesh.rotation.z += prop.rz * dt;
        const gY = terrainHeight(prop.x, prop.z);
        if (prop.y < gY) {
          prop.y = gY;
          prop.vy *= -0.35;
          prop.vx *= 0.65;
          prop.vz *= 0.65;
          prop.rx *= 0.6; prop.rz *= 0.6;
        }
      }
    }
  }

  return {
    rockFactory,
    dustMotes,
    colliders,
    vegHideList: [dustMotes, grassInst, sageInst, agaveInst],
    update,
    syncCamera(camPos) {
      flagUniforms.uCamPos.value.copy(camPos);
    },
    setVolumetrics(enabled) {
      dustMotes.visible = enabled;
    }
  };
}
