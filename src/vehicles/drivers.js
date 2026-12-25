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
// 1. ARTHUR MORGAN — Red Dead Redemption 2 (Classic Gunslinger Roblox Avatar)
//    Iconic dark-brown leather cowboy hat w/ rope band, light-blue vertical
//    striped shirt, suspenders, black neckerchief, satchel strap & serious face!
// =============================================================================
function makeArthurFaceTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Classic warm pale-peach Roblox skin matching uploaded avatar
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#eac3a3'); bg.addColorStop(0.65, '#e2b591'); bg.addColorStop(1, '#cf9e78');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

  // Subtle furrowed eyebrows
  g.fillStyle = '#3b281c';
  g.fillRect(72, 82, 42, 10);
  g.fillRect(142, 82, 42, 10);

  // Classic small Roblox rectangular eyes with blue-grey iris
  for (const cx of [98, 158]) {
    g.fillStyle = '#182028';
    g.fillRect(cx - 10, 98, 20, 22);
    g.fillStyle = '#487696';
    g.fillRect(cx - 7, 103, 14, 14);
    g.fillStyle = '#101418';
    g.fillRect(cx - 4, 106, 8, 8);
  }

  // Classic serious slight frown line mouth (matches uploaded avatar!)
  g.strokeStyle = '#1e1612';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(86, 174);
  g.quadraticCurveTo(128, 162, 170, 170);
  g.stroke();

  return finalizeCanvasTex(c);
}

function makeArthurShirtTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Light blue-and-white vertical striped western shirt (exact match to uploaded avatar!)
  g.fillStyle = '#92b0c8';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    g.fillStyle = x % 24 === 0 ? 'rgba(232,240,248,0.52)' : 'rgba(58,86,112,0.22)';
    g.fillRect(x, 0, 5, 256);
  }

  // Subtle fabric fold shadows
  g.fillStyle = 'rgba(28,46,66,0.18)';
  g.fillRect(0, 0, 256, 16);

  // Shirt placket buttons
  g.fillStyle = '#d8dee4';
  for (const by of [98, 134, 170, 206]) {
    g.beginPath(); g.arc(128, by, 4, 0, Math.PI * 2); g.fill();
  }

  // Brown-and-cream vertical western SUSPENDERS + brass clips
  for (const sx of [52, 184]) {
    g.fillStyle = '#3b2e26';
    g.fillRect(sx, 0, 20, 232);
    g.fillStyle = '#d4c4ac';
    g.fillRect(sx + 6, 0, 8, 232);
    g.fillStyle = '#c89b3c';
    g.fillRect(sx - 2, 212, 24, 16);
  }

  // Diagonal worn brown leather satchel strap across chest
  g.strokeStyle = '#5a3319';
  g.lineWidth = 14;
  g.beginPath(); g.moveTo(22, 0); g.lineTo(226, 236); g.stroke();
  g.strokeStyle = '#2d1608';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(15, 0); g.lineTo(219, 236); g.stroke();

  // Iconic knotted BLACK NECKERCHIEF/BANDANA at throat
  g.fillStyle = '#181a1e';
  g.beginPath(); g.moveTo(74, 0); g.lineTo(182, 0); g.lineTo(148, 48); g.lineTo(108, 48); g.closePath(); g.fill();
  g.fillStyle = '#26292e';
  g.beginPath(); g.moveTo(114, 34); g.lineTo(144, 34); g.lineTo(150, 92); g.lineTo(128, 114); g.lineTo(108, 90); g.closePath(); g.fill();

  // Western brown leather belt + brass oval buckle at bottom waist
  g.fillStyle = '#5c381f';
  g.fillRect(0, 224, 256, 32);
  g.fillStyle = '#c8a038';
  g.beginPath(); g.ellipse(128, 240, 24, 13, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3c2210';
  g.beginPath(); g.ellipse(128, 240, 14, 7, 0, 0, Math.PI * 2); g.fill();

  return finalizeCanvasTex(c);
}

export function buildArthurMorganDriver() {
  const grp = new THREE.Group();
  grp.position.set(0.36, 0.50, -0.14);

  const faceTex = makeArthurFaceTex();
  const shirtTex = makeArthurShirtTex();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe4ba96, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.80 });
  const rolledSleeveMat = new THREE.MeshStandardMaterial({ color: 0x8da9c2, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.88 });
  const hatLeatherMat = new THREE.MeshStandardMaterial({ color: 0x261810, roughness: 0.74, metalness: 0.12 });
  const ropeBandMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.86 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.85 });

  // Torso (blue striped western shirt + suspenders + neckerchief + belt)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), shirtMat);
  torso.position.set(0, 0.21, -0.01); torso.rotation.x = 0.08; torso.castShadow = true;
  grp.add(torso);

  // Knotted black bandana ring around neck
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.036, 8, 14), scarfMat);
  knot.rotation.x = Math.PI * 0.48; knot.position.set(0, 0.42, 0.01);
  grp.add(knot);

  // Rolled-up light blue shirt sleeves + bare pale-peach Roblox hands
  for (const sx of [-0.295, 0.295]) {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.22, 0.155), rolledSleeveMat);
    upper.position.set(sx * 0.90, 0.31, 0.10);
    upper.rotation.x = -Math.PI * 0.36; upper.rotation.z = sx > 0 ? 0.14 : -0.14;
    upper.castShadow = true; grp.add(upper);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.20, 0.135), skinMat);
    forearm.position.set(sx * 0.84, 0.36, 0.28);
    forearm.rotation.x = -Math.PI * 0.36;
    forearm.castShadow = true; grp.add(forearm);
  }

  // Head + messy brown side hair + ICONIC ARTHUR MORGAN COWBOY HAT!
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

  // Shaggy dark-brown sideburns/locks tucked under hat brim
  for (const sx of [-0.15, 0.15]) {
    const sideHair = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.24), hairMat);
    sideHair.position.set(sx, 0.18, -0.02);
    headPivot.add(sideHair);
  }
  const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.18, 0.08), hairMat);
  backHair.position.set(0, 0.17, -0.13);
  headPivot.add(backHair);

  // Iconic Arthur Morgan weathered dark-brown LEATHER GAMBLER HAT + rope hatband!
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.032, 16), hatLeatherMat);
  brim.scale.set(1.06, 1.0, 1.18);
  brim.position.set(0, 0.295, 0.0);
  brim.castShadow = true;
  headPivot.add(brim);

  // Slightly upturned cowboy brim edges left & right
  for (const sx of [-0.28, 0.28]) {
    const curl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.38), hatLeatherMat);
    curl.position.set(sx, 0.312, 0.0);
    curl.rotation.z = sx > 0 ? 0.34 : -0.34;
    headPivot.add(curl);
  }

  // Tapered pinched crown + twisted brown rope band
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.195, 0.17, 12), hatLeatherMat);
  hatCrown.scale.set(0.98, 1.0, 1.12);
  hatCrown.position.set(0, 0.39, -0.01);
  hatCrown.castShadow = true;
  headPivot.add(hatCrown);

  const ropeBand = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.018, 6, 18).rotateX(Math.PI / 2), ropeBandMat);
  ropeBand.scale.set(0.99, 1.0, 1.12);
  ropeBand.position.set(0, 0.32, -0.01);
  headPivot.add(ropeBand);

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
// 3. LEON S. KENNEDY — Resident Evil 4 Remake (Roblox Smirking Look!)
// =============================================================================
function makeLeonFaceTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Smooth fair-peach Roblox skin matching uploaded avatar
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#eac3a3'); bg.addColorStop(0.65, '#ddb18e'); bg.addColorStop(1, '#c89c78');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

  // Classic Roblox angled dark brows
  g.fillStyle = '#181412';
  g.beginPath(); g.moveTo(64, 88); g.lineTo(116, 98); g.lineTo(114, 108); g.lineTo(64, 98); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(192, 88); g.lineTo(140, 98); g.lineTo(142, 108); g.lineTo(192, 98); g.closePath(); g.fill();

  // Simple iconic crisp dark Roblox eyes
  for (const cx of [98, 158]) {
    g.fillStyle = '#141210';
    g.fillRect(cx - 8, 112, 16, 20);
  }

  // Signature cocky half-smile smirk (exact match to uploaded Leon Roblox avatar!)
  g.strokeStyle = '#181412';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(86, 174);
  g.quadraticCurveTo(132, 186, 176, 160);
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

  // Brown leather bomber sleeves + tan fur cuffs + bare pale-peach hands (matches uploaded avatar!)
  for (const sx of [-0.295, 0.295]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.30, 0.165), sleeveMat);
    arm.position.set(sx * 0.90, 0.30, 0.12);
    arm.rotation.x = -Math.PI * 0.36; arm.rotation.z = sx > 0 ? 0.14 : -0.14;
    arm.castShadow = true; grp.add(arm);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.045, 0.175), furMat);
    cuff.position.set(sx * 0.85, 0.34, 0.26); cuff.rotation.x = -Math.PI * 0.36;
    grp.add(cuff);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.12, 0.145), skinMat);
    hand.position.set(sx * 0.81, 0.36, 0.35); hand.rotation.x = -Math.PI * 0.36;
    grp.add(hand);
  }

  // Head + full swept ash-blonde/olive-brown curtain bangs sweeping over right eye!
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

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.32), hairMat);
  hairTop.position.set(0, 0.305, 0.0); headPivot.add(hairTop);
  // Long signature asymmetrical side-sweep curtain hair matching uploaded Roblox Leon!
  const sweepR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.22, 0.08), hairMat);
  sweepR.position.set(-0.08, 0.22, 0.148); sweepR.rotation.z = 0.28; headPivot.add(sweepR);
  const sweepL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.21, 0.08), hairMat);
  sweepL.position.set(0.11, 0.22, 0.145); sweepL.rotation.z = -0.26; headPivot.add(sweepL);
  for (const sx of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.25), hairMat);
    sideLock.position.set(sx * 0.158, 0.20, 0.01);
    headPivot.add(sideLock);
  }
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.27, 0.10), hairMat);
  hairBack.position.set(0, 0.18, -0.128); headPivot.add(hairBack);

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
