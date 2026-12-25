// =============================================================================
// WASTELAND RUN — Clean, Bright, Smooth Multi-Stage Explosions & Dust VFX
// Uses soft radial glowing flash core + orange/gold fireball billows + smooth
// rounded smoke clouds + crisp sparks + tire skidmarks. Silky smooth FPS!
// =============================================================================
import * as THREE from 'three';

export function createVFXSystem(scene, textures, audio) {
  const particles = [];
  const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.56);
  const debrisGeo = new THREE.BoxGeometry(0.68, 0.24, 0.84);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe468 });
  const darkDebrisMat = textures.mats.darkSteel;
  const fireDebrisMat = new THREE.MeshBasicMaterial({ color: 0xff7b1a });

  // Pooled tire skidmark ring buffer
  const MAX_SKIDS = 220;
  const skidGeo = new THREE.PlaneGeometry(0.46, 1.35).rotateX(-Math.PI / 2);
  const skidMat = new THREE.MeshBasicMaterial({
    color: 0x261d14, transparent: true, opacity: 0.42,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  });
  const skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, MAX_SKIDS);
  skidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const skidDummy = new THREE.Object3D();
  skidDummy.position.set(0, -1000, 0);
  skidDummy.updateMatrix();
  for (let i = 0; i < MAX_SKIDS; i++) skidMesh.setMatrixAt(i, skidDummy.matrix);
  scene.add(skidMesh);
  let skidCursor = 0;

  function addSkidMark(x, y, z, heading) {
    skidDummy.position.set(x, y + 0.06, z);
    skidDummy.rotation.set(0, heading, 0);
    skidDummy.scale.set(1, 1, 1);
    skidDummy.updateMatrix();
    skidMesh.setMatrixAt(skidCursor, skidDummy.matrix);
    skidMesh.instanceMatrix.needsUpdate = true;
    skidCursor = (skidCursor + 1) % MAX_SKIDS;
  }

  function addPuff(tex, x, y, z, vx, vy, vz, colorHex, startSize, grow, life, startOp, additive = false) {
    if (particles.length > 180) return;
    const mat = new THREE.SpriteMaterial({
      map: tex, color: colorHex, transparent: true, opacity: startOp,
      depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(startSize, startSize, 1);
    scene.add(sp);
    particles.push({ mesh: sp, vx, vy, vz, life, maxLife: life, grow, baseOp: startOp, kind: 'puff' });
  }

  function spawnDust(x, y, z, vx, vz, scale = 2.0, isWater = false, colorHex = 0xd6bfa0) {
    addPuff(
      isWater ? textures.fxSpray : textures.fxDust,
      x, y, z, vx, isWater ? 4.2 : 1.5, vz,
      isWater ? 0xf2f9fc : colorHex, scale, 4.2, isWater ? 0.55 : 0.78, isWater ? 0.65 : 0.42, false
    );
  }

  function spawnSmoke(x, y, z, scale = 2.2, dark = true) {
    addPuff(
      textures.fxSmoke, x, y, z,
      (Math.random() - 0.5) * 1.8, 3.2 + Math.random() * 2.0, (Math.random() - 0.5) * 1.8,
      dark ? 0x3b3632 : 0xa09486, scale, 3.4, 1.15, dark ? 0.62 : 0.42, false
    );
  }

  function spawnSparks(x, y, z, count = 12) {
    for (let i = 0; i < count; i++) {
      if (particles.length > 210) break;
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      m.position.set(x, y, z);
      scene.add(m);
      particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 30, vy: 6 + Math.random() * 14, vz: (Math.random() - 0.5) * 30,
        life: 0.42 + Math.random() * 0.25, maxLife: 0.67, kind: 'spark'
      });
    }
  }

  function spawnExplosion(x, y, z) {
    audio.explode({ x, y, z });
    // 1. Crisp bright white-gold blast core
    addPuff(textures.fxBloom, x, y + 1.5, z, 0, 1.8, 0, 0xfff8cc, 5.2, 18, 0.38, 1.0, true);
    // 2. Layered warm fiery orange-gold fireball billows
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addPuff(
        textures.fxBloom,
        x + Math.cos(a) * 1.0, y + 1.5 + (i % 2) * 0.8, z + Math.sin(a) * 1.0,
        Math.cos(a) * 4.5, 4.2 + Math.random() * 3.5, Math.sin(a) * 4.5,
        i % 2 === 0 ? 0xff7818 : 0xffc028, 3.6, 10.5, 0.72, 0.94, true
      );
    }
    // 3. Soft rounded billowing smoke clouds (clean & cinematic, ZERO jagged dark polygons!)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      addPuff(
        textures.fxSmoke,
        x + Math.cos(a) * 1.5, y + 1.7 + (i % 3) * 1.0, z + Math.sin(a) * 1.5,
        Math.cos(a) * 2.6, 6.2 + Math.random() * 4.0, Math.sin(a) * 2.6,
        i % 2 === 0 ? 0x4f4a46 : 0x2c2826, 3.2, 7.6, 1.8, 0.76, false
      );
    }
    // 4. Flying car wreckage chunks + sparks
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Mesh(debrisGeo, i % 3 === 0 ? fireDebrisMat : darkDebrisMat);
      d.position.set(x, y + 1.3, z);
      scene.add(d);
      particles.push({
        mesh: d,
        vx: (Math.random() - 0.5) * 34, vy: 11 + Math.random() * 19, vz: (Math.random() - 0.5) * 34,
        life: 2.2, maxLife: 2.2, kind: 'debris'
      });
    }
    spawnSparks(x, y + 1.6, z, 18);
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        if (p.kind === 'puff' && p.mesh.material) p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      if (p.kind === 'puff') {
        p.mesh.scale.x += p.grow * dt;
        p.mesh.scale.y += p.grow * dt;
        p.mesh.material.opacity = ratio * p.baseOp;
        p.vx *= 0.95; p.vz *= 0.95;
      } else {
        p.vy -= 28 * dt;
        p.mesh.rotation.x += 7.5 * dt;
        p.mesh.rotation.z += 5.5 * dt;
        if (p.mesh.position.y < 0.35) {
          p.mesh.position.y = 0.35; p.vy *= -0.35; p.vx *= 0.65; p.vz *= 0.65;
        }
      }
    }
  }

  function clearSkids() {
    skidDummy.position.set(0, -1000, 0);
    skidDummy.updateMatrix();
    for (let i = 0; i < MAX_SKIDS; i++) skidMesh.setMatrixAt(i, skidDummy.matrix);
    skidMesh.instanceMatrix.needsUpdate = true;
    skidCursor = 0;
  }

  return { spawnDust, spawnSmoke, spawnSparks, spawnExplosion, addSkidMark, clearSkids, update };
}
