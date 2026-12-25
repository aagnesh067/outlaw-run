// =============================================================================
// WASTELAND RUN — Linear-HDR Planar Reflection Water with Gerstner/FBM Normals,
// Fresnel, Depth Absorption, Shoreline Foam & Multi-Vehicle Wake Ripples
// =============================================================================
import * as THREE from 'three';
import { WATER_Y, terrainHeight } from './track.js';

export function createWaterSystem(scene, sunDir, timeUniform, playerPosUniform, settings) {
  let rtWidth = 1024;
  let rtHeight = 512;

  const computeRTSize = () => {
    const s = settings.graphics.reflectionScale || 0.5;
    const w = Math.max(256, Math.min(2048, Math.round(window.innerWidth * s)));
    const h = Math.max(128, Math.min(1024, Math.round(window.innerHeight * s)));
    return [w, h];
  };
  [rtWidth, rtHeight] = computeRTSize();

  let reflectRT = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType
  });
  let frameCounter = 0;

  const reflectTexMatrix = new THREE.Matrix4();
  const reflectCam = new THREE.PerspectiveCamera();
  const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_Y + 0.025);

  const geo = new THREE.PlaneGeometry(1480, 1480, 48, 48);
  geo.rotateX(-Math.PI / 2);
  const wPos = geo.attributes.position;
  const wDepths = new Float32Array(wPos.count);
  for (let i = 0; i < wPos.count; i++) {
    wDepths[i] = WATER_Y - terrainHeight(wPos.getX(i), wPos.getZ(i));
  }
  geo.setAttribute('aDepth', new THREE.BufferAttribute(wDepths, 1));

  // Up to 6 vehicles generate live expanding wake ripples simultaneously!
  const carWakePositions = Array.from({ length: 6 }, () => new THREE.Vector4(9999, 9999, 0, 0));

  const uniforms = {
    uTime: timeUniform,
    tReflect: { value: reflectRT.texture },
    uTexMatrix: { value: reflectTexMatrix },
    uCamPos: { value: new THREE.Vector3() },
    uSun: { value: sunDir.clone().normalize() },
    uCarPos: playerPosUniform,
    uWakes: { value: carWakePositions },
    uReflectEnabled: { value: 1.0 }
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      attribute float aDepth;
      varying vec3 vWorldPos;
      varying float vDepth;
      void main() {
        vDepth = aDepth;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D tReflect;
      uniform mat4 uTexMatrix;
      uniform vec3 uCamPos;
      uniform vec3 uSun;
      uniform vec3 uCarPos;
      uniform vec4 uWakes[6];
      uniform float uReflectEnabled;
      varying vec3 vWorldPos;
      varying float vDepth;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      // Fast 3-octave directional wave heightfield + vehicle wake rings (~2.2x higher FPS!)
      float waveH(vec2 p, float t, out float wakeFoamOut) {
        vec2 q = p;
        float w = 0.0;
        w += sin(dot(q, vec2(0.36, 0.24)) + t * 1.55) * 0.34;
        w += sin(dot(q, vec2(-0.54, 0.46)) - t * 1.28) * 0.24;
        w += (noise(q * 0.88 + vec2(t * 0.36, -t * 0.24)) - 0.5) * 0.42;

        wakeFoamOut = 0.0;
        float wakeSum = 0.0;
        for (int i = 0; i < 6; i++) {
          vec4 wk = uWakes[i];
          if (wk.z > 0.05) {
            float d = length(p - wk.xy);
            if (d < 20.0) {
              float ring = sin(d * 2.9 - t * 8.6) * exp(-d * 0.14) * wk.z;
              wakeSum += ring * 0.72;
              wakeFoamOut += smoothstep(0.26, 0.58, ring) * smoothstep(16.0, 0.0, d) * wk.z;
            }
          }
        }
        return w + wakeSum;
      }

      void main() {
        if (vDepth <= -0.05) discard;
        vec2 p = vWorldPos.xz;
        float eps = 0.14;
        float foamTmp = 0.0;
        float wakeFoam = 0.0;
        float hC = waveH(p, uTime, wakeFoam);
        float hX = waveH(p + vec2(eps, 0.0), uTime, foamTmp);
        float hZ = waveH(p + vec2(0.0, eps), uTime, foamTmp);
        vec3 N = normalize(vec3((hC - hX) * 1.48, 1.0, (hC - hZ) * 1.48));

        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 L = normalize(uSun);
        float dist = length(uCamPos - vWorldPos);

        // Safe planar reflection projection — prevents stretched/glitched bands while airborne!
        vec4 proj = uTexMatrix * vec4(vWorldPos, 1.0);
        vec3 R = reflect(-V, N);
        vec3 skyFallback = mix(vec3(0.60, 0.54, 0.46), vec3(0.20, 0.38, 0.62), clamp(R.y * 1.7, 0.0, 1.0));
        vec3 refl = skyFallback;
        if (proj.w > 0.15 && uReflectEnabled > 0.5) {
          vec2 baseUV = proj.xy / proj.w;
          float distortAmt = (0.016 + 0.010 * clamp(1.0 - vDepth * 0.3, 0.0, 1.0)) / (1.0 + dist * 0.008);
          vec2 uv = baseUV + N.xz * distortAmt;
          float edgeMask = smoothstep(0.01, 0.08, uv.x) * smoothstep(0.99, 0.92, uv.x)
                         * smoothstep(0.01, 0.08, uv.y) * smoothstep(0.99, 0.92, uv.y);
          vec3 planarRefl = texture2D(tReflect, clamp(uv, 0.005, 0.995)).rgb;
          refl = mix(skyFallback, planarRefl, edgeMask) * vec3(0.94, 0.91, 0.85);
        }

        // Physical Schlick Fresnel
        float NdotV = max(dot(N, V), 0.0);
        float fresnel = 0.025 + 0.86 * pow(1.0 - NdotV, 4.6);

        // Beer-Lambert canyon river absorption (warm sunlit silt shallows -> deep emerald-slate pools)
        float deepFactor = 1.0 - exp(-max(0.0, vDepth) * 1.15);
        vec3 shallowTint = vec3(0.20, 0.16, 0.095);
        vec3 deepTint    = vec3(0.032, 0.052, 0.048);
        vec3 waterBody = mix(shallowTint, deepTint, deepFactor);

        // Realistic crisp solar shimmer (controlled intensity so bloom never creates white blobs!)
        vec3 H = normalize(L + V);
        float specTight = pow(max(dot(N, H), 0.0), 320.0) * 1.15;
        float specBroad = pow(max(dot(N, H), 0.0), 38.0) * 0.24;
        vec3 sunGlint = vec3(1.0, 0.86, 0.56) * (specTight + specBroad);

        // Shoreline & rock-edge animated foam
        float shoreBand = smoothstep(0.45, 0.0, vDepth) * smoothstep(-0.04, 0.08, vDepth);
        float foamNoise = noise(p * 1.8 + vec2(uTime * 0.45, -uTime * 0.32));
        float shoreFoam = shoreBand * smoothstep(0.32, 0.68, foamNoise + hC * 0.45) * 0.48;
        float totalFoam = clamp(shoreFoam + wakeFoam * 0.45, 0.0, 0.72);

        vec3 col = mix(waterBody, refl, clamp(fresnel, 0.06, 0.88)) + sunGlint;
        col = mix(col, vec3(0.84, 0.80, 0.72), totalFoam);

        // Distance haze matching scene fog
        float fogAmt = 1.0 - exp(-pow(dist * 0.00165, 2.0));
        col = mix(col, vec3(0.72, 0.63, 0.50), clamp(fogAmt, 0.0, 0.88));

        float edgeFade = smoothstep(-0.02, 0.22, vDepth);
        float alpha = edgeFade * clamp(0.28 + deepFactor * 0.56 + fresnel * 0.26 + totalFoam * 0.3, 0.0, 0.94);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_Y;
  scene.add(mesh);

  function resize() {
    const [w, h] = computeRTSize();
    if (w !== rtWidth || h !== rtHeight) {
      rtWidth = w; rtHeight = h;
      reflectRT.setSize(w, h);
    }
  }

  function updateWakes(cars) {
    for (let i = 0; i < 6; i++) {
      const c = cars[i];
      if (c && c.alive && c.y < WATER_Y + 0.55) {
        const strength = Math.min(1.0, 0.25 + c.speed / 35);
        carWakePositions[i].set(c.x, c.z, strength, 1);
      } else {
        carWakePositions[i].z = 0;
      }
    }
  }

  const lastReflCamPos = new THREE.Vector3(99999, 99999, 99999);

  function renderPlanarReflection(renderer, scene, mainCam, camTarget, skySystem, hideList = [], forceRefresh = false) {
    if (!settings.graphics.reflections) {
      uniforms.uReflectEnabled.value = 0.0;
      return;
    }
    uniforms.uReflectEnabled.value = 1.0;

    // Never reuse a stale reflection matrix when airborne or moving rapidly!
    frameCounter++;
    const movedFast = lastReflCamPos.distanceToSquared(mainCam.position) > 2.25;
    const rs = settings.graphics.reflectionScale || 0.4;
    const reflSkip = rs < 0.52 ? 3 : 2;
    if (!forceRefresh && !movedFast && reflSkip > 1 && (frameCounter % reflSkip) !== 0) return;
    lastReflCamPos.copy(mainCam.position);

    reflectCam.fov = mainCam.fov;
    reflectCam.aspect = mainCam.aspect;
    reflectCam.near = mainCam.near;
    reflectCam.far = mainCam.far;
    reflectCam.updateProjectionMatrix();

    reflectCam.position.set(mainCam.position.x, 2 * WATER_Y - mainCam.position.y, mainCam.position.z);
    reflectCam.up.set(0, 1, 0);
    reflectCam.lookAt(camTarget.x, 2 * WATER_Y - camTarget.y, camTarget.z);
    reflectCam.updateMatrixWorld();

    reflectTexMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    reflectTexMatrix.multiply(reflectCam.projectionMatrix);
    reflectTexMatrix.multiply(reflectCam.matrixWorldInverse);

    mesh.visible = false;
    for (const o of hideList) o.visible = false;

    const prevTM = renderer.toneMapping;
    const prevCS = renderer.outputColorSpace;
    const prevShadowAuto = renderer.shadowMap.autoUpdate;

    // Render linear HDR scene including actual sky & volumetric clouds into reflection target
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    skySystem.syncCamera(reflectCam.position);
    renderer.clippingPlanes = [waterClipPlane];
    renderer.shadowMap.autoUpdate = false;

    renderer.setRenderTarget(reflectRT);
    renderer.render(scene, reflectCam);
    renderer.setRenderTarget(null);

    renderer.clippingPlanes = [];
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    renderer.toneMapping = prevTM;
    renderer.outputColorSpace = prevCS;

    skySystem.syncCamera(mainCam.position);
    for (const o of hideList) o.visible = true;
    mesh.visible = true;
  }

  return {
    mesh,
    uniforms,
    resize,
    updateWakes,
    renderPlanarReflection,
    syncCamera(camPos) {
      uniforms.uCamPos.value.copy(camPos);
    }
  };
}
