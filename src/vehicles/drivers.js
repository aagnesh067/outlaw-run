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

// =============================================================================
// 1. ARTHUR MORGAN — Red Dead Redemption 2
// =============================================================================
function makeArthurFaceTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Rugged tanned western skin
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#c28d6b'); bg.addColorStop(0.55, '#b87f5d'); bg.addColorStop(1, '#9d6a4d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

  // Subtle weathered forehead lines & sun-weathered cheeks
  g.strokeStyle = 'rgba(72,42,26,0.34)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(64, 58); g.quadraticCurveTo(128, 52, 192, 58); g.stroke();
  g.beginPath(); g.moveTo(76, 72); g.quadraticCurveTo(128, 67, 180, 72); g.stroke();
  g.fillStyle = 'rgba(155,72,56,0.20)';
  g.beginPath(); g.ellipse(70, 140, 34, 20, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(186, 140, 34, 20, 0, 0, Math.PI * 2); g.fill();

  // Heavy brown eyebrows
  g.fillStyle = '#332215';
  g.fillRect(42, 88, 62, 14);
  g.fillRect(152, 88, 62, 14);

  // Intense blue-grey narrowed cowboy eyes
  for (const cx of [74, 182]) {
    g.fillStyle = '#e4e0d8';
    g.fillRect(cx - 22, 108, 44, 14);
    g.fillStyle = '#4e6f7c';
    g.beginPath(); g.arc(cx, 115, 7.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111618';
    g.beginPath(); g.arc(cx, 115, 3.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a2216'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - 24, 108); g.lineTo(cx + 24, 108); g.stroke();
  }

  // Sculpted rugged nose bridge & nostrils
  g.fillStyle = 'rgba(198,136,102,0.55)'; g.fillRect(114, 100, 28, 56);
  g.fillStyle = 'rgba(84,46,28,0.45)';
  g.fillRect(110, 152, 12, 8); g.fillRect(134, 152, 12, 8);

  // Thick rugged stubble beard & mustache (matches RDR2 photo!)
  g.fillStyle = 'rgba(54,36,22,0.52)';
  g.fillRect(28, 162, 200, 94);
  g.fillRect(24, 138, 28, 60);
  g.fillRect(204, 138, 28, 60);
  for (let i = 0; i < 650; i++) {
    const bx = 24 + Math.random() * 208;
    const by = 160 + Math.random() * 94;
    g.fillStyle = i % 3 === 0 ? 'rgba(92,68,46,0.55)' : 'rgba(32,21,12,0.62)';
    g.fillRect(bx, by, 2, 4);
  }

  // Serious firm mouth
  g.fillStyle = '#6c3e32'; g.fillRect(92, 184, 72, 10);
  g.strokeStyle = '#361b12'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(88, 189); g.lineTo(168, 189); g.stroke();

  // Subtle inked rim
  g.strokeStyle = 'rgba(28,18,12,0.55)'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 250);
  return finalizeCanvasTex(c);
}

function makeArthurCoatTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Weathered black leather gunslinger duster
  const bg = g.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, '#1c1d20'); bg.addColorStop(0.5, '#121316'); bg.addColorStop(1, '#222120');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

  // Subtle worn leather grain & shoulder scuffs
  for (let i = 0; i < 900; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.22)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  // Open collar + iconic knotted BLACK NECKERCHIEF/BANDANA
  g.fillStyle = '#090a0c';
  g.beginPath(); g.moveTo(76, 0); g.lineTo(180, 0); g.lineTo(148, 92); g.lineTo(108, 92); g.closePath(); g.fill();
  g.strokeStyle = '#303236'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(64, 4); g.lineTo(104, 108); g.stroke();
  g.beginPath(); g.moveTo(192, 4); g.lineTo(152, 108); g.stroke();
  g.fillStyle = '#050608';
  g.beginPath(); g.moveTo(116, 62); g.lineTo(142, 62); g.lineTo(150, 148); g.lineTo(126, 166); g.lineTo(112, 144); g.closePath(); g.fill();

  // Wide folded black leather lapels
  g.strokeStyle = '#2d2f34'; g.lineWidth = 10;
  g.beginPath(); g.moveTo(42, 0); g.lineTo(96, 130); g.lineTo(96, 256); g.stroke();
  g.beginPath(); g.moveTo(214, 0); g.lineTo(160, 130); g.lineTo(160, 256); g.stroke();

  // Diagonal worn brown leather satchel strap
  g.strokeStyle = '#4e3522'; g.lineWidth = 22;
  g.beginPath(); g.moveTo(30, 0); g.lineTo(222, 256); g.stroke();
  g.strokeStyle = '#24160c'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(20, 0); g.lineTo(212, 256); g.stroke();
  g.beginPath(); g.moveTo(40, 0); g.lineTo(232, 256); g.stroke();

  // Brass buttons
  g.fillStyle = '#b48a3e';
  for (const by of [154, 198, 238]) {
    g.beginPath(); g.arc(108, by, 5, 0, Math.PI * 2); g.fill();
  }
  return finalizeCanvasTex(c);
}

export function buildArthurMorganDriver() {
  const grp = new THREE.Group();
  grp.position.set(0.36, 0.50, -0.14);

  const faceTex = makeArthurFaceTex();
  const coatTex = makeArthurCoatTex();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb88160, roughness: 0.78 });
  const coatMat = new THREE.MeshStandardMaterial({ map: coatTex, roughness: 0.62, metalness: 0.16 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.60, metalness: 0.18 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.88 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.85 });

  // Torso (worn black leather duster + neckerchief + satchel strap)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), coatMat);
  torso.position.set(0, 0.21, -0.01); torso.rotation.x = 0.08; torso.castShadow = true;
  grp.add(torso);

  // Rolled black neckerchief knot at collar
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.042, 8, 14), scarfMat);
  knot.rotation.x = Math.PI * 0.48; knot.position.set(0, 0.42, 0.01);
  grp.add(knot);

  // Black leather arms
  for (const sx of [-0.295, 0.295]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.40, 0.165), sleeveMat);
    arm.position.set(sx * 0.90, 0.30, 0.16);
    arm.rotation.x = -Math.PI * 0.36; arm.rotation.z = sx > 0 ? 0.14 : -0.14;
    arm.castShadow = true;
    grp.add(arm);
  }

  // Head + swept brown medium-length RDR2 hair!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0.0);
  const headMats = [
    skinMat, skinMat, hairMat, skinMat,
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.72 }),
    hairMat
  ];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.29, 0.27), headMats);
  head.position.set(0, 0.16, 0.02); head.castShadow = true;
  headPivot.add(head);

  // Layered swept brown hair crown + parted front bangs + back locks
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.31), hairMat);
  crown.position.set(0, 0.30, 0.0); headPivot.add(crown);
  for (const [bx, rz] of [[-0.08, 0.26], [0.06, -0.22]]) {
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.09), hairMat);
    lock.position.set(bx, 0.27, 0.145); lock.rotation.z = rz;
    headPivot.add(lock);
  }
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.10), hairMat);
  hairBack.position.set(0, 0.18, -0.125); headPivot.add(hairBack);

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
// 3. LEON S. KENNEDY — Resident Evil 4 Remake
// =============================================================================
function makeLeonFaceTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Fair clean sculpted skin
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#dfb89b'); bg.addColorStop(0.6, '#d1a484'); bg.addColorStop(1, '#ba8c6d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

  // Determined sharp angled brows
  g.fillStyle = '#5c462e';
  g.beginPath(); g.moveTo(42, 88); g.lineTo(108, 102); g.lineTo(106, 112); g.lineTo(42, 98); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(214, 88); g.lineTo(148, 102); g.lineTo(150, 112); g.lineTo(214, 98); g.closePath(); g.fill();

  // Intense cool blue-grey focused eyes
  for (const cx of [76, 180]) {
    g.fillStyle = '#ecebe6'; g.fillRect(cx - 22, 110, 44, 13);
    g.fillStyle = '#506f86'; g.beginPath(); g.arc(cx, 116, 7.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#12161c'; g.beginPath(); g.arc(cx, 116, 3.8, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#382418'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - 24, 110); g.lineTo(cx + 24, 110); g.stroke();
  }

  // Sharp nose bridge & focused mouth
  g.fillStyle = 'rgba(232,196,170,0.45)'; g.fillRect(116, 102, 24, 52);
  g.fillStyle = 'rgba(110,68,48,0.40)'; g.fillRect(112, 152, 32, 6);
  g.fillStyle = '#9c6256'; g.fillRect(96, 184, 64, 9);
  g.strokeStyle = '#4a2820'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(94, 188); g.lineTo(162, 188); g.stroke();

  g.strokeStyle = 'rgba(42,26,16,0.35)'; g.lineWidth = 5; g.strokeRect(2, 2, 252, 252);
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
  const furMat = new THREE.MeshStandardMaterial({ color: 0xc8ad84, roughness: 0.96 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x9b8258, roughness: 0.80 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.65 });

  // Torso (RE4R bomber jacket + navy tee + fleece lining)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), jacketMat);
  torso.position.set(0, 0.21, -0.01); torso.rotation.x = 0.08; torso.castShadow = true;
  grp.add(torso);

  // Plush iconic tan SHEARLING FUR collar!
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.058, 8, 16, Math.PI * 1.45), furMat);
  collar.rotation.x = Math.PI * 0.46; collar.rotation.z = -Math.PI * 0.22;
  collar.position.set(0, 0.41, -0.01);
  grp.add(collar);

  // Brown leather bomber sleeves + tan fur cuffs + black fingerless gloves
  for (const sx of [-0.295, 0.295]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.34, 0.17), sleeveMat);
    arm.position.set(sx * 0.90, 0.30, 0.14);
    arm.rotation.x = -Math.PI * 0.36; arm.rotation.z = sx > 0 ? 0.14 : -0.14;
    arm.castShadow = true; grp.add(arm);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), furMat);
    cuff.position.set(sx * 0.84, 0.34, 0.30); cuff.rotation.x = -Math.PI * 0.36;
    grp.add(cuff);
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.15), gloveMat);
    glove.position.set(sx * 0.80, 0.36, 0.38); glove.rotation.x = -Math.PI * 0.36;
    grp.add(glove);
  }

  // Head + signature RE4R dirty-blonde CURTAIN HAIR!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0.0);
  const headMats = [
    skinMat, skinMat, hairMat, skinMat,
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.70 }),
    hairMat
  ];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.285, 0.265), headMats);
  head.position.set(0, 0.16, 0.02); head.castShadow = true;
  headPivot.add(head);

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.30), hairMat);
  hairTop.position.set(0, 0.30, 0.0); headPivot.add(hairTop);
  // Iconic parted curtain bangs sweeping across BOTH sides of forehead!
  for (const sx of [-1, 1]) {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.18, 0.068), hairMat);
    curtain.position.set(sx * 0.095, 0.22, 0.145);
    curtain.rotation.z = sx * -0.26;
    headPivot.add(curtain);
    const sideLock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.20, 0.22), hairMat);
    sideLock.position.set(sx * 0.152, 0.20, 0.02);
    headPivot.add(sideLock);
  }
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.25, 0.10), hairMat);
  hairBack.position.set(0, 0.18, -0.125); headPivot.add(hairBack);

  grp.add(headPivot);
  return { driverGroup: grp, headPivot, capeMesh: null };
}

// Per-character First-Person hand/sleeve palette
export function getDriverFPPalette(type) {
  if (type === 'doom') return { glove: 0xbec7d0, cuff: 0xcfa032, sleeve: 0x154d29, metal: 0.90 };
  if (type === 'heather') return { glove: 0xdfbda6, cuff: 0xd48418, sleeve: 0xe2c6b0, metal: 0.04 };
  if (type === 'leon') return { glove: 0x16181c, cuff: 0xc8ad84, sleeve: 0x342116, metal: 0.12 };
  if (type === 'arthur') return { glove: 0x261a12, cuff: 0x4e3522, sleeve: 0x16171a, metal: 0.12 };
  return { glove: 0x16181c, cuff: 0x9c3d18, sleeve: 0x1c2026, metal: 0.14 };
}
