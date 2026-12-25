// =============================================================================
// WASTELAND RUN — High-Resolution Procedural PBR Material & Texture Library
// Generates true multi-channel Albedo, Sobel Normal, Roughness, Metalness & AO
// =============================================================================
import * as THREE from 'three';
import { clamp, lerp, smoothstep, tileableNoise, tileFbm, heightToNormalTexture } from '../core/noise.js';

function finalizeTexture(tex, isColor = false, repeatX = 1, repeatY = 1, maxAniso = 8) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createDesertSandTextures(maxAniso = 8, size = 512) {
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileFbm(u, v, 5, 4);
      const mid = tileFbm(u, v, 14, 3);
      const micro = tileFbm(u, v, 36, 3);
      const grain = tileableNoise(u, v, 128);
      // Wind-sculpted asymmetric sand ripples
      const warp = (macro - 0.5) * 2.6 + (mid - 0.5) * 0.6;
      const phase = (u * 12 + v * 3 + warp) * Math.PI * 2;
      const ripple = Math.pow(Math.sin(phase) * 0.5 + 0.5, 0.72);
      const h = clamp(macro * 0.36 + ripple * 0.30 + micro * 0.22 + grain * 0.12, 0, 1);
      heights[y * size + x] = h;

      // Subtle mineral flecks & scattered pebbles — natural muted RDR2 desert palette (no flat orange!)
      const pebble = grain > 0.87 ? 1.15 : (grain < 0.13 ? 0.72 : 1.0);
      const warmTint = smoothstep(0.35, 0.75, macro);
      const i = (y * size + x) * 4;
      col[i]     = clamp(lerp(168, 198, warmTint) * (0.82 + h * 0.26) * pebble, 0, 255);
      col[i + 1] = clamp(lerp(144, 168, warmTint) * (0.82 + h * 0.25) * pebble, 0, 255);
      col[i + 2] = clamp(lerp(112, 126, warmTint) * (0.80 + h * 0.24) * pebble, 0, 255);
      col[i + 3] = 255;

      // Sand grains catch tiny micro-glints while troughs stay rough & matte
      const rg = Math.round(clamp(0.84 + (1 - h) * 0.14 - (grain > 0.92 ? 0.22 : 0), 0.55, 0.98) * 255);
      rough[i] = rough[i + 1] = rough[i + 2] = rg;
      rough[i + 3] = 255;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 5.2, 1, 1);
  normalMap.anisotropy = maxAniso;
  return { map, normalMap, roughnessMap };
}

export function createScrubEarthTextures(maxAniso = 8, size = 512) {
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const patch = tileFbm(u, v, 5, 4);
      const mid = tileFbm(u, v, 16, 3);
      const grain = tileableNoise(u, v, 96);
      const dryCrack = smoothstep(0.0, 0.08, Math.abs(mid - 0.5));
      const h = clamp((patch * 0.45 + mid * 0.35 + grain * 0.20) * (0.72 + 0.28 * dryCrack), 0, 1);
      heights[y * size + x] = h;

      const dryMix = smoothstep(0.32, 0.72, patch);
      const i = (y * size + x) * 4;
      col[i]     = clamp(lerp(112, 152, dryMix) * (0.78 + 0.28 * dryCrack) + (grain - 0.5) * 18, 0, 255);
      col[i + 1] = clamp(lerp(106, 132, dryMix) * (0.78 + 0.28 * dryCrack) + (grain - 0.5) * 18, 0, 255);
      col[i + 2] = clamp(lerp(74,  92,  dryMix) * (0.76 + 0.26 * dryCrack) + (grain - 0.5) * 12, 0, 255);
      col[i + 3] = 255;
    }
  }
  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 4.4, 1, 1);
  normalMap.anisotropy = maxAniso;
  return { map, normalMap };
}

export function createCanyonRockTextures(maxAniso = 8, size = 512) {
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileFbm(u, v, 4, 4);
      const mid = tileFbm(u, v, 12, 4);
      const grain = tileableNoise(u, v, 96);

      // Horizontal sedimentary sandstone bedding planes warped by tectonics
      const warp = (macro - 0.5) * 0.14;
      const sA = Math.sin((v + warp) * Math.PI * 6) * 0.5 + 0.5;
      const sB = Math.sin((v + warp * 0.5) * Math.PI * 18) * 0.5 + 0.5;
      const sC = Math.sin((v + warp * 0.25) * Math.PI * 42) * 0.5 + 0.5;

      // Vertical weathering fractures & ambient occlusion crevices
      const f1 = Math.abs(tileFbm(u * 1.6, v * 0.7, 6, 3) - 0.5);
      const f2 = Math.abs(tileFbm(u * 0.9, v * 1.5, 10, 3) - 0.5);
      const crevice = smoothstep(0.0, 0.09, Math.min(f1, f2 * 1.25));

      const h = clamp((sA * 0.32 + sB * 0.22 + mid * 0.28 + grain * 0.18) * (0.52 + 0.48 * crevice), 0, 1);
      heights[y * size + x] = h;

      // Authentic Grand Senora / Sedona weathered sandstone layers (ochre, dusty taupe, muted terracotta, pale limestone bands)
      const band = Math.sin((v + warp) * Math.PI * 3.0) * 0.5 + 0.5;
      const r = lerp(lerp(132, 168, band), 192, sA * 0.55) * lerp(0.84, 1.06, sB) * lerp(0.93, 1.05, sC);
      const g = lerp(lerp(106, 132, band), 156, sA * 0.55) * lerp(0.84, 1.06, sB) * lerp(0.93, 1.05, sC);
      const b = lerp(lerp(86,  104, band), 124, sA * 0.55) * lerp(0.84, 1.06, sB) * lerp(0.93, 1.05, sC);

      const ao = 0.52 + 0.48 * crevice;
      const speck = 0.90 + grain * 0.20;

      const i = (y * size + x) * 4;
      col[i]     = clamp(r * ao * speck, 0, 255);
      col[i + 1] = clamp(g * ao * speck, 0, 255);
      col[i + 2] = clamp(b * ao * speck, 0, 255);
      col[i + 3] = 255;

      const rg = Math.round(clamp(0.80 + (1 - h) * 0.18, 0.65, 0.98) * 255);
      rough[i] = rough[i + 1] = rough[i + 2] = rg;
      rough[i + 3] = 255;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 6.8, 1, 1);
  normalMap.anisotropy = maxAniso;
  return { map, normalMap, roughnessMap };
}

export function createRoadTextures(maxAniso = 8) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Soft shoulder fade into surrounding terrain
  const baseGrad = ctx.createLinearGradient(0, 0, size, 0);
  baseGrad.addColorStop(0.00, 'rgba(128,104,76,0.0)');
  baseGrad.addColorStop(0.10, 'rgba(120,94,66,0.42)');
  baseGrad.addColorStop(0.28, 'rgba(116,90,62,0.58)');
  baseGrad.addColorStop(0.50, 'rgba(132,106,78,0.52)');
  baseGrad.addColorStop(0.72, 'rgba(116,90,62,0.58)');
  baseGrad.addColorStop(0.90, 'rgba(120,94,66,0.42)');
  baseGrad.addColorStop(1.00, 'rgba(128,104,76,0.0)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Packed dark wheel ruts (two racing lanes)
  for (const rx of [126, 206, 306, 386]) {
    const g = ctx.createLinearGradient(rx - 28, 0, rx + 28, 0);
    g.addColorStop(0, 'rgba(52,38,24,0)');
    g.addColorStop(0.5, 'rgba(52,38,24,0.56)');
    g.addColorStop(1, 'rgba(52,38,24,0)');
    ctx.fillStyle = g;
    ctx.fillRect(rx - 28, 0, 56, size);
  }

  // Scattered gravel speckles & longitudinal drag marks
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const edgeFade = Math.sin((x / size) * Math.PI);
    if (Math.random() > edgeFade) continue;
    const s = 1 + Math.random() * 2.2;
    const dark = Math.random() > 0.45;
    ctx.fillStyle = dark ? `rgba(58,44,30,${0.12 + Math.random() * 0.25})` : `rgba(210,188,154,${0.12 + Math.random() * 0.2})`;
    ctx.fillRect(x, y, s, s);
  }

  const map = finalizeTexture(new THREE.CanvasTexture(c), true, 1, 1, maxAniso);

  // Normal map for road ruts & pebbles
  const heights = new Float32Array(256 * 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = x / 256, v = y / 256;
      const rut =
        Math.exp(-Math.pow((u - 0.246) / 0.045, 2)) +
        Math.exp(-Math.pow((u - 0.402) / 0.045, 2)) +
        Math.exp(-Math.pow((u - 0.598) / 0.045, 2)) +
        Math.exp(-Math.pow((u - 0.754) / 0.045, 2));
      const grit = tileFbm(u, v, 24, 3);
      heights[y * 256 + x] = clamp(0.65 - rut * 0.34 + grit * 0.22, 0, 1);
    }
  }
  const normalMap = heightToNormalTexture(heights, 256, 3.8, 1, 1);
  normalMap.anisotropy = maxAniso;
  return { map, normalMap };
}

export function createMetalPaintTextures(maxAniso = 8, size = 512) {
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const metal = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = tileFbm(u, v, 6, 4);
      const streak = tileFbm(u * 3.0, v * 0.65, 10, 3);
      const scratch = tileableNoise(u * 4.0, v, 64);
      const rustMask = smoothstep(0.68, 0.88, n * 0.72 + streak * 0.34);
      const dustMask = smoothstep(0.55, 0.94, v) * 0.22; // subtle desert road dust on lower panels
      heights[y * size + x] = rustMask * 0.52 + scratch * 0.16 + dustMask * 0.12;

      // Clean satin metallic car paint with subtle weathered scratches & light edge patina
      const baseLum = 236 * (0.94 + scratch * 0.06);
      let r = lerp(baseLum, 124, rustMask * 0.65);
      let g = lerp(baseLum, 86, rustMask * 0.65);
      let b = lerp(baseLum, 62, rustMask * 0.65);
      r = lerp(r, 178, dustMask);
      g = lerp(g, 158, dustMask);
      b = lerp(b, 132, dustMask);

      const i = (y * size + x) * 4;
      col[i] = clamp(r, 0, 255);
      col[i + 1] = clamp(g, 0, 255);
      col[i + 2] = clamp(b, 0, 255);
      col[i + 3] = 255;

      const rg = Math.round(clamp(lerp(0.20, 0.82, rustMask) + dustMask * 0.35, 0.18, 0.92) * 255);
      const mt = Math.round(clamp(lerp(0.88, 0.22, rustMask) * (1 - dustMask * 0.65), 0.14, 0.94) * 255);
      rough[i] = rough[i + 1] = rough[i + 2] = rg; rough[i + 3] = 255;
      metal[i] = metal[i + 1] = metal[i + 2] = mt; metal[i + 3] = 255;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const metalnessMap = finalizeTexture(new THREE.DataTexture(metal, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 3.0, 1, 1);
  normalMap.anisotropy = maxAniso;
  return { map, normalMap, roughnessMap, metalnessMap };
}

export function createBrushedSteelTextures(maxAniso = 8, size = 256) {
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const brush = tileableNoise(u * 0.6, v * 14, 16);
      const grime = tileFbm(u, v, 5, 3);
      const h = clamp(brush * 0.62 + grime * 0.38, 0, 1);
      heights[y * size + x] = h;
      const base = lerp(128, 224, h) * lerp(1.0, 0.72, smoothstep(0.55, 0.82, grime));
      const i = (y * size + x) * 4;
      col[i] = clamp(base * 0.99, 0, 255);
      col[i + 1] = clamp(base, 0, 255);
      col[i + 2] = clamp(base * 1.03, 0, 255);
      col[i + 3] = 255;
      const rg = Math.round(clamp(lerp(0.18, 0.62, 1 - brush * 0.65) + grime * 0.16, 0.14, 0.82) * 255);
      rough[i] = rough[i + 1] = rough[i + 2] = rg; rough[i + 3] = 255;
    }
  }
  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 2, 2, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false, 2, 2, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 2.2, 2, 2);
  return { map, normalMap, roughnessMap };
}

export function createBarkTextures(maxAniso = 8) {
  const size = 256;
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const ridge = Math.sin(u * Math.PI * 18 + tileFbm(u, v, 4, 3) * 4.0) * 0.5 + 0.5;
      const grain = tileFbm(u * 2, v, 10, 3);
      const h = ridge * 0.65 + grain * 0.35;
      heights[y * size + x] = h;
      const i = (y * size + x) * 4;
      col[i] = clamp(68 + h * 58, 0, 255);
      col[i + 1] = clamp(54 + h * 46, 0, 255);
      col[i + 2] = clamp(38 + h * 32, 0, 255);
      col[i + 3] = 255;
    }
  }
  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 2, 2, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 5.2, 2, 2);
  return { map, normalMap };
}

export function createCorrugatedRustTextures(maxAniso = 8) {
  const size = 256;
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const rib = Math.sin(u * Math.PI * 24) * 0.5 + 0.5;
      const rust = tileFbm(u, v, 6, 4);
      const h = rib * 0.72 + rust * 0.28;
      heights[y * size + x] = h;
      const m = smoothstep(0.35, 0.72, rust);
      const i = (y * size + x) * 4;
      col[i] = clamp(lerp(96, 152, m) * (0.78 + rib * 0.30), 0, 255);
      col[i + 1] = clamp(lerp(90, 82, m) * (0.78 + rib * 0.30), 0, 255);
      col[i + 2] = clamp(lerp(86, 52, m) * (0.78 + rib * 0.30), 0, 255);
      col[i + 3] = 255;
      const rg = Math.round(lerp(0.54, 0.94, m) * 255);
      rough[i] = rough[i + 1] = rough[i + 2] = rg; rough[i + 3] = 255;
    }
  }
  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 2, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false, 2, 1, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 6.2, 2, 1);
  return { map, normalMap, roughnessMap };
}

export function createTireTreadTextures(maxAniso = 8) {
  const size = 256;
  const heights = new Float32Array(size * size);
  const col = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Chevron off-road tread blocks
      const chev = Math.sin((v * 14 + Math.abs(u - 0.5) * 4.5) * Math.PI * 2);
      const groove = (Math.abs(u - 0.5) < 0.05 || Math.abs(u - 0.25) < 0.03 || Math.abs(u - 0.75) < 0.03) ? 0 : 1;
      const lug = (chev > -0.15 ? 1 : 0.15) * groove;
      const dust = tileFbm(u, v, 8, 3);
      heights[y * size + x] = clamp(lug * 0.8 + dust * 0.2, 0, 1);
      const i = (y * size + x) * 4;
      const dustTint = (1 - lug) * dust * 0.65;
      col[i] = clamp(lerp(24, 128, dustTint), 0, 255);
      col[i + 1] = clamp(lerp(23, 108, dustTint), 0, 255);
      col[i + 2] = clamp(lerp(22, 86, dustTint), 0, 255);
      col[i + 3] = 255;
    }
  }
  const map = finalizeTexture(new THREE.DataTexture(col, size, size, THREE.RGBAFormat), true, 1, 2, maxAniso);
  const normalMap = heightToNormalTexture(heights, size, 6.5, 1, 2);
  return { map, normalMap };
}

export function createGrilleTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#090a0c';
  g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#9aa4ad';
  g.lineWidth = 2.4;
  for (let x = -64; x < 192; x += 10) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, 64); g.stroke();
    g.beginPath(); g.moveTo(x + 64, 0); g.lineTo(x, 64); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftRadialTex(innerColor, midColor, outerColor, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, size * 0.03, size / 2, size / 2, size * 0.49);
  gr.addColorStop(0, innerColor);
  gr.addColorStop(0.45, midColor);
  gr.addColorStop(1, outerColor);
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Reusable Fresnel rim highlight injection for PBR materials
export function applyFresnelRim(mat, rimColorHex = 0xffd2a0, strength = 0.28, power = 3.6) {
  mat.onBeforeCompile = shader => {
    shader.uniforms.uRimColor = { value: new THREE.Color(rimColorHex) };
    shader.uniforms.uRimStrength = { value: strength };
    shader.uniforms.uRimPower = { value: power };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRimColor;\nuniform float uRimStrength;\nuniform float uRimPower;')
      .replace('#include <dithering_fragment>', `
        vec3 vDirRim = normalize(vViewPosition);
        float fresRim = pow(1.0 - clamp(abs(dot(normalize(normal), vDirRim)), 0.0, 1.0), uRimPower);
        gl_FragColor.rgb += uRimColor * fresRim * uRimStrength;
        #include <dithering_fragment>
      `);
  };
  return mat;
}

export function buildTextureLibrary(maxAniso = 8) {
  const texScale = maxAniso >= 8 ? 512 : 256;
  const sand = createDesertSandTextures(maxAniso, texScale);
  const scrub = createScrubEarthTextures(maxAniso, texScale);
  const rock = createCanyonRockTextures(maxAniso, texScale);
  const road = createRoadTextures(maxAniso);
  const carPaint = createMetalPaintTextures(maxAniso, texScale);
  const brushedSteel = createBrushedSteelTextures(maxAniso);
  const bark = createBarkTextures(maxAniso);
  const corrugated = createCorrugatedRustTextures(maxAniso);
  const tireTread = createTireTreadTextures(maxAniso);
  const grille = createGrilleTexture();

  const fxDust = createSoftRadialTex('rgba(222,196,158,0.55)', 'rgba(196,170,130,0.20)', 'rgba(170,144,108,0)');
  const fxSmoke = createSoftRadialTex('rgba(42,38,34,0.68)', 'rgba(32,28,26,0.30)', 'rgba(20,18,16,0)');
  const fxSpray = createSoftRadialTex('rgba(240,248,252,0.86)', 'rgba(198,216,226,0.36)', 'rgba(175,196,210,0)');
  const fxNitro = createSoftRadialTex('rgba(235,252,255,1.0)', 'rgba(60,192,255,0.68)', 'rgba(0,95,255,0)');
  const fxBloom = createSoftRadialTex('rgba(255,246,208,1.0)', 'rgba(255,138,32,0.58)', 'rgba(255,52,0,0)');
  const fxContactAO = createSoftRadialTex('rgba(8,6,4,0.86)', 'rgba(10,8,6,0.42)', 'rgba(10,8,6,0)');

  // Shared calibrated PBR materials
  const mats = {
    brushedSteel: applyFresnelRim(new THREE.MeshPhysicalMaterial({
      color: 0xd0d4d8,
      map: brushedSteel.map,
      normalMap: brushedSteel.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: brushedSteel.roughnessMap,
      roughness: 0.36,
      metalness: 0.90,
      clearcoat: 0.15,
      clearcoatRoughness: 0.35,
      envMapIntensity: 0.85
    }), 0xffe4c2, 0.24, 3.6),

    chrome: applyFresnelRim(new THREE.MeshStandardMaterial({
      color: 0xe6eaee,
      roughnessMap: brushedSteel.roughnessMap,
      roughness: 0.14,
      metalness: 0.98,
      envMapIntensity: 1.05
    }), 0xfff0dc, 0.30, 3.2),

    spikeSteel: applyFresnelRim(new THREE.MeshStandardMaterial({
      color: 0xdce2e8,
      roughness: 0.22,
      metalness: 0.96,
      envMapIntensity: 0.98
    }), 0xffc878, 0.62, 2.6),

    matteBlack: new THREE.MeshStandardMaterial({
      color: 0x1a1d20,
      roughness: 0.76,
      metalness: 0.58,
      envMapIntensity: 0.42
    }),

    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      map: carPaint.map,
      normalMap: carPaint.normalMap,
      roughnessMap: carPaint.roughnessMap,
      metalnessMap: carPaint.metalnessMap,
      roughness: 0.80,
      metalness: 0.64,
      envMapIntensity: 0.46
    }),

    corrugatedRust: new THREE.MeshStandardMaterial({
      color: 0x9c6240,
      map: corrugated.map,
      normalMap: corrugated.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: corrugated.roughnessMap,
      roughness: 0.86,
      metalness: 0.38,
      envMapIntensity: 0.38
    }),

    woodBark: new THREE.MeshStandardMaterial({
      color: 0x765c44,
      map: bark.map,
      normalMap: bark.normalMap,
      normalScale: new THREE.Vector2(1.6, 1.6),
      roughness: 0.95,
      metalness: 0.02
    }),

    weatheredWood: new THREE.MeshStandardMaterial({
      color: 0x847058,
      map: bark.map,
      normalMap: bark.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 0.94,
      metalness: 0.01
    }),

    tireRubber: new THREE.MeshStandardMaterial({
      color: 0x242220,
      map: tireTread.map,
      normalMap: tireTread.normalMap,
      normalScale: new THREE.Vector2(1.8, 1.8),
      roughness: 0.92,
      metalness: 0.04,
      envMapIntensity: 0.24
    }),

    windshieldGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0c141c,
      roughness: 0.08,
      metalness: 0.85,
      transparent: true,
      opacity: 0.56,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.15
    }),

    grille: new THREE.MeshStandardMaterial({
      map: grille,
      roughness: 0.45,
      metalness: 0.80,
      envMapIntensity: 0.6
    }),

    headlight: new THREE.MeshStandardMaterial({
      color: 0xfff5d4,
      emissive: 0xffd584,
      emissiveIntensity: 3.2,
      roughness: 0.18
    }),

    taillight: new THREE.MeshStandardMaterial({
      color: 0xff2808,
      emissive: 0xff1e00,
      emissiveIntensity: 2.6,
      roughness: 0.22
    }),

    brakeDisc: new THREE.MeshStandardMaterial({
      color: 0x7c8288,
      roughness: 0.34,
      metalness: 0.92
    }),

    caliperRed: new THREE.MeshStandardMaterial({
      color: 0xb81e14,
      roughness: 0.36,
      metalness: 0.50
    }),

    coilSpring: new THREE.MeshStandardMaterial({
      color: 0xd94c18,
      roughness: 0.38,
      metalness: 0.62
    }),

    leatherSeat: new THREE.MeshStandardMaterial({
      color: 0x2a1f18,
      roughness: 0.88,
      metalness: 0.04
    }),

    boneSkull: new THREE.MeshStandardMaterial({
      color: 0xd8ccb4,
      roughness: 0.78,
      metalness: 0.03
    }),

    copperPipe: new THREE.MeshStandardMaterial({
      color: 0x9c6438,
      roughness: 0.32,
      metalness: 0.88
    })
  };

  function makeCarPaint(hex, rustFactor = 0.4) {
    return applyFresnelRim(new THREE.MeshPhysicalMaterial({
      color: hex,
      map: carPaint.map,
      normalMap: carPaint.normalMap,
      normalScale: new THREE.Vector2(0.45 + rustFactor * 0.65, 0.45 + rustFactor * 0.65),
      roughnessMap: carPaint.roughnessMap,
      metalnessMap: carPaint.metalnessMap,
      roughness: clamp(0.28 + rustFactor * 0.48, 0.24, 0.86),
      metalness: clamp(0.76 - rustFactor * 0.28, 0.35, 0.86),
      clearcoat: clamp(0.85 - rustFactor * 0.72, 0.12, 0.90),
      clearcoatRoughness: clamp(0.16 + rustFactor * 0.38, 0.14, 0.60),
      envMapIntensity: 0.72
    }), 0xffd2a0, 0.22, 3.6);
  }

  return {
    sand, scrub, rock, road, carPaint, brushedSteel, bark, corrugated, tireTread, grille,
    fxDust, fxSmoke, fxSpray, fxNitro, fxBloom, fxContactAO,
    mats, makeCarPaint
  };
}
