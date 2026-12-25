// =============================================================================
// WASTELAND RUN — High-Resolution Canyon Terrain, Road Ribbon, Chasm Bridge
// & Distant Mountain Silhouette Rim
// =============================================================================
import * as THREE from 'three';
import { clamp, smoothstep, fbm, ridgedFbm } from '../core/noise.js';
import {
  TRACK_WIDTH, WATER_Y, RAMP_START, RAMP_PEAK, GAP_END, LAND_END,
  N_SAMPLES, trackFrame, nearestTrackInfo, terrainHeight, roadElevation
} from './track.js';

const CAUSTIC_GLSL = `
  float causticPattern(vec2 p, float t) {
    vec2 a = p * 1.15 + vec2(t * 0.45, -t * 0.30);
    vec2 b = p * 1.45 - vec2(t * 0.38, t * 0.42);
    float w1 = sin(a.x + cos(a.y * 1.3 + t)) * cos(a.y + sin(a.x * 1.1 - t));
    float w2 = sin(b.x * 1.2 - cos(b.y + t * 0.7)) * cos(b.y * 1.1 + sin(b.x - t));
    return pow(clamp(1.0 - abs(w1 + w2) * 0.7, 0.0, 1.0), 4.0);
  }
`;

export function createTerrainSystem(scene, textures, timeUniform, camera, sunDir) {
  const SEG = 108;
  const SIZE = 1920;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const count = pos.count;
  const ROW = SEG + 1;
  const hGrid = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const h = terrainHeight(pos.getX(i), pos.getZ(i));
    hGrid[i] = h;
    pos.setY(i, h);
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  // Vertex attributes: r = sand/road mask, g = cliff rock mask, b = crevice AO
  const vCol = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = hGrid[i];
    const z = pos.getZ(i);
    const ny = norm.getY(i);

    // 8-neighbor concavity ambient occlusion (darkens canyon gullies & rock bases)
    const c = i % ROW;
    const r = (i / ROW) | 0;
    let avg = 0;
    let cnt = 0;
    for (let dr = -1; dr <= 1; dr++) {
      const rr = r + dr;
      if (rr < 0 || rr >= ROW) continue;
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const cc = c + dc;
        if (cc < 0 || cc >= ROW) continue;
        avg += hGrid[rr * ROW + cc];
        cnt++;
      }
    }
    const concavity = Math.max(0, (avg / cnt) - y);
    const ao = 1.0 - clamp(concavity * 0.28, 0, 0.65);

    const info = nearestTrackInfo(x, z, -1);
    const n = fbm(x * 0.024, z * 0.024, 3);
    const roadMask = 1.0 - smoothstep(8.2, 16.5, Math.abs(info.lat));
    const shoreMask = 1.0 - smoothstep(WATER_Y - 0.3, WATER_Y + 2.8, y);
    const sandMask = clamp(Math.max(roadMask, shoreMask + (n - 0.5) * 0.22), 0, 1);
    const cliffMask = clamp(smoothstep(0.86, 0.50, ny) * smoothstep(3.5, 13.0, y), 0, 1);

    vCol[i * 3] = sandMask;
    vCol[i * 3 + 1] = cliffMask;
    vCol[i * 3 + 2] = ao;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(vCol, 3));

  textures.sand.normalMap.repeat.set(42, 42);
  textures.sand.roughnessMap.repeat.set(42, 42);

  const terrainUniforms = {
    uTime: timeUniform,
    uWaterY: { value: WATER_Y },
    uCamPos: { value: camera.position },
    uSun: { value: sunDir.clone().normalize() },
    uSandTex: { value: textures.sand.map },
    uScrubTex: { value: textures.scrub.map },
    uCliffTex: { value: textures.rock.map },
    uVolumetrics: { value: 1.0 }
  };

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: textures.sand.normalMap,
    normalScale: new THREE.Vector2(2.15, 2.15),
    roughnessMap: textures.sand.roughnessMap,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.44
  });

  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, terrainUniforms);

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTerrWorld;\nvarying vec3 vTerrNorm;\nvarying vec3 vBiome;')
      .replace('#include <color_vertex>', 'vBiome = color;')
      .replace('#include <worldpos_vertex>', `
        #include <worldpos_vertex>
        vTerrWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrNorm = normalize(mat3(modelMatrix) * objectNormal);
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        uniform float uTime;
        uniform float uWaterY;
        uniform vec3 uCamPos;
        uniform vec3 uSun;
        uniform float uVolumetrics;
        uniform sampler2D uSandTex;
        uniform sampler2D uScrubTex;
        uniform sampler2D uCliffTex;
        varying vec3 vTerrWorld;
        varying vec3 vTerrNorm;
        varying vec3 vBiome;
        ${CAUSTIC_GLSL}
      `)
      .replace('#include <color_fragment>', `
        // Dual-scale seamless desert ground sampling (zero stretch, zero missing textures!)
        mat2 rot37 = mat2(0.798, 0.602, -0.602, 0.798);
        vec2 uvMicro = vTerrWorld.xz * 0.068;
        vec2 uvMacro = (rot37 * vTerrWorld.xz) * 0.011;

        vec3 sandCol = mix(texture2D(uSandTex, uvMicro).rgb, texture2D(uSandTex, uvMacro).rgb, 0.44);
        vec3 scrubCol = mix(texture2D(uScrubTex, uvMicro * 1.15).rgb, texture2D(uScrubTex, uvMacro * 1.3).rgb, 0.46);

        float macroDrift = 0.88 + 0.22 * sin(vTerrWorld.x * 0.012 + vTerrWorld.z * 0.010) * cos(vTerrWorld.z * 0.014);
        scrubCol *= macroDrift;

        vec3 blendW = pow(abs(vTerrNorm), vec3(4.0));
        blendW /= max(blendW.x + blendW.y + blendW.z, 0.001);
        vec3 cX = texture2D(uCliffTex, vTerrWorld.zy * vec2(0.018, 0.032)).rgb;
        vec3 cZ = texture2D(uCliffTex, vTerrWorld.xy * vec2(0.018, 0.032)).rgb;
        vec3 cY = texture2D(uCliffTex, vTerrWorld.xz * 0.024).rgb;
        vec3 cliffCol = cX * blendW.x + cY * blendW.y + cZ * blendW.z;

        float strata = 0.88 + 0.14 * sin(vTerrWorld.y * 0.36 + sin(vTerrWorld.x * 0.022) * 1.4);
        cliffCol *= strata;

        float sandM = vBiome.r;
        float cliffM = clamp(max(vBiome.g, smoothstep(0.80, 0.45, vTerrNorm.y) * smoothstep(2.0, 9.0, vTerrWorld.y)), 0.0, 1.0);
        float aoVal = vBiome.b;

        vec3 surf = mix(scrubCol, sandCol, sandM);
        surf = mix(surf, cliffCol, cliffM);

        // Smooth wet riverbed shoreline darkening seamlessly meeting water surface
        float wetBand = 1.0 - smoothstep(uWaterY - 0.15, uWaterY + 1.05, vTerrWorld.y);
        surf *= mix(1.0, 0.42, wetBand);

        diffuseColor.rgb = surf * aoVal;
      `)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        float wetSpec = 1.0 - smoothstep(uWaterY - 0.1, uWaterY + 0.55, vTerrWorld.y);
        roughnessFactor = mix(roughnessFactor, 0.22, wetSpec);
      `)
      .replace('#include <dithering_fragment>', `
        // Animated water caustics dancing vividly on submerged riverbeds
        if (vTerrWorld.y < uWaterY + 0.08) {
          float depth = uWaterY - vTerrWorld.y;
          float shallowMask = smoothstep(-0.04, 0.16, depth) * (1.0 - smoothstep(2.6, 5.5, depth));
          float caus = causticPattern(vTerrWorld.xz * 0.45, uTime * 1.25);
          gl_FragColor.rgb += vec3(1.0, 0.88, 0.56) * caus * shallowMask * 0.96;
        }
        // Height-based volumetric desert dust fog burying distant canyon cliffs in sunlit haze
        if (uVolumetrics > 0.5) {
          float camDist = length(uCamPos - vTerrWorld);
          float hFog = exp(-max(0.0, vTerrWorld.y - 2.0) * 0.022);
          float dFog = 1.0 - exp(-pow(camDist * 0.00118, 1.72));
          float sunScat = pow(max(dot(normalize(vTerrWorld - uCamPos), normalize(uSun)), 0.0), 4.0);
          vec3 dustCol = mix(vec3(0.74, 0.65, 0.52), vec3(0.98, 0.82, 0.58), sunScat * 0.60);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, dustCol, clamp(dFog * (0.42 + 0.52 * hFog), 0.0, 0.64));
        }
        #include <dithering_fragment>
      `);
  };

  const terrainMesh = new THREE.Mesh(geo, mat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Subtle hardpack dirt track ribbon with pebbles & twin wheel ruts
  const roadMesh = buildTrackRibbon(scene, textures);

  // Structural steel canyon chasm jump ramp & landing deck with trusses
  buildJumpBridgeStructures(scene, textures);

  // 360° distant mountain silhouette ring so the world feels massive & continuous
  buildDistantMountains(scene, textures, sunDir);

  return {
    terrainMesh,
    roadMesh,
    setVolumetrics(enabled) {
      terrainUniforms.uVolumetrics.value = enabled ? 1.0 : 0.0;
    }
  };
}

function buildTrackRibbon(scene, textures) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const halfW = TRACK_WIDTH * 0.56;
  let vBase = 0;

  for (let i = 0; i <= N_SAMPLES; i++) {
    const u = (i % N_SAMPLES) / N_SAMPLES;
    const f = trackFrame(u);
    const elev = roadElevation(u);
    if (elev === null) {
      vBase = pos.length / 3;
      continue;
    }
    const yL = elev + 0.055;
    pos.push(f.x - f.rx * halfW, yL, f.z - f.rz * halfW);
    pos.push(f.x + f.rx * halfW, yL, f.z + f.rz * halfW);
    uvs.push(0, i * 0.30, 1, i * 0.30);
    const curr = pos.length / 3;
    if (curr - vBase >= 4) {
      const a = curr - 4, b = curr - 3, c = curr - 2, d = curr - 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: textures.road.map,
    normalMap: textures.road.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    transparent: true,
    roughness: 0.94,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function buildJumpBridgeStructures(scene, textures) {
  const buildDeck = (u0, u1, isTakeoff) => {
    const steps = 18;
    const halfW = TRACK_WIDTH * 0.52;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= steps; i++) {
      const u = u0 + (u1 - u0) * (i / steps);
      const f = trackFrame(u);
      const y = roadElevation(u) || 0.32;
      pos.push(f.x - f.rx * halfW, y + 0.06, f.z - f.rz * halfW);
      pos.push(f.x + f.rx * halfW, y + 0.06, f.z + f.rz * halfW);
      uvs.push(0, i * 0.45, 1, i * 0.45);
      if (i > 0) {
        const a = (i - 1) * 2, b = a + 1, c = i * 2, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const deck = new THREE.Mesh(geo, textures.mats.darkSteel);
    deck.castShadow = deck.receiveShadow = true;
    scene.add(deck);

    // Side structural I-beam guardrails, caution stripes & heavy steel support piers
    const warnMat = new THREE.MeshStandardMaterial({
      color: 0xe8a428,
      emissive: 0x5c3400,
      emissiveIntensity: 0.35,
      roughness: 0.55,
      metalness: 0.45
    });

    for (let i = 0; i <= steps; i += 3) {
      const u = u0 + (u1 - u0) * (i / steps);
      const f = trackFrame(u);
      const y = roadElevation(u) || 0.32;
      for (const side of [-1, 1]) {
        const sx = f.x + f.rx * side * (halfW - 0.5);
        const sz = f.z + f.rz * side * (halfW - 0.5);
        // Vertical steel pier into canyon floor
        if (y > 1.8) {
          const pierH = y + 24;
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, pierH, 0.95), textures.mats.darkSteel);
          pier.position.set(sx, y - pierH * 0.5, sz);
          pier.castShadow = true;
          scene.add(pier);
        }
        // Low side bumper rail
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 2.2), i >= steps - 3 && isTakeoff ? warnMat : textures.mats.corrugatedRust);
        rail.position.set(sx, y + 0.42, sz);
        rail.rotation.y = Math.atan2(f.tx, f.tz);
        rail.castShadow = true;
        scene.add(rail);
      }
    }

    // Broken concrete/steel lip overhang at chasm edge with amber strobe beacons
    const lipU = isTakeoff ? u1 : u0;
    const fEnd = trackFrame(lipU);
    const yEnd = roadElevation(lipU) || 5.5;
    const cross = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 1.2, 0.85, 1.35), textures.mats.darkSteel);
    cross.position.set(fEnd.x, yEnd - 0.35, fEnd.z);
    cross.rotation.y = Math.atan2(fEnd.tx, fEnd.tz);
    cross.castShadow = true;
    scene.add(cross);

    for (const side of [-1, 1]) {
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 8),
        new THREE.MeshBasicMaterial({ color: isTakeoff ? 0xff9d2e : 0x38d2ff })
      );
      beacon.position.set(
        fEnd.x + fEnd.rx * side * (halfW + 0.2),
        yEnd + 1.85,
        fEnd.z + fEnd.rz * side * (halfW + 0.2)
      );
      scene.add(beacon);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.9, 8), textures.mats.darkSteel);
      post.position.set(beacon.position.x, yEnd + 0.9, beacon.position.z);
      scene.add(post);
    }
  };

  buildDeck(RAMP_START, RAMP_PEAK, true);
  buildDeck(GAP_END, LAND_END, false);
}

function buildDistantMountains(scene, textures, sunDir) {
  const segR = 88;
  const innerR = 940;
  const outerR = 1780;
  const pos = [];
  const uvs = [];
  const idx = [];

  for (let i = 0; i <= segR; i++) {
    const ang = (i / segR) * Math.PI * 2;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const rNoise = ridgedFbm(cos * 2.8 + 4.1, sin * 2.8 + 1.7, 4);
    const fNoise = fbm(cos * 5.2, sin * 5.2, 3);
    const peakH = 58 + rNoise * 135 + fNoise * 38;
    // Slight plateau mesa cutoffs
    const mesaH = Math.min(peakH, 138 + fNoise * 36);

    pos.push(cos * innerR, -12, sin * innerR);
    pos.push(cos * ((innerR + outerR) * 0.45), mesaH, sin * ((innerR + outerR) * 0.45));
    pos.push(cos * outerR, mesaH * 0.65 - 10, sin * outerR);

    uvs.push(i * 0.12, 0, i * 0.12, 1, i * 0.12, 2);
    if (i > 0) {
      const b0 = (i - 1) * 3;
      const b1 = i * 3;
      idx.push(b0, b1, b0 + 1, b0 + 1, b1, b1 + 1);
      idx.push(b0 + 1, b1 + 1, b0 + 2, b0 + 2, b1 + 1, b1 + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xa0876c,
    map: textures.rock.map,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.25
  });
  void sunDir;
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);
}
