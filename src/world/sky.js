// =============================================================================
// WASTELAND RUN — Fast, Dramatic Volumetric Desert Clouds & Rayleigh Sky Dome
// 3x faster GPU shader with BIG, lush backlit golden-rimmed cumulus clouds!
// =============================================================================
import * as THREE from 'three';

export function createSkySystem(scene, renderer, sunDir, timeUniform) {
  const skyUniforms = {
    uTime: timeUniform,
    uSun: { value: sunDir.clone().normalize() },
    uVolumetrics: { value: 1.0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSun;
      uniform float uVolumetrics;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm3(vec2 p) {
        float v = 0.0;
        float a = 0.54;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = rot * p * 2.08 + vec2(1.9, 6.4);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        vec3 L = normalize(uSun);
        float h = max(d.y, 0.0);

        // Rich RDR2 late-afternoon cobalt-to-golden-horizon sky
        vec3 zenith  = vec3(0.08, 0.22, 0.50);
        vec3 midSky  = vec3(0.28, 0.50, 0.78);
        vec3 horizon = vec3(0.84, 0.74, 0.58);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, h));
        col = mix(col, zenith, smoothstep(0.20, 0.82, h));

        // Solar Mie glow + crisp sun disc
        float sunDot = max(dot(d, L), 0.0);
        col += vec3(1.0, 0.80, 0.50) * (pow(sunDot, 5.5) * 0.36 + pow(sunDot, 34.0) * 0.42);
        col += vec3(1.0, 0.96, 0.86) * pow(sunDot, 260.0) * 1.45;
        col += vec3(1.0, 0.99, 0.94) * smoothstep(0.9988, 0.9996, sunDot) * 2.8;

        // BIG dramatic multi-layer backlit volumetric desert clouds (super fast 3-layer!)
        if (d.y > 0.02 && uVolumetrics > 0.05) {
          float hFade = smoothstep(0.02, 0.14, d.y);
          vec2 uv = d.xz / (d.y + 0.19);
          vec2 wind = vec2(uTime * 0.008, uTime * 0.0028);

          // Main billowing cumulus deck
          float nBase = fbm3(uv * 1.05 + wind);
          float nEdge = noise(uv * 3.8 - wind * 0.6);
          float dens = smoothstep(0.38, 0.76, nBase * 0.80 + nEdge * 0.28);

          // Single directional self-shadow offset toward sun -> crisp 3D volume!
          vec2 sunOff = L.xz * 0.15;
          float nSun = fbm3((uv + sunOff) * 1.05 + wind);
          float lit = clamp((nBase - nSun) * 3.2 + 0.62, 0.0, 1.0);
          float silverLining = pow(sunDot, 5.0) * (1.0 - dens * 0.55) * 0.52;

          vec3 cloudShadow = vec3(0.36, 0.40, 0.48);
          vec3 cloudBright = mix(vec3(1.0, 0.97, 0.91), vec3(1.0, 0.88, 0.66), pow(sunDot, 2.5) * 0.45);
          vec3 cloudCol = mix(cloudShadow, cloudBright, lit) + vec3(1.0, 0.90, 0.70) * silverLining;
          col = mix(col, cloudCol, dens * hFade * 0.92);

          // Secondary sunlit high-altitude cirrus streaks
          vec2 cuv = d.xz / (d.y + 0.30) * 1.35 - wind * 0.4;
          float cir = smoothstep(0.54, 0.82, fbm3(cuv));
          vec3 cirCol = mix(vec3(0.82, 0.84, 0.88), vec3(1.0, 0.94, 0.84), clamp(sunDot * 0.6 + 0.4, 0.0, 1.0));
          col = mix(col, cirCol, cir * hFade * (1.0 - dens * 0.7) * 0.38);
        }

        // Warm horizon dust band blending cleanly into mountain fog
        float dustBand = exp(-abs(d.y) * 15.0);
        col = mix(col, vec3(0.78, 0.68, 0.54), dustBand * 0.58);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1250, 32, 22), skyMat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -100;
  scene.add(skyDome);

  // Build real HDR PMREM environment map directly from the sky dome so metallic cars reflect clouds!
  function buildEnvMap() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat);
    envScene.add(envSky);
    const floor = new THREE.Mesh(
      new THREE.SphereGeometry(49, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: 0x765c40, side: THREE.BackSide })
    );
    envScene.add(floor);
    const cubeRT = new THREE.WebGLCubeRenderTarget(128, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter
    });
    const cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT);
    cubeCam.update(renderer, envScene);
    const envRT = pmrem.fromCubemap(cubeRT.texture);
    cubeRT.dispose(); pmrem.dispose();
    envSky.geometry.dispose(); floor.geometry.dispose(); floor.material.dispose();
    return envRT.texture;
  }
  scene.environment = buildEnvMap();

  return {
    skyDome,
    skyUniforms,
    setVolumetrics(enabled) {
      skyUniforms.uVolumetrics.value = enabled ? 1.0 : 0.0;
    },
    syncCamera(camPos) {
      skyDome.position.copy(camPos);
    }
  };
}
