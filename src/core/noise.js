// =============================================================================
// WASTELAND RUN — Procedural Noise, Math & Geometry Utilities
// =============================================================================
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const fract = x => x - Math.floor(x);
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const wrapAngle = a => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

// Deterministic Mulberry32 PRNG
export function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y) {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
}

export function hash3(x, y, z) {
  return fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123);
}

export function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

export function fbm(x, y, oct = 5) {
  let v = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    v += amp * vnoise(x * freq, y * freq);
    norm += amp;
    freq *= 2.03;
    amp *= 0.5;
  }
  return v / norm;
}

export function ridgedFbm(x, y, oct = 4) {
  let v = 0, amp = 0.5, freq = 1, weight = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    let n = vnoise(x * freq, y * freq);
    n = 1.0 - Math.abs(n * 2.0 - 1.0);
    n = n * n * weight;
    weight = clamp(n * 1.8, 0.25, 1.0);
    v += n * amp;
    norm += amp;
    freq *= 2.07;
    amp *= 0.5;
  }
  return v / norm;
}

export function fbm3(x, y, z, oct = 3) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    const px = x * freq, py = y * freq, pz = z * freq;
    const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
    const fx = px - ix, fy = py - iy, fz = pz - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const uz = fz * fz * (3 - 2 * fz);
    const c000 = hash3(ix, iy, iz), c100 = hash3(ix + 1, iy, iz);
    const c010 = hash3(ix, iy + 1, iz), c110 = hash3(ix + 1, iy + 1, iz);
    const c001 = hash3(ix, iy, iz + 1), c101 = hash3(ix + 1, iy, iz + 1);
    const c011 = hash3(ix, iy + 1, iz + 1), c111 = hash3(ix + 1, iy + 1, iz + 1);
    const n00 = lerp(c000, c100, ux);
    const n10 = lerp(c010, c110, ux);
    const n01 = lerp(c001, c101, ux);
    const n11 = lerp(c011, c111, ux);
    sum += amp * lerp(lerp(n00, n10, uy), lerp(n01, n11, uy), uz);
    norm += amp;
    freq *= 2.05;
    amp *= 0.5;
  }
  return sum / norm;
}

export function tileableNoise(u, v, period) {
  const x = u * period, y = v * period;
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const wx0 = ((ix % period) + period) % period, wx1 = (wx0 + 1) % period;
  const wy0 = ((iy % period) + period) % period, wy1 = (wy0 + 1) % period;
  return lerp(
    lerp(hash2(wx0, wy0), hash2(wx1, wy0), ux),
    lerp(hash2(wx0, wy1), hash2(wx1, wy1), ux),
    uy
  );
}

export function tileFbm(u, v, basePeriod = 8, oct = 4) {
  let sum = 0, amp = 0.5, p = basePeriod, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * tileableNoise(u, v, p);
    norm += amp;
    p *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

export function heightToNormalTexture(heights, size, strength, rx = 1, ry = 1) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size, yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size, xp = (x + 1) % size;
      // Sobel gradient for cleaner normals
      const tl = heights[ym * size + xm], tc = heights[ym * size + x], tr = heights[ym * size + xp];
      const ml = heights[y * size + xm],                               mr = heights[y * size + xp];
      const bl = heights[yp * size + xm], bc = heights[yp * size + x], br = heights[yp * size + xp];
      const dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * 0.25 * strength;
      const dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * 0.25 * strength;
      const nx = -dx, ny = -dy, nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const i = (y * size + x) * 4;
      data[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function mergeGeometries(geos) {
  const pos = [], norm = [], uv = [], col = [];
  const hasCol = geos.some(g => !!g.attributes.color);
  for (const raw of geos) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    const c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
      if (u) uv.push(u.getX(i), u.getY(i));
      else uv.push(0, 0);
      if (hasCol) {
        if (c) col.push(c.getX(i), c.getY(i), c.getZ(i));
        else col.push(1, 1, 1);
      }
    }
    if (g !== raw) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (hasCol) out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

export function paintVertexAO(geo, r, g, b, aoMin = 0.42, yMin = 0, yMax = 2) {
  const p = geo.attributes.position;
  const cols = new Float32Array(p.count * 3);
  const span = Math.max(0.001, yMax - yMin);
  for (let i = 0; i < p.count; i++) {
    const t = clamp((p.getY(i) - yMin) / span, 0, 1);
    const shade = lerp(aoMin, 1.0, smoothstep(0, 1, t));
    cols[i * 3] = r * shade;
    cols[i * 3 + 1] = g * shade;
    cols[i * 3 + 2] = b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}
