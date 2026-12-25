// =============================================================================
// WASTELAND RUN — Expanded 3.2km Grand Senora Canyon Circuit (100% Dry Road!)
// =============================================================================
import * as THREE from 'three';
import { TRACK_CONFIG } from '../config.js';
import { clamp, lerp, smoothstep, fbm, ridgedFbm, wrapAngle } from '../core/noise.js';

export const TRACK_WIDTH = TRACK_CONFIG.width;
export const WATER_Y = TRACK_CONFIG.waterY;
export const RAMP_START = TRACK_CONFIG.rampStart;
export const RAMP_PEAK = TRACK_CONFIG.rampPeak;
export const GAP_START = TRACK_CONFIG.gapStart;
export const GAP_END = TRACK_CONFIG.gapEnd;
export const LAND_END = TRACK_CONFIG.landEnd;
export const N_SAMPLES = TRACK_CONFIG.samples;

const curvePts = TRACK_CONFIG.controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
export const trackCurve = new THREE.CatmullRomCurve3(curvePts, true, 'catmullrom', 0.5);

export const TRACK_PTS = [];
for (let i = 0; i < N_SAMPLES; i++) {
  const u = i / N_SAMPLES;
  const p = trackCurve.getPointAt(u);
  const t = trackCurve.getTangentAt(u).normalize();
  TRACK_PTS.push({
    u, x: p.x, z: p.z, tx: t.x, tz: t.z, rx: t.z, rz: -t.x,
    curvature: 0, optimalLat: 0
  });
}

// Compute signed curvature & racing-line apex offset
for (let i = 0; i < N_SAMPLES; i++) {
  const prev = TRACK_PTS[(i - 7 + N_SAMPLES) % N_SAMPLES];
  const curr = TRACK_PTS[i];
  const next = TRACK_PTS[(i + 7) % N_SAMPLES];
  const a0 = Math.atan2(prev.tx, prev.tz);
  const a2 = Math.atan2(next.tx, next.tz);
  const dAng = wrapAngle(a2 - a0);
  curr.curvature = dAng;
  curr.optimalLat = clamp(dAng * 9.5, -5.8, 5.8);
}

export function trackFrame(u) {
  const uu = ((u % 1) + 1) % 1;
  const f = uu * N_SAMPLES;
  const i0 = Math.floor(f) % N_SAMPLES;
  const i1 = (i0 + 1) % N_SAMPLES;
  const a = f - Math.floor(f);
  const p0 = TRACK_PTS[i0];
  const p1 = TRACK_PTS[i1];
  const tx = lerp(p0.tx, p1.tx, a);
  const tz = lerp(p0.tz, p1.tz, a);
  const tl = Math.hypot(tx, tz) || 1;
  return {
    u: uu,
    x: lerp(p0.x, p1.x, a),
    z: lerp(p0.z, p1.z, a),
    tx: tx / tl, tz: tz / tl,
    rx: tz / tl, rz: -tx / tl,
    curvature: lerp(p0.curvature, p1.curvature, a),
    optimalLat: lerp(p0.optimalLat, p1.optimalLat, a)
  };
}

export function trackPos(u, latOffset = 0) {
  const f = trackFrame(u);
  return {
    x: f.x + f.rx * latOffset,
    z: f.z + f.rz * latOffset,
    tx: f.tx, tz: f.tz, rx: f.rx, rz: f.rz,
    u: f.u, curvature: f.curvature, optimalLat: f.optimalLat
  };
}

// Track stays 100% dry above the canyon river oasis — NEVER dips underwater!
export function fordDip() {
  return 0;
}

export function roadUndulation(u) {
  const ang = u * Math.PI * 2;
  const roll = Math.sin(ang * 4 + 0.5) * 0.9 + Math.cos(ang * 6 - 1.1) * 0.55;
  const jDist = Math.min(Math.abs(u - RAMP_START), Math.abs(u - LAND_END));
  const jFade = smoothstep(0.0, 0.045, jDist);
  return Math.max(0, roll * jFade);
}

export function roadElevation(u) {
  const uu = ((u % 1) + 1) % 1;
  if (uu >= RAMP_START && uu <= RAMP_PEAK) {
    return 1.2 + smoothstep(RAMP_START, RAMP_PEAK, uu) * 10.5;
  }
  if (uu > GAP_START && uu < GAP_END) return null;
  if (uu >= GAP_END && uu <= LAND_END) {
    return 1.2 + (1 - smoothstep(GAP_END, LAND_END, uu)) * 7.2;
  }
  return 1.2 + roadUndulation(uu);
}

const CHASM_SAMPLES = [];
for (let i = 0; i <= 20; i++) {
  const u = lerp(GAP_START + 0.002, GAP_END - 0.002, i / 20);
  const f = trackFrame(u);
  CHASM_SAMPLES.push({ x: f.x, z: f.z });
}

export function distToChasm(x, z) {
  let m = 1e9;
  for (let i = 0; i < CHASM_SAMPLES.length; i++) {
    const dx = x - CHASM_SAMPLES[i].x;
    const dz = z - CHASM_SAMPLES[i].z;
    const d2 = dx * dx + dz * dz;
    if (d2 < m) m = d2;
  }
  return Math.sqrt(m);
}

export function nearestTrackInfo(x, z, hintIdx = -1) {
  let bestIdx = 0;
  let bestD2 = 1e18;
  if (hintIdx >= 0) {
    for (let off = -32; off <= 32; off++) {
      const idx = (hintIdx + off + N_SAMPLES) % N_SAMPLES;
      const p = TRACK_PTS[idx];
      const d2 = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
      if (d2 < bestD2) { bestD2 = d2; bestIdx = idx; }
    }
    if (bestD2 > 2600) hintIdx = -1;
  }
  if (hintIdx < 0) {
    for (let idx = 0; idx < N_SAMPLES; idx += 4) {
      const p = TRACK_PTS[idx];
      const d2 = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
      if (d2 < bestD2) { bestD2 = d2; bestIdx = idx; }
    }
    const center = bestIdx;
    for (let off = -4; off <= 4; off++) {
      const idx = (center + off + N_SAMPLES) % N_SAMPLES;
      const p = TRACK_PTS[idx];
      const d2 = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
      if (d2 < bestD2) { bestD2 = d2; bestIdx = idx; }
    }
  }
  const p = TRACK_PTS[bestIdx];
  const lat = (x - p.x) * p.rx + (z - p.z) * p.rz;
  return {
    idx: bestIdx,
    u: p.u,
    lat,
    dist: Math.sqrt(bestD2),
    tx: p.tx, tz: p.tz,
    rx: p.rx, rz: p.rz,
    px: p.x, pz: p.z,
    curvature: p.curvature,
    optimalLat: p.optimalLat
  };
}

// Expanded Grand Senora canyon heightfield with flat dry shoreline road,
// recessed sparkling river lake & towering Monument Valley sandstone mesas
export function terrainHeight(x, z) {
  const info = nearestTrackInfo(x, z, -1);
  const lat = info.lat;
  const u = info.u;

  const baseRoadY = 1.2 + roadUndulation(u);
  let h = baseRoadY;

  // Continuous recessed gleaming desert canyon lake — flat road shelf stays 100% level from lat -20..+22!
  if (lat < -20) {
    const shoreSlope = smoothstep(-20, -46, lat);
    const sandBars = (fbm(x * 0.012, z * 0.012, 3) - 0.5) * 2.0;
    h = lerp(h, -5.8 + sandBars, shoreSlope);

    // Sculpted Monument Valley flat-topped mesas rising out of the vast lake
    const wx = (fbm(x * 0.010, z * 0.010, 3) - 0.5) * 48;
    const wz = (fbm(x * 0.010 + 5.1, z * 0.010 + 3.2, 3) - 0.5) * 48;
    const dB1 = Math.hypot((x + wx) - 70, (z + wz) - 68);
    const dB2 = Math.hypot((x + wx) + 150, (z + wz) + 55);
    const dB3 = Math.hypot((x + wx) - 38, (z + wz) + 175);
    const dB4 = Math.hypot((x + wx) + 88, (z + wz) - 185);

    const ridge1 = ridgedFbm(x * 0.019, z * 0.019, 3) * 22;
    const ridge2 = ridgedFbm(x * 0.022 + 2.1, z * 0.022, 3) * 20;
    const m1 = (1 - smoothstep(26, 68, dB1 + ridge1 * 0.65)) * 72;
    const m2 = (1 - smoothstep(24, 66, dB2 + ridge2 * 0.65)) * 64;
    const m3 = (1 - smoothstep(22, 58, dB3 + ridge1 * 0.55)) * 54;
    const m4 = (1 - smoothstep(20, 52, dB4 + ridge2 * 0.55)) * 46;
    const butteH = Math.max(m1, m2, m3, m4);
    if (butteH > 0.2) {
      const stepH = 14.0;
      const terraced = Math.floor(butteH / stepH) * stepH + smoothstep(0, stepH * 0.55, butteH % stepH) * stepH;
      const plateauCap = Math.min(terraced, butteH > 54 ? 56 + (fbm(x * 0.03, z * 0.03, 2) - 0.5) * 3.5 : terraced);
      h = Math.max(h, -3.5 + plateauCap);
    }
  }

  // Outer sweeping sand dunes & towering stratified canyon rim cliffs
  // Starts at lat > 22 so coarse terrain triangles NEVER slope up across the road edge!
  if (lat > 22) {
    const duneBlend = smoothstep(22, 58, lat) * (1 - smoothstep(74, 130, lat));
    const duneWave = (Math.sin((x * 0.032 + z * 0.018) + fbm(x * 0.01, z * 0.01, 2) * 3.8) * 0.5 + 0.5) * 5.2;
    const foothill = smoothstep(23, 76, lat) * (18 + ridgedFbm(x * 0.0085, z * 0.0085, 3) * 22);
    const cliffRise = smoothstep(70, 148, lat);
    const ridgeNoise = ridgedFbm(x * 0.0055, z * 0.0055, 3) * 68 + fbm(x * 0.015, z * 0.015, 2) * 18;
    const rawMesa = cliffRise * (58 + ridgeNoise);
    const stepH = 18.0;
    const terrace = Math.floor(rawMesa / stepH) * stepH + smoothstep(0, stepH, rawMesa % stepH) * stepH;
    h += duneWave * duneBlend + foothill + Math.min(126, lerp(rawMesa, terrace, 0.60));
  }

  const offMask = smoothstep(20, 34, Math.abs(lat));
  h += (fbm(x * 0.025, z * 0.025, 2) - 0.5) * 1.6 * offMask;

  // Dramatic canyon chasm trench under jump gap
  h -= 44 * (1 - smoothstep(14, 34, distToChasm(x, z)));
  return h;
}

export function getSurfaceType(x, y, z, hintIdx = -1) {
  if (y < WATER_Y + 0.25) return 'water';
  const info = nearestTrackInfo(x, z, hintIdx);
  const onTrack = Math.abs(info.lat) < TRACK_WIDTH * 0.54;
  if (onTrack && ((info.u >= RAMP_START && info.u <= RAMP_PEAK) || (info.u >= GAP_END && info.u <= LAND_END))) {
    return 'steel';
  }
  if (onTrack) return 'hardpack';
  if (terrainHeight(x, z) > 10.5) return 'rock';
  return 'sand';
}
