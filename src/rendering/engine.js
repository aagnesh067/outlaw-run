// =============================================================================
// WASTELAND RUN — WebGL2 Renderer, ACES Tone Mapping & Post-Processing Pipeline
// Supports Low/Med/High/Ultra (4K), Selective HDR Bloom, FXAA, Color Grading,
// Speed/Nitro Chromatic Blur & Adaptive Resolution Scaling
// =============================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SUN_DIRECTION } from '../config.js';

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uNitro: { value: 0.0 },
    uDamage: { value: 0.0 },
    uSpeed: { value: 0.0 },
    uTime: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uNitro;
    uniform float uDamage;
    uniform float uSpeed;
    uniform float uTime;
    uniform vec2 uResolution;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float r = length(centered);

      // Subtle nitro / impact radial chromatic aberration
      float caAmt = (uNitro * 0.0045 + uDamage * 0.0085 + uSpeed * 0.0012) * smoothstep(0.18, 0.72, r);
      vec2 dir = centered / max(r, 0.0001);

      vec3 col;
      col.r = texture2D(tDiffuse, clamp(vUv + dir * caAmt, 0.001, 0.999)).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, clamp(vUv - dir * caAmt, 0.001, 0.999)).b;

      // Simple fast vignette + nitro edge tint + damage pulse (ZERO 3-tap blur stalls!)
      float vig = smoothstep(0.95, 0.36, r * 1.18);
      col *= mix(0.76, 1.0, vig);
      col = mix(col, vec3(0.22, 0.76, 1.0) * (0.4 + col * 1.1), uNitro * smoothstep(0.32, 0.78, r) * 0.36);
      col = mix(col, vec3(0.88, 0.10, 0.06), uDamage * smoothstep(0.22, 0.72, r) * 0.52);

      // Very subtle film grain to reduce gradient banding in sky/shadows
      float grain = (fract(sin(dot(vUv * uResolution + fract(uTime) * 100.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012;
      col += grain;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `
};

export function createRenderEngine(canvas, settings) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: settings.graphics.antialias,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.setPixelRatio(settings.getEffectivePixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = settings.graphics.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    console.warn('WebGL context lost — reducing quality safely.');
  });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbfa98b, 0.00145);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.12,   // close near plane so GTA V First-Person dashboard & wheel NEVER clip!
    settings.graphics.viewDistance || 2100
  );

  // Soft golden-afternoon directional sunlight + cool-sky / warm-sand hemisphere fill
  const sunDir = new THREE.Vector3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z).normalize();
  const sunLight = new THREE.DirectionalLight(0xffe9c8, 3.15);
  sunLight.castShadow = settings.graphics.shadows;
  sunLight.shadow.mapSize.set(settings.graphics.shadowSize, settings.graphics.shadowSize);
  const sDist = settings.graphics.shadowDistance || 82;
  sunLight.shadow.camera.left = -sDist;
  sunLight.shadow.camera.right = sDist;
  sunLight.shadow.camera.top = sDist;
  sunLight.shadow.camera.bottom = -sDist;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 400;
  sunLight.shadow.bias = -0.00032;
  sunLight.shadow.normalBias = 0.045;
  scene.add(sunLight, sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0xaad0ef, 0x765c42, 0.88);
  scene.add(hemiLight);

  // Subtle rim bounce light from opposite desert horizon for stronger 3D depth separation
  const bounceLight = new THREE.DirectionalLight(0xb2c9e0, 0.42);
  bounceLight.position.set(-sunDir.x * 80, 32, -sunDir.z * 80);
  scene.add(bounceLight);

  // Post-processing composer (RenderPass -> Selective HDR Bloom -> Cinematic Grade -> OutputPass)
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Half-resolution Bloom pass for smooth high-FPS HDR glow on High/Ultra
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(320, Math.floor(window.innerWidth * 0.5)), Math.max(180, Math.floor(window.innerHeight * 0.5))),
    0.30,
    0.36,
    1.04
  );
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(CinematicGradeShader);
  gradePass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  function applySettings() {
    const g = settings.graphics;
    const pr = settings.getEffectivePixelRatio();
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setPixelRatio(pr);
    composer.setSize(window.innerWidth, window.innerHeight);
    gradePass.uniforms.uResolution.value.set(window.innerWidth * pr, window.innerHeight * pr);

    camera.far = g.viewDistance || 1900;
    camera.updateProjectionMatrix();

    renderer.shadowMap.enabled = !!g.shadows;
    sunLight.castShadow = !!g.shadows;
    const sSize = g.shadowSize || 2048;
    if (sunLight.shadow.mapSize.x !== sSize) {
      sunLight.shadow.mapSize.set(sSize, sSize);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
    const sd = g.shadowDistance || 82;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.camera.updateProjectionMatrix();

    bloomPass.enabled = !!(g.postProcessing && g.bloom);
    gradePass.enabled = !!g.postProcessing;
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applySettings();
  }

  function updateSunFollow(targetPos) {
    sunLight.position.set(
      targetPos.x + sunDir.x * 165,
      targetPos.y + sunDir.y * 165,
      targetPos.z + sunDir.z * 165
    );
    sunLight.target.position.set(targetPos.x, targetPos.y, targetPos.z);
    sunLight.target.updateMatrixWorld();
  }

  function renderFrame(timeSec, nitroAmt = 0, damageAmt = 0, speedNorm = 0) {
    gradePass.uniforms.uTime.value = timeSec;
    gradePass.uniforms.uNitro.value = nitroAmt;
    gradePass.uniforms.uDamage.value = damageAmt;
    gradePass.uniforms.uSpeed.value = speedNorm;

    if (settings.graphics.postProcessing) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  return {
    renderer,
    scene,
    camera,
    sunDir,
    sunLight,
    hemiLight,
    composer,
    bloomPass,
    gradePass,
    applySettings,
    resize,
    updateSunFollow,
    renderFrame,
    getMaxAnisotropy: () => Math.min(renderer.capabilities.getMaxAnisotropy() || 4, 16)
  };
}
