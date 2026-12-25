// =============================================================================
// WASTELAND RUN — Reference-Accurate Roblox "Avengers: Doomsday" DOCTOR DOOM
// Blocky R6/R15 avatar seated inside the open-top Ferrari with hand-painted
// comic-inked procedural textures for his steel mask, riveted armored gauntlets,
// draped emerald tunic + buckled leather belt, gold clasp medallions + chain,
// sculpted emerald hood & billowing dark-emerald cape!
// =============================================================================
import * as THREE from 'three';

function makeDoomMaskTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');

  // Comic-shaded brushed steel faceplate gradient
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.0, '#9ba3ad');
  bg.addColorStop(0.5, '#cbd2da');
  bg.addColorStop(1.0, '#858e98');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);

  // Subtle side steel bevel shadows
  g.fillStyle = 'rgba(20,24,28,0.34)';
  g.fillRect(0, 0, 22, 256);
  g.fillRect(234, 0, 22, 256);

  // Outer inked comic border
  g.strokeStyle = '#15181c';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 248, 248);

  // Angular furrowed brow ridge
  g.strokeStyle = '#14171a';
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(28, 74); g.lineTo(106, 98); g.lineTo(128, 86); g.lineTo(150, 98); g.lineTo(228, 74);
  g.stroke();

  // Deep dark eye sockets with sharp subtle cool-steel highlight (matches reference!)
  const drawEye = (pts) => {
    g.fillStyle = '#090b0d';
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    g.fill();
    g.strokeStyle = '#1b1f24';
    g.lineWidth = 5;
    g.stroke();
  };
  drawEye([[38, 92], [108, 108], [102, 130], [44, 122]]);
  drawEye([[218, 92], [148, 108], [154, 130], [212, 122]]);

  // Subtle bright silver rim reflection inside upper eye slits
  g.strokeStyle = 'rgba(220,234,245,0.55)';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(46, 114); g.lineTo(96, 122); g.stroke();
  g.beginPath(); g.moveTo(210, 114); g.lineTo(160, 122); g.stroke();

  // Sculpted angular nose bridge & cheekbones
  g.strokeStyle = '#1a1e22';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(116, 92); g.lineTo(110, 152); g.lineTo(128, 160); g.lineTo(146, 152); g.lineTo(140, 92);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fillRect(120, 98, 16, 48);

  // Cheek seam lines
  g.beginPath(); g.moveTo(28, 148); g.lineTo(96, 158); g.stroke();
  g.beginPath(); g.moveTo(228, 148); g.lineTo(160, 158); g.stroke();

  // Iconic riveted horizontal mouthplate grill + vertical teeth slats
  g.fillStyle = '#adb5be';
  g.fillRect(58, 174, 140, 56);
  g.strokeStyle = '#121518';
  g.lineWidth = 7;
  g.strokeRect(58, 174, 140, 56);

  // Vertical mouth slats
  g.lineWidth = 6;
  for (let x = 78; x <= 178; x += 20) {
    g.beginPath(); g.moveTo(x, 180); g.lineTo(x, 224); g.stroke();
  }
  // Horizontal jaw slit & cheek rivets
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(62, 202); g.lineTo(194, 202); g.stroke();
  g.fillStyle = '#181c20';
  for (const [rx, ry] of [[38, 186], [218, 186], [38, 218], [218, 218]]) {
    g.beginPath(); g.arc(rx, ry, 5, 0, Math.PI * 2); g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDoomArmorTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');

  // Bright comic-inked segmented steel gauntlet plates (exact match to reference!)
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0, '#626970');
  grad.addColorStop(0.28, '#c6cdd4');
  grad.addColorStop(0.50, '#eef2f6');
  grad.addColorStop(0.75, '#b6bec6');
  grad.addColorStop(1.0, '#50565d');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // Dark horizontal segmented plate lines + rivets
  for (let y = 0; y <= 256; y += 52) {
    g.fillStyle = '#14171a';
    g.fillRect(0, y, 256, 7);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(0, y + 7, 256, 6);
    g.fillStyle = '#181b1f';
    for (let x = 22; x < 250; x += 42) {
      g.beginPath(); g.arc(x, y + 26, 4.5, 0, Math.PI * 2); g.fill();
    }
  }
  // Vertical knuckle crease & border ink
  g.strokeStyle = '#14171a';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDoomTunicTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');

  // Rich forest emerald cloth with diagonal draped folds
  const bg = g.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0.0, '#105c22');
  bg.addColorStop(0.5, '#19752d');
  bg.addColorStop(1.0, '#0b3e17');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);

  g.strokeStyle = 'rgba(4,24,8,0.48)';
  g.lineWidth = 8;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(20 + i * 38, 12);
    g.quadraticCurveTo(118, 86 + i * 16, 236 - i * 18, 168);
    g.stroke();
  }

  // Brown leather utility belt with brushed brass buckle
  g.fillStyle = '#3a2614';
  g.fillRect(0, 178, 256, 36);
  g.strokeStyle = '#140c06';
  g.lineWidth = 5;
  g.strokeRect(0, 178, 256, 36);
  g.fillStyle = '#d4a63a';
  g.fillRect(102, 174, 52, 44);
  g.fillStyle = '#3a2614';
  g.fillRect(114, 184, 28, 24);
  g.strokeStyle = '#1c1208';
  g.lineWidth = 4;
  g.strokeRect(102, 174, 52, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildDoctorDoomDriver() {
  const grp = new THREE.Group();
  // Seated cleanly inside normalized ferrari.glb convertible cockpit (+Z forward, +X left)
  grp.position.set(0.36, 0.50, -0.14);

  const maskTex = makeDoomMaskTexture();
  const armorTex = makeDoomArmorTexture();
  const tunicTex = makeDoomTunicTexture();

  const emeraldClothMat = new THREE.MeshStandardMaterial({
    color: 0x166826, roughness: 0.80, metalness: 0.04, side: THREE.DoubleSide
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    map: tunicTex, roughness: 0.78, metalness: 0.06
  });
  const armorMat = new THREE.MeshStandardMaterial({
    map: armorTex, roughness: 0.34, metalness: 0.82, envMapIntensity: 1.15
  });
  const maskFrontMat = new THREE.MeshStandardMaterial({
    map: maskTex, roughness: 0.28, metalness: 0.86, envMapIntensity: 1.25
  });
  const steelSideMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2ab, roughness: 0.32, metalness: 0.86
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe0ae38, roughness: 0.24, metalness: 0.94
  });

  // ---- Blocky Roblox Torso (emerald draped cloth + brown leather belt + brass buckle) ----
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), tunicMat);
  torso.position.set(0, 0.21, -0.01);
  torso.rotation.x = 0.08;
  torso.castShadow = true;
  grp.add(torso);

  // Draped green shoulder mantle over upper chest & back
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.14, 0.26), emeraldClothMat);
  mantle.position.set(0, 0.38, -0.02);
  mantle.rotation.x = 0.08;
  grp.add(mantle);

  // Iconic twin large hammered GOLD CLASP MEDALLIONS + linked GOLD CHAIN (matches reference!)
  for (const sx of [-0.145, 0.145]) {
    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.032, 16).rotateX(Math.PI / 2), goldMat);
    med.position.set(sx, 0.36, 0.125);
    grp.add(med);
    const backMed = med.clone();
    backMed.position.set(sx * 0.90, 0.37, -0.145);
    grp.add(backMed);
  }
  const chainCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.14, 0.36, 0.142),
    new THREE.Vector3(0, 0.305, 0.158),
    new THREE.Vector3(0.14, 0.36, 0.142)
  );
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 10, 0.014, 6, false), goldMat));

  // ---- Blocky Roblox Armored Arms & Gauntlets (segmented inked steel plates!) ----
  for (const sx of [-0.295, 0.295]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.18), armorMat);
    arm.position.set(sx * 0.92, 0.30, 0.16);
    arm.rotation.x = -Math.PI * 0.36;
    arm.rotation.z = sx > 0 ? 0.14 : -0.14;
    arm.castShadow = true;
    grp.add(arm);
  }

  // ---- Flowing Pleated Royal Emerald Cape draped clearly behind Roblox shoulders ----
  const capeGeo = new THREE.PlaneGeometry(0.68, 1.18, 7, 6);
  const cp = capeGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i);
    const t = Math.max(0, (y + 0.59) / 1.18);
    cp.setX(i, x * (1.0 - t * 0.24));
    cp.setZ(i, Math.sin(x * 15) * 0.045 - t * t * 0.10);
  }
  capeGeo.computeVertexNormals();
  capeGeo.rotateX(Math.PI * 0.42);
  capeGeo.translate(0, 0.34, -0.60);
  const capeMesh = new THREE.Mesh(capeGeo, emeraldClothMat);
  grp.add(capeMesh);

  // ---- Blocky Roblox Head + Comic-Shaded Steel Mask + Iconic Draped Emerald Hood ----
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0.0);

  // Order of materials on BoxGeometry: +X, -X, +Y, -Y, +Z (FRONT MASK!), -Z
  const headMats = [steelSideMat, steelSideMat, emeraldClothMat, steelSideMat, maskFrontMat, emeraldClothMat];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.29, 0.27), headMats);
  head.position.set(0, 0.16, 0.02);
  head.castShadow = true;
  headPivot.add(head);

  // Sculpted draped emerald Roblox hood overhanging top, sides & back (exact silhouette from reference!)
  const hoodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.33, 6).rotateX(Math.PI * 0.5), emeraldClothMat);
  hoodTop.scale.set(1.06, 0.96, 1.04);
  hoodTop.position.set(0, 0.21, -0.02);
  headPivot.add(hoodTop);

  // Open side hood cheeks framing the blocky silver steel mask
  for (const sx of [-0.155, 0.155]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.31, 0.28), emeraldClothMat);
    flap.position.set(sx, 0.17, 0.02);
    flap.rotation.z = sx > 0 ? 0.16 : -0.16;
    headPivot.add(flap);
  }
  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.34, 0.10), emeraldClothMat);
  hoodBack.position.set(0, 0.17, -0.14);
  headPivot.add(hoodBack);

  grp.add(headPivot);
  return { driverGroup: grp, headPivot, capeMesh };
}

// Restored clean subtle rear wing matching the sleek Ferrari 458 silhouette (no boxy iron bumper or neon bars!)
export function attachDoomsdayCarGear(bodyGroup) {
  const doomArmorMat = new THREE.MeshStandardMaterial({
    color: 0x154d2b, roughness: 0.24, metalness: 0.86, envMapIntensity: 1.25
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a63a, roughness: 0.24, metalness: 0.92
  });

  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.28), doomArmorMat);
  wing.position.set(0, 1.06, -2.14);
  wing.rotation.x = -0.14;
  bodyGroup.add(wing);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.022, 0.04), goldMat);
  edge.position.set(0, 1.08, -2.27);
  bodyGroup.add(edge);
}
