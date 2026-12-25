// =============================================================================
// WASTELAND RUN — Reference-Accurate Roblox-Style Playable Character Drivers
//   1. Arthur Morgan (Red Dead Redemption 2) — Default Driver
//   2. Heather Mason (Silent Hill 3)
//   3. Leon S. Kennedy (Resident Evil 4 Remake)
//   (Dr. Doom lives in ./doomBuilder.js and shares the exact same proportions!)
// =============================================================================
import * as THREE from 'three';

function finalizeCanvasTex(c) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Helper: authentic smooth rounded Roblox classic head (cylindrical body + beveled caps!)
// UV-mapped face decal curved cleanly across the FRONT (+Z) hemisphere!
function createRobloxHeadMesh(faceTex, skinHex) {
  const grp = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.68 });
  // Smooth rounded vertical cylinder + flattened dome caps (exact classic Roblox head silhouette!)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.19, 24), skinMat);
  body.position.y = 0.16; body.castShadow = true; grp.add(body);
  const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), skinMat);
  topCap.scale.set(1, 0.42, 1); topCap.position.y = 0.255; grp.add(topCap);
  const botCap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), skinMat);
  botCap.scale.set(1, 0.36, 1); botCap.position.y = 0.065; grp.add(botCap);

  // Curved transparent face decal hugging the front +Z arc of the Roblox head!
  const faceGeo = new THREE.CylinderGeometry(0.1475, 0.1475, 0.21, 20, 1, true, -Math.PI * 0.38, Math.PI * 0.76);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.66, depthWrite: false });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.y = 0.16;
  grp.add(faceMesh);
  return grp;
}

// =============================================================================
// 1. ARTHUR MORGAN — Red Dead Redemption 2 (Exact Match to Uploaded Avatar #3!)
// =============================================================================
function makeArthurFaceTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);

  // Soft worried/serious straight brows
  g.strokeStyle = '#3b281c'; g.lineWidth = 14; g.lineCap = 'round';
  g.beginPath(); g.moveTo(156, 152); g.lineTo(222, 148); g.stroke();
  g.beginPath(); g.moveTo(290, 148); g.lineTo(356, 152); g.stroke();

  // Small classic Roblox rectangular blue-grey eyes tucked close together
  for (const cx of [208, 304]) {
    g.fillStyle = '#1b242c';
    g.fillRect(cx - 17, 178, 34, 40);
    g.fillStyle = '#5280a4';
    g.fillRect(cx - 12, 188, 24, 24);
    g.fillStyle = '#0e1318';
    g.fillRect(cx - 6, 194, 12, 12);
    g.fillStyle = '#ffffff';
    g.fillRect(cx - 9, 188, 6, 6);
  }

  // Slight serious flat-frown mouth (exact match to uploaded avatar!)
  g.strokeStyle = '#1c1512';
  g.lineWidth = 10;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(186, 336);
  g.quadraticCurveTo(256, 316, 326, 328);
  g.stroke();

  return finalizeCanvasTex(c);
}

function makeArthurShirtTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  // Light blue-and-white vertical striped western shirt
  g.fillStyle = '#92b4ce';
  g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 18) {
    g.fillStyle = x % 36 === 0 ? 'rgba(238,245,252,0.62)' : 'rgba(56,88,118,0.26)';
    g.fillRect(x, 0, 7, 512);
  }

  // Subtle folded shirt placket + pearl buttons
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(236, 0, 40, 512);
  g.fillStyle = '#eef3f7';
  for (const by of [195, 270, 345, 420]) {
    g.beginPath(); g.arc(256, by, 7, 0, Math.PI * 2); g.fill();
  }

  // Crisp brown-and-cream striped SUSPENDERS + gold clips
  for (const sx of [104, 368]) {
    g.fillStyle = '#3c2e24'; g.fillRect(sx, 0, 40, 464);
    g.fillStyle = '#ded0bc'; g.fillRect(sx + 12, 0, 16, 464);
    g.fillStyle = '#cf9e36'; g.fillRect(sx - 4, 422, 48, 32);
  }

  // Diagonal worn brown leather satchel strap
  g.strokeStyle = '#5c3318'; g.lineWidth = 24;
  g.beginPath(); g.moveTo(46, 0); g.lineTo(448, 468); g.stroke();
  g.strokeStyle = '#261306'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(34, 0); g.lineTo(436, 468); g.stroke();
  g.beginPath(); g.moveTo(58, 0); g.lineTo(460, 468); g.stroke();

  // Signature knotted BLACK NECKERCHIEF/BANDANA at throat
  g.fillStyle = '#181b20';
  g.beginPath(); g.moveTo(148, 0); g.lineTo(364, 0); g.lineTo(298, 92); g.lineTo(214, 92); g.closePath(); g.fill();
  g.fillStyle = '#282c33';
  g.beginPath(); g.moveTo(228, 72); g.lineTo(284, 72); g.lineTo(296, 180); g.lineTo(256, 224); g.lineTo(216, 180); g.closePath(); g.fill();

  // Brown western leather belt + oval brass buckle
  g.fillStyle = '#5c361c'; g.fillRect(0, 448, 512, 64);
  g.fillStyle = '#d4a63a';
  g.beginPath(); g.ellipse(256, 480, 46, 24, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3c200e';
  g.beginPath(); g.ellipse(256, 480, 26, 13, 0, 0, Math.PI * 2); g.fill();

  return finalizeCanvasTex(c);
}

function buildCurvedCowboyHat() {
  const hat = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.72, metalness: 0.14, side: THREE.DoubleSide });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.88 });

  // Vertex-sculpted organic oval cowboy brim curving UP sharply on both sides & dipping front/back!
  const brimGeo = new THREE.RingGeometry(0.155, 0.365, 28, 4).rotateX(-Math.PI / 2);
  const bp = brimGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), z = bp.getZ(i);
    const rNorm = Math.max(0, (Math.hypot(x, z) - 0.155) / 0.21);
    const sideCurl = Math.pow(Math.abs(x) / 0.365, 2.0) * 0.088 * rNorm;
    const frontDip = -Math.pow(Math.max(0, z) / 0.365, 2.0) * 0.025 * rNorm;
    const backLift = Math.pow(Math.max(0, -z) / 0.365, 2.0) * 0.022 * rNorm;
    bp.setX(i, x * 1.02);
    bp.setZ(i, z * 1.18);
    bp.setY(i, sideCurl + frontDip + backLift);
  }
  brimGeo.computeVertexNormals();
  const brim = new THREE.Mesh(brimGeo, leatherMat);
  brim.position.y = 0.268;
  brim.castShadow = true;
  hat.add(brim);

  // Pinched sculpted gambler crown (smooth oval taper + front crease dent!)
  const crownGeo = new THREE.CylinderGeometry(0.132, 0.180, 0.19, 20, 4);
  const cp = crownGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
    const tTop = Math.max(0, (y + 0.095) / 0.19);
    const pinch = z > 0.03 ? (1.0 - tTop * 0.28) : 1.0;
    const centerDent = (tTop > 0.72 && Math.abs(x) < 0.06) ? -0.026 : 0.0;
    cp.setXYZ(i, x * pinch * 0.96, y + centerDent, z * 1.16);
  }
  crownGeo.computeVertexNormals();
  const crown = new THREE.Mesh(crownGeo, leatherMat);
  crown.position.set(0, 0.355, -0.005);
  crown.castShadow = true;
  hat.add(crown);

  // Twisted leather rope hatband wrapped tight around base of crown
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.017, 8, 24).rotateX(Math.PI / 2), ropeMat);
  rope.scale.set(0.96, 1.0, 1.16);
  rope.position.set(0, 0.288, -0.005);
  hat.add(rope);

  return hat;
}

export function buildArthurMorganDriver() {
  const grp = new THREE.Group();
  grp.position.set(0.36, 0.50, -0.14);

  const faceTex = makeArthurFaceTex();
  const shirtTex = makeArthurShirtTex();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9c, roughness: 0.70 });
  const shirtMat = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.80 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x8db0cb, roughness: 0.80 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2313, roughness: 0.88 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.85 });

  // Torso (blue striped western shirt + suspenders + black neckerchief + belt)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), shirtMat);
  torso.position.set(0, 0.21, -0.01); torso.rotation.x = 0.08; torso.castShadow = true;
  grp.add(torso);

  // 3D knotted black bandana ring around neck
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.036, 8, 16), scarfMat);
  knot.rotation.x = Math.PI * 0.48; knot.position.set(0, 0.425, 0.01);
  grp.add(knot);

  // Rounded cylindrical Roblox arms: rolled light-blue sleeves + bare peach forearms
  for (const sx of [-0.28, 0.28]) {
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.22, 12), sleeveMat);
    upper.position.set(sx * 0.90, 0.31, 0.10);
    upper.rotation.x = -Math.PI * 0.36; upper.rotation.z = sx > 0 ? 0.14 : -0.14;
    upper.castShadow = true; grp.add(upper);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.20, 12), skinMat);
    forearm.position.set(sx * 0.84, 0.36, 0.28);
    forearm.rotation.x = -Math.PI * 0.36;
    forearm.castShadow = true; grp.add(forearm);
  }

  // Smooth rounded Roblox head + shaggy dark-brown side/back hair + curved cowboy hat!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0.0);
  headPivot.add(createRobloxHeadMesh(faceTex, 0xe6be9c));

  // Shaggy rounded dark-brown hair tufts peeking out underneath the cowboy hat brim
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.56), hairMat);
  hairBack.position.set(0, 0.16, -0.045); hairBack.scale.set(1.06, 1.0, 0.98);
  headPivot.add(hairBack);
  for (const sx of [-0.142, 0.142]) {
    const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.10, 5, 8), hairMat);
    tuft.position.set(sx, 0.18, -0.01);
    tuft.rotation.z = sx > 0 ? -0.18 : 0.18;
    headPivot.add(tuft);
  }

  headPivot.add(buildCurvedCowboyHat());
  grp.add(headPivot);
  return { driverGroup: grp, headPivot, capeMesh: null };
}

// =============================================================================
// 2. HEATHER MASON — Silent Hill 3
// =============================================================================
function makeHeatherFaceTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Fair youthfully freckled skin
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#ebd3be'); bg.addColorStop(0.6, '#e0c4ae'); bg.addColorStop(1, '#c9ab94');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

  // Subtle Silent Hill freckles & faint dark under-eye shadows
  for (let i = 0; i < 65; i++) {
    g.fillStyle = 'rgba(138,88,64,0.34)';
    const fx = 48 + Math.random() * 160;
    const fy = 128 + Math.random() * 44;
    g.fillRect(fx, fy, 3, 3);
  }
  g.fillStyle = 'rgba(120,78,72,0.22)';
  g.beginPath(); g.ellipse(76, 128, 28, 12, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(180, 128, 28, 12, 0, 0, Math.PI * 2); g.fill();

  // Soft expressive brows & large hazel-brown eyes (matches SH3 photo!)
  g.strokeStyle = '#6c5634'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(46, 94); g.lineTo(106, 98); g.stroke();
  g.beginPath(); g.moveTo(210, 94); g.lineTo(150, 98); g.stroke();

  for (const cx of [76, 180]) {
    g.fillStyle = '#f2efe9';
    g.beginPath(); g.ellipse(cx, 118, 24, 13, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6c5a44';
    g.beginPath(); g.arc(cx, 118, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#181410';
    g.beginPath(); g.arc(cx, 118, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(cx - 4, 114, 3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2d1e16'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - 24, 112); g.quadraticCurveTo(cx, 104, cx + 24, 112); g.stroke();
  }

  // Soft nose & neutral natural lips
  g.fillStyle = 'rgba(176,132,108,0.42)'; g.fillRect(118, 116, 20, 38);
  g.fillStyle = '#b4746a';
  g.beginPath(); g.ellipse(128, 186, 28, 8, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7c463c'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(102, 186); g.lineTo(154, 186); g.stroke();

  g.strokeStyle = 'rgba(60,40,28,0.35)'; g.lineWidth = 5; g.strokeRect(2, 2, 252, 252);
  return finalizeCanvasTex(c);
}

function makeHeatherVestTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // White/cream sleeveless zippered vest
  g.fillStyle = '#dfd9cf'; g.fillRect(0, 0, 256, 256);

  // Subtle fabric creases
  g.strokeStyle = 'rgba(92,84,74,0.28)'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(28, 22); g.lineTo(68, 238); g.stroke();
  g.beginPath(); g.moveTo(228, 22); g.lineTo(188, 238); g.stroke();

  // Signature bright ORANGE high-neck turtleneck peeking above the open V-collar!
  g.fillStyle = '#d48418';
  g.beginPath(); g.moveTo(72, 0); g.lineTo(184, 0); g.lineTo(156, 128); g.lineTo(100, 128); g.closePath(); g.fill();
  g.strokeStyle = '#9c5a0a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(76, 32); g.lineTo(180, 32); g.stroke();

  // Center zipper seam
  g.strokeStyle = '#706a60'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 256); g.stroke();

  // Subtle crimson Silent Hill rust/blood smudges (matches uploaded photo!)
  for (const [bx, by, br] of [[68, 146, 24], [86, 168, 16], [176, 132, 22], [192, 162, 14], [156, 184, 18]]) {
    const gr = g.createRadialGradient(bx, by, 2, bx, by, br);
    gr.addColorStop(0, 'rgba(116,24,18,0.62)');
    gr.addColorStop(1, 'rgba(116,24,18,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
  }
  return finalizeCanvasTex(c);
}

export function buildHeatherMasonDriver() {
  const grp = new THREE.Group();
  grp.position.set(0.36, 0.50, -0.14);

  const faceTex = makeHeatherFaceTex();
  const vestTex = makeHeatherVestTex();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2c6b0, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ map: vestTex, roughness: 0.80 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xd48418, roughness: 0.82 });
  const blondeMat = new THREE.MeshStandardMaterial({ color: 0xc2a264, roughness: 0.84 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.22, metalness: 0.92 });

  // Torso (cream vest + orange turtleneck + SH3 blood smudges)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.41, 0.21), vestMat);
  torso.position.set(0, 0.21, -0.01); torso.rotation.x = 0.08; torso.castShadow = true;
  grp.add(torso);

  // Orange turtleneck collar ring + white popped vest collar flaps
  const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.09, 10), orangeMat);
  neckCollar.position.set(0, 0.42, 0.01); grp.add(neckCollar);

  // Signature circular pocket FLASHLIGHT clipped to her left chest!
  const flBody = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.055, 12).rotateX(Math.PI / 2), chromeMat);
  flBody.position.set(-0.12, 0.22, 0.12);
  grp.add(flBody);
  const flLens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 12), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  flLens.position.set(-0.12, 0.22, 0.15);
  grp.add(flLens);

  // Bare warm-skin arms (sleeveless vest!)
  for (const sx of [-0.285, 0.285]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.39, 0.145), skinMat);
    arm.position.set(sx * 0.90, 0.30, 0.16);
    arm.rotation.x = -Math.PI * 0.36; arm.rotation.z = sx > 0 ? 0.14 : -0.14;
    arm.castShadow = true;
    grp.add(arm);
  }

  // Head + iconic messy SHORT BLONDE BOB hair!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0.0);
  const headMats = [
    skinMat, skinMat, blondeMat, skinMat,
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.70 }),
    blondeMat
  ];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.285, 0.265), headMats);
  head.position.set(0, 0.16, 0.02); head.castShadow = true;
  headPivot.add(head);

  const bobTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.30), blondeMat);
  bobTop.position.set(0, 0.295, 0.01); headPivot.add(bobTop);
  for (const sx of [-0.155, 0.155]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.28), blondeMat);
    side.position.set(sx, 0.18, 0.0); side.rotation.z = sx > 0 ? -0.14 : 0.14;
    headPivot.add(side);
  }
  const bang = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.065), blondeMat);
  bang.position.set(0.05, 0.25, 0.145); bang.rotation.z = -0.24;
  headPivot.add(bang);
  const bobBack = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.27, 0.10), blondeMat);
  bobBack.position.set(0, 0.18, -0.125); headPivot.add(bobBack);

  grp.add(headPivot);
  return { driverGroup: grp, headPivot, capeMesh: null };
}

// =============================================================================
// 3. LEON S. KENNEDY — Resident Evil 4 Remake (Exact Match to Uploaded Avatar #2!)
// =============================================================================
function makeLeonFaceTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);

  // Classic sharp angled Roblox eyebrows
  g.fillStyle = '#181412';
  g.beginPath(); g.moveTo(148, 152); g.lineTo(228, 168); g.lineTo(224, 186); g.lineTo(148, 170); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(364, 152); g.lineTo(284, 168); g.lineTo(288, 186); g.lineTo(364, 170); g.closePath(); g.fill();

  // Iconic crisp dark Roblox oval eyes
  for (const cx of [204, 308]) {
    g.fillStyle = '#141210';
    g.beginPath(); g.ellipse(cx, 212, 16, 20, 0, 0, Math.PI * 2); g.fill();
  }

  // Exact cocky half-smile Roblox smirk (matches uploaded avatar!)
  g.strokeStyle = '#161210';
  g.lineWidth = 10;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(186, 336);
  g.quadraticCurveTo(266, 360, 354, 308);
  g.stroke();

  return finalizeCanvasTex(c);
}

function makeLeonJacketTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Iconic RE4R dark distressed brown leather bomber jacket
  const bg = g.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, '#3d281c'); bg.addColorStop(0.5, '#2b1b12'); bg.addColorStop(1, '#442e20');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

  // Dark navy tactical shirt down center
  g.fillStyle = '#18202c';
  g.fillRect(92, 0, 72, 256);

  // Cream/tan shearling fleece lining strips along front zip
  g.fillStyle = '#c8ae88';
  g.fillRect(76, 0, 22, 256);
  g.fillRect(158, 0, 22, 256);
  // Gold zipper teeth
  g.strokeStyle = '#d4a63a'; g.lineWidth = 4; g.setLineDash([5, 5]);
  g.beginPath(); g.moveTo(98, 40); g.lineTo(98, 256); g.stroke();
  g.beginPath(); g.moveTo(158, 40); g.lineTo(158, 256); g.stroke();
  g.setLineDash([]);

  // Distressed leather highlights
  g.strokeStyle = 'rgba(206,174,142,0.14)'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(28, 30); g.lineTo(68, 240); g.stroke();
  g.beginPath(); g.moveTo(228, 30); g.lineTo(188, 240); g.stroke();
  return finalizeCanvasTex(c);
}

export function buildLeonKennedyDriver() {
  const grp = new THREE.Group();
  grp.position.set(0.36, 0.50, -0.14);

  const faceTex = makeLeonFaceTex();
  const jacketTex = makeLeonJacketTex();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a888, roughness: 0.72 });
  const jacketMat = new THREE.MeshStandardMaterial({ map: jacketTex, roughness: 0.58, metalness: 0.14 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x342116, roughness: 0.56, metalness: 0.16 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xc8ad84, roughness: 0.94 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x7a6c52, roughness: 0.80 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.65 });

  // Torso (RE4R bomber jacket + navy tee + fleece lining)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), jacketMat);
  torso.position.set(0, 0.21, -0.01); torso.rotation.x = 0.08; torso.castShadow = true;
  grp.add(torso);

  // Clean low-profile tan shearling collar framing neck (does NOT cover jacket front!)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 8, 16, Math.PI * 1.45), furMat);
  collar.rotation.x = Math.PI * 0.46; collar.rotation.z = -Math.PI * 0.22;
  collar.position.set(0, 0.425, -0.02);
  grp.add(collar);

  // Rounded cylindrical brown leather bomber sleeves + tan fur cuffs + bare peach hands
  for (const sx of [-0.28, 0.28]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.070, 0.28, 12), sleeveMat);
    arm.position.set(sx * 0.90, 0.30, 0.12);
    arm.rotation.x = -Math.PI * 0.36; arm.rotation.z = sx > 0 ? 0.14 : -0.14;
    arm.castShadow = true; grp.add(arm);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.038, 12), furMat);
    cuff.position.set(sx * 0.85, 0.34, 0.26); cuff.rotation.x = -Math.PI * 0.36;
    grp.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), skinMat);
    hand.position.set(sx * 0.81, 0.36, 0.35);
    grp.add(hand);
  }

  // Smooth rounded Roblox head + ORGANIC SWOOPING CURTAIN HAIR (zero blocky bricks!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0.0);
  headPivot.add(createRobloxHeadMesh(faceTex, 0xe4ba96));

  // Smooth layered dome crown sitting ABOVE forehead (exposes 100% of eyes & smirk!)
  const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.168, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), hairMat);
  hairDome.scale.set(1.06, 0.88, 1.10);
  hairDome.position.set(0, 0.225, -0.012);
  hairDome.castShadow = true;
  headPivot.add(hairDome);

  // Back hair shell tapering smoothly down nape of neck
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.162, 18, 12, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.50), hairMat);
  hairBack.scale.set(1.04, 1.02, 0.98);
  hairBack.position.set(0, 0.165, -0.045);
  headPivot.add(hairBack);

  // Sleek layered swooping curtain bangs matching uploaded Roblox Leon reference!
  const makeStrand = (pts, r) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, r, 8, false), hairMat);
    m.castShadow = true;
    return m;
  };
  // Right-side (viewer's left) swooping bang curving across temple just grazing brow
  headPivot.add(makeStrand([[0.03, 0.315, 0.08], [-0.04, 0.285, 0.145], [-0.115, 0.225, 0.142], [-0.155, 0.14, 0.10]], 0.032));
  headPivot.add(makeStrand([[0.01, 0.32, 0.06], [-0.075, 0.275, 0.135], [-0.148, 0.18, 0.105]], 0.028));
  // Left-side (viewer's right) sleek curtain lock framing face cleanly
  headPivot.add(makeStrand([[0.04, 0.31, 0.08], [0.115, 0.275, 0.14], [0.155, 0.17, 0.095]], 0.030));
  headPivot.add(makeStrand([[0.06, 0.30, 0.04], [0.152, 0.23, 0.07], [0.162, 0.12, 0.02]], 0.026));
  // Side framing temple locks tucking softly past ears
  headPivot.add(makeStrand([[-0.06, 0.30, 0.04], [-0.152, 0.23, 0.065], [-0.162, 0.12, 0.02]], 0.026));

  grp.add(headPivot);
  return { driverGroup: grp, headPivot, capeMesh: null };
}

// Per-character First-Person hand/sleeve palette
export function getDriverFPPalette(type) {
  if (type === 'doom') return { glove: 0xbec7d0, cuff: 0xcfa032, sleeve: 0x154d29, metal: 0.90 };
  if (type === 'heather') return { glove: 0xdfbda6, cuff: 0xd48418, sleeve: 0xe2c6b0, metal: 0.04 };
  if (type === 'leon') return { glove: 0xe2b591, cuff: 0xc8ad84, sleeve: 0x342116, metal: 0.06 };
  if (type === 'arthur') return { glove: 0xe4ba96, cuff: 0x8da9c2, sleeve: 0x8da9c2, metal: 0.04 };
  return { glove: 0x16181c, cuff: 0x9c3d18, sleeve: 0x1c2026, metal: 0.14 };
}
