// =============================================================================
// WASTELAND RUN — Main Application Entry Point & Game Loop Orchestrator
// =============================================================================
import * as THREE from 'three';
import { CAR_ROSTER } from './config.js';
import { clamp, wrapAngle } from './core/noise.js';
import { SettingsManager } from './core/settings.js';
import { AudioEngine } from './core/audio.js';
import { OnlineMultiplayer } from './core/multiplayer.js';
import { buildTextureLibrary } from './world/textures.js';
import { createSkySystem } from './world/sky.js';
import { createTerrainSystem } from './world/terrain.js';
import { createWaterSystem } from './world/water.js';
import { createEnvironmentSystem } from './world/environment.js';
import { createHazardsSystem } from './world/hazards.js';
import { WATER_Y, trackPos, terrainHeight } from './world/track.js';
import { createRenderEngine } from './rendering/engine.js';
import { createVFXSystem } from './rendering/vfx.js';
import { buildGLBVehicleVisual, preloadVehicleModels } from './vehicles/glbLoader.js';
import { updateCarPhysics, resolveCarCollisions, resetCarToTrack, syncCarVisual } from './vehicles/physics.js';
import { createHUD } from './ui/hud.js';
import { createMenuUI } from './ui/menu.js';

const nextFrame = () => new Promise(r => requestAnimationFrame(r));

async function bootstrap() {
  const settings = new SettingsManager();
  const audio = new AudioEngine(settings);
  const hud = createHUD();

  let gameState = 'menu'; // 'menu' | 'racing' | 'paused' | 'ended'
  let prevStateBeforePause = 'menu';
  let selectedDriver = 'arthur';

  const mp = new OnlineMultiplayer({
    onStatus: (msg, kind) => menu.setMpStatus(msg, kind),
    onConnected: ({ role, roomCode }) => {
      menu.setMpConnected(true, role);
      menu.setMpCode(roomCode);
      const badge = document.getElementById('mp-room-badge');
      if (badge) badge.textContent = `ROOM: ${roomCode} • CONNECTED`;
    },
    onStartRace: () => {
      menu.closeOnlineModal();
      menu.hideMainMenu();
      startRace(true);
    },
    onDisconnect: () => {
      menu.setMpConnected(false, null);
      const badge = document.getElementById('mp-room-badge');
      if (badge) badge.style.display = 'none';
      if (remoteCar) { remoteCar.isRemote = false; remoteCar = null; }
    }
  });

  const menu = createMenuUI(settings, audio, {
    onStartRace: () => startRace(false),
    onStartOnlineRace: () => {
      mp.broadcastStart();
      startRace(true);
    },
    onHostOnline: () => {
      const code = mp.hostRoom(selectedDriver);
      menu.setMpCode(code);
      menu.setMpConnected(false, code ? 'host' : null);
    },
    onJoinOnline: (code) => {
      const ok = mp.joinRoom(code, selectedDriver);
      if (ok) menu.setMpConnected(false, 'guest');
    },
    onDisconnectOnline: () => {
      mp.disconnect();
      const badge = document.getElementById('mp-room-badge');
      if (badge) badge.style.display = 'none';
      if (remoteCar) { remoteCar.isRemote = false; remoteCar = null; }
    },
    onReturnMenu: () => returnToMenu(),
    onModeChange: ({ selectedDriver: sd }) => {
      if (sd) selectedDriver = sd;
      if (gameState === 'menu') spawnRace();
    },
    onSettingsOpen: () => {
      if (gameState === 'racing') { prevStateBeforePause = 'racing'; gameState = 'paused'; }
    },
    onSettingsClose: () => {
      if (gameState === 'paused') { gameState = prevStateBeforePause; }
    }
  });

  menu.setLoadProgress(10, 'Initializing WebGL2 HDR pipeline...');
  await nextFrame();

  const canvas = document.getElementById('game-canvas');
  const engine = createRenderEngine(canvas, settings);
  const { scene, renderer, camera, sunDir } = engine;
  const timeUniform = { value: 0 };
  const playerPosUniform = { value: new THREE.Vector3() };

  menu.setLoadProgress(28, 'Generating high-resolution PBR materials...');
  await nextFrame();
  const textures = buildTextureLibrary(engine.getMaxAnisotropy());

  menu.setLoadProgress(46, 'Building atmospheric sky & volumetric clouds...');
  await nextFrame();
  const sky = createSkySystem(scene, renderer, sunDir, timeUniform);

  menu.setLoadProgress(64, 'Sculpting Grand Senora canyon terrain...');
  await nextFrame();
  const terrain = createTerrainSystem(scene, textures, timeUniform, camera, sunDir);
  const water = createWaterSystem(scene, sunDir, timeUniform, playerPosUniform, settings);

  menu.setLoadProgress(82, 'Placing flora, canyon arches & outposts...');
  await nextFrame();
  const env = createEnvironmentSystem(scene, textures, timeUniform, sunDir, settings.graphics.foliageDensity);
  const vfx = createVFXSystem(scene, textures, audio);
  const hazards = createHazardsSystem(scene, textures, timeUniform, env.rockFactory, vfx, audio);

  menu.setLoadProgress(90, 'Loading real 3D GLB vehicles...');
  const vehicleTemplates = await preloadVehicleModels(msg => menu.setLoadProgress(92, msg));

  // Sync live settings changes across all rendering subsystems
  settings.onChange(() => {
    engine.applySettings();
    water.resize();
    sky.setVolumetrics(settings.graphics.volumetrics);
    terrain.setVolumetrics(settings.graphics.volumetrics);
    env.setVolumetrics(settings.graphics.volumetrics);
  });
  sky.setVolumetrics(settings.graphics.volumetrics);
  terrain.setVolumetrics(settings.graphics.volumetrics);
  env.setVolumetrics(settings.graphics.volumetrics);

  // ---- Race State & Spawning (Solo, Play as Dr. Doom & Real Cross-PC Online Multiplayer!) ----
  const cars = [];
  let player = null;
  let remoteCar = null;
  let raceTime = 0;
  let wrecksByPlayer = 0;
  let cameraMode = 0; // 0 GTA V OTS | 1 far chase | 2 GTA V First-Person
  let shakeAmp = 0;
  let damageFlash = 0;
  const input = { gas: false, brake: false, left: false, right: false, drift: false, nitro: false };

  function spawnRace(isOnline = false) {
    while (cars.length) {
      const c = cars.pop();
      scene.remove(c.visual.root);
      scene.remove(c.visual.shadow.grp);
    }
    hazards.reset();
    vfx.clearSkids();
    player = null;
    remoteCar = null;

    const onlineActive = isOnline && mp.connected;
    // Swap chosen iconic driver (Arthur Morgan, Dr. Doom, Heather Mason, Leon Kennedy) into player slot 0!
    const roster = CAR_ROSTER.map(r => ({ ...r }));
    const chosenIdx = roster.findIndex(r => r.type === selectedDriver);
    if (chosenIdx > 0) {
      const picked = roster[chosenIdx];
      const def = roster[0];
      roster[chosenIdx] = { ...def, id: chosenIdx, isPlayer: false, aggro: 0.65, personality: 'speedster', armorMult: Math.max(def.armorMult, 1.50) };
      roster[0] = { ...picked, id: 0, isPlayer: true, aggro: 0.0, personality: 'player' };
    }
    if (onlineActive && roster[1]) {
      const remoteCfg = CAR_ROSTER.find(r => r.type === mp.remoteCarChoice);
      if (remoteCfg && remoteCfg.type !== selectedDriver) {
        roster[1] = { ...remoteCfg, id: 1, isPlayer: false, name: `FRIEND (${remoteCfg.name.split(' ')[0]})` };
      } else {
        roster[1].name = 'FRIEND';
      }
    }

    roster.forEach((cfg, idx) => {
      const isRemote = onlineActive && idx === 1;
      // Host takes grid 0, guest takes grid 1 offset slightly cleanly
      const gridIdx = (onlineActive && mp.role === 'guest')
        ? (idx === 0 ? 1 : (idx === 1 ? 0 : idx))
        : idx;
      const startU = (0.988 - gridIdx * 0.0065 + 1) % 1;
      const startLat = (gridIdx % 2 === 0 ? -4.5 : 4.5);
      const p = trackPos(startU, startLat);
      const heading = Math.atan2(p.tx, p.tz);
      const visual = buildGLBVehicleVisual(scene, textures, { ...cfg, isPlayer: idx === 0 }, vehicleTemplates);
      const y0 = Math.max(WATER_Y + 0.5, terrainHeight(p.x, p.z));

      const car = {
        ...cfg,
        isPlayer: idx === 0,
        isRemote,
        isDoom: cfg.type === 'doom',
        visual,
        x: p.x, y: y0, z: p.z,
        vx: 0, vy: 0, vz: 0,
        heading, angVel: 0,
        speed: 0, steerAngle: 0, wheelSpin: 0,
        pitch: 0, roll: 0, pitchVel: 0, rollVel: 0,
        airborne: false, surface: 'hardpack',
        hp: 100, fuel: 100, nitro: 70, alive: true, lastHitAgo: 10,
        hintIdx: Math.floor(startU * 900) % 900,
        u: startU, prevU: startU, lap: 0, checkpointHalf: false, progress: startU - 1.0,
        maxSpd: cfg.maxSpeed,
        aiDecisionTimer: Math.random() * 0.4,
        aiCommitRam: false,
        aiPreferredBias: (Math.random() - 0.5) * 3.0,
        aiSmoothLat: startLat,
        stuckTimer: 0, reverseTimer: 0, recoverSteer: 0,
        dustTimer: 0, smokeTimer: 0
      };
      syncCarVisual(car, 0.016, false, false, 0);
      cars.push(car);
      if (idx === 0) player = car;
      if (isRemote) remoteCar = car;
    });

    const badge = document.getElementById('mp-room-badge');
    if (badge) {
      if (onlineActive && gameState === 'racing') {
        badge.textContent = `ROOM: ${mp.roomCode} • LIVE`;
        badge.style.display = 'block';
      } else {
        badge.style.display = 'none';
      }
    }

    raceTime = 0;
    wrecksByPlayer = 0;
    shakeAmp = 0;
    damageFlash = 0;
    positionCameraImmediate();
  }

  function applyDamage(car, amount, attacker = null, srcPos = null) {
    if (!car.alive || amount <= 0) return;
    car.hp = Math.max(0, car.hp - amount);
    car.lastHitAgo = 0;

    if (car.isPlayer) {
      shakeAmp = Math.min(1.6, shakeAmp + amount * 0.036);
      damageFlash = Math.min(1.0, damageFlash + 0.65);
      if (srcPos) {
        const angToSrc = Math.atan2(srcPos.x - car.x, srcPos.z - car.z);
        hud.showDamageDirection(wrapAngle(angToSrc - car.heading));
      }
      if (car.hp > 0) audio.playHitOrDead(false);
    }

    if (car.hp <= 0) {
      car.alive = false;
      car.visual.root.visible = false;
      car.visual.shadow.grp.visible = false;
      vfx.spawnExplosion(car.x, car.y, car.z);

      if (attacker && attacker.isPlayer) {
        wrecksByPlayer++;
        const left = cars.filter(c => !c.isPlayer && c.alive).length;
        hud.showBanner(`WRECKED ${car.name}! ${left} LEFT`, 2.0);
      } else if (car.isPlayer) {
        audio.playHitOrDead(true);
        finishRace('WRECKED', 'YOUR INTERCEPTOR WAS DESTROYED');
      }
    }
  }

  function finishRace(title, subtitle) {
    if (gameState === 'ended') return;
    gameState = 'ended';
    audio.updateEngine(0, 0, false, false, 'hardpack', false, timeUniform.value);
    const ranked = [...cars].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      return b.progress - a.progress;
    });
    const pos = player ? (ranked.indexOf(player) + 1) : 6;
    hud.setVisible(false);
    menu.showEndScreen(title, subtitle, pos, wrecksByPlayer, raceTime);
  }

  function checkWinConditions() {
    if (gameState !== 'racing' || !player || !player.alive) return;
    if (cars.filter(c => !c.isPlayer && c.alive).length === 0) {
      finishRace('OUTLAW KING', 'ALL 5 RIVAL VEHICLES WRECKED!');
      return;
    }
    if (player.lap >= 3) {
      const ranked = [...cars].sort((a, b) => (a.alive === b.alive ? b.progress - a.progress : a.alive ? -1 : 1));
      const pos = ranked.indexOf(player) + 1;
      finishRace(
        pos === 1 ? 'VICTORY — 1ST PLACE' : `FINISHED ${pos} / 6`,
        pos === 1 ? 'YOU CONQUERED GRAND SENORA CANYON!' : 'OUTRUN OR WRECK EVERY RIVAL!'
      );
      return;
    }
    for (const c of cars) {
      if (!c.isPlayer && c.alive && c.lap >= 3) {
        finishRace('DEFEATED', `${c.name} CROSSED THE FINISH FIRST`);
        return;
      }
    }
  }

  function startRace(isOnline = false) {
    audio.init();
    audio.playEnterTheme();
    gameState = 'racing';
    spawnRace(isOnline);
    menu.hideMainMenu();
    menu.hideEndScreen();
    menu.closeSettings();
    menu.closeOnlineModal();
    hud.setVisible(true);
    const onlineActive = isOnline && mp.connected;
    const banners = {
      arthur: '"AH, I BROKE THE GODDAMN WHEEL!"',
      doom: '"ALL HAIL DOCTOR DOOM!"',
      heather: '"IT WASN\'T MUCH OF A GOD IF IT COULD BE KILLED."',
      leon: '"WHERE\'S EVERYONE GOING? BINGO?"'
    };
    hud.showBanner(
      onlineActive ? `ONLINE RACE — ROOM ${mp.roomCode}` : (banners[selectedDriver] || 'GO!'),
      2.6
    );
  }

  function returnToMenu() {
    gameState = 'menu';
    spawnRace(false);
    hud.setVisible(false);
    const badge = document.getElementById('mp-room-badge');
    if (badge) badge.style.display = 'none';
    menu.showMainMenu();
    audio.updateEngine(0, 0, false, false, 'hardpack', false, timeUniform.value);
  }

  // ---- Camera System ----
  const camTarget = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const camForward = new THREE.Vector3();

  function positionCameraImmediate() {
    if (player) {
      const fx = Math.sin(player.heading), fz = Math.cos(player.heading);
      camera.position.set(player.x - fx * 6.3, player.y + 2.25, player.z - fz * 6.3);
      camTarget.set(player.x + fx * 10, player.y + 1.15, player.z + fz * 10);
      camera.lookAt(camTarget);
    }
  }

  function updateCamera(dt) {
    if (!player) return;
    playerPosUniform.value.set(player.x, player.y, player.z);
    const fx = Math.sin(player.heading), fz = Math.cos(player.heading);
    const rx = fz, rz = -fx;

    // Hide FULL driverGroup in FP POV (unobstructed view!) while showing articulated fpHandsGroup gripping the spinning steering wheel!
    const isFP = gameState === 'racing' && cameraMode === 2;
    if (player.visual.driverGroup) {
      player.visual.driverGroup.visible = !isFP;
    } else if (player.visual.headPivot) {
      player.visual.headPivot.visible = !isFP;
    }
    if (player.visual.fpHandsGroup) {
      player.visual.fpHandsGroup.visible = isFP;
    }
    if (player.visual.fpForearmsGroup) {
      player.visual.fpForearmsGroup.visible = isFP;
    }

    if (gameState === 'menu') {
      // Heroic low front-3/4 showcase looking across 3D Ferrari, big clouds, mesas & river reflections!
      const ang = timeUniform.value * 0.09 + 0.62;
      camera.position.set(
        player.x + Math.sin(ang) * 8.4 + fx * 1.1,
        player.y + 1.85 + Math.sin(ang * 1.3) * 0.22,
        player.z + Math.cos(ang) * 8.4 + fz * 1.1
      );
      camTarget.set(player.x + fx * 0.4, player.y + 0.92, player.z + fz * 0.4);
      camera.lookAt(camTarget);
      if (Math.abs(camera.fov - 50) > 0.1) { camera.fov = 50; camera.updateProjectionMatrix(); }
    } else if (cameraMode === 2) {
      // Authentic GTA V FIRST-PERSON COCKPIT POV (dead-center in driver seat behind steering wheel!)
      const eyeFwd = -0.26;
      const eyeRight = 0.36;
      const bobY = Math.sin(timeUniform.value * 14) * Math.min(0.015, player.speed * 0.00025);
      const fpX = player.x + fx * eyeFwd + rx * eyeRight;
      const fpZ = player.z + fz * eyeFwd + rz * eyeRight;
      const fpY = player.y + 1.00 + bobY - player.pitch * 0.12;
      camera.position.set(fpX, fpY, fpZ);

      const lookYaw = player.heading + player.steerAngle * 0.28;
      const lfx = Math.sin(lookYaw), lfz = Math.cos(lookYaw);
      camTarget.set(fpX + lfx * 28, fpY - 0.03 - player.pitch * 5.0, fpZ + lfz * 28);
      camera.lookAt(camTarget);
      const fpFov = 78 + clamp(player.speed / 84, 0, 1) * 6 + (input.nitro && player.nitro > 1 ? 6 : 0);
      if (Math.abs(fpFov - camera.fov) > 0.1) {
        camera.fov += (fpFov - camera.fov) * clamp(dt * 8, 0, 1);
        camera.updateProjectionMatrix();
      }
    } else {
      // Camera 0: Authentic GTA V Close OTS Car Cam | Camera 1: Wide Tactical Chase Cam
      const isNitro = input.nitro && player.nitro > 1;
      const dist = cameraMode === 1 ? 10.2 : (6.3 + (isNitro ? 1.15 : 0) + clamp(player.speed / 84, 0, 1) * 0.65);
      const height = cameraMode === 1 ? 3.4 : 2.25;
      const latShift = cameraMode === 0 ? (-player.steerAngle * 0.65) : 0; // dynamic corner OTS swing!
      desiredCamPos.set(
        player.x - fx * dist + rx * latShift,
        player.y + height,
        player.z - fz * dist + rz * latShift
      );
      const minCamY = Math.max(WATER_Y + 1.4, terrainHeight(desiredCamPos.x, desiredCamPos.z) + 1.35);
      desiredCamPos.y = Math.max(desiredCamPos.y, minCamY);
      camera.position.lerp(desiredCamPos, clamp(dt * (cameraMode === 0 ? 11.0 : 8.5), 0, 1));
      camTarget.set(
        player.x + fx * (cameraMode === 0 ? 9.5 : 8.0) - rx * (player.steerAngle * 0.35),
        player.y + (cameraMode === 0 ? 1.12 : 1.45),
        player.z + fz * (cameraMode === 0 ? 9.5 : 8.0) - rz * (player.steerAngle * 0.35)
      );

      if (shakeAmp > 0.01) {
        camera.position.x += (Math.random() - 0.5) * shakeAmp;
        camera.position.y += (Math.random() - 0.5) * shakeAmp * 0.5;
        shakeAmp = Math.max(0, shakeAmp - dt * 3.8);
      }
      camera.lookAt(camTarget);

      const targetFov = (cameraMode === 0 ? 60 : 58) + clamp(player.speed / 84, 0, 1) * 9 + (isNitro ? 8 : 0);
      if (Math.abs(targetFov - camera.fov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * clamp(dt * 6, 0, 1);
        camera.updateProjectionMatrix();
      }
    }

    camera.getWorldDirection(camForward);
    audio.updateListener(camera.position, camForward);
    engine.updateSunFollow(player);
    sky.syncCamera(camera.position);
    water.syncCamera(camera.position);
    env.syncCamera(camera.position);
  }

  // ---- Input Handlers ----
  const setKey = (code, down) => {
    if (code === 'KeyW' || code === 'ArrowUp') input.gas = down;
    if (code === 'KeyS' || code === 'ArrowDown') input.brake = down;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = down;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = down;
    if (code === 'Space') input.drift = down;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.nitro = down;
  };
  window.addEventListener('keydown', e => {
    if (menu.isOnlineModalOpen() && e.target.tagName === 'INPUT') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    setKey(e.code, true);
    if (e.code === 'KeyR' && gameState === 'racing' && player) {
      resetCarToTrack(player);
      hud.showBanner('VEHICLE RESET', 1.0);
    } else if (e.code === 'KeyR' && gameState === 'ended') {
      startRace(mp.connected);
    } else if (e.code === 'KeyC' && gameState === 'racing') {
      cameraMode = (cameraMode + 1) % 3;
      hud.showBanner(['GTA V OTS CAM', 'FAR CHASE CAM', 'FIRST-PERSON POV'][cameraMode], 0.9);
    } else if (e.code === 'KeyM') {
      menu.toggleMute();
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (menu.isOnlineModalOpen()) menu.closeOnlineModal();
      else if (menu.isSettingsOpen()) menu.closeSettings();
      else if (gameState === 'racing') menu.openSettings('graphics');
    } else if (e.code === 'Enter' && (gameState === 'menu' || gameState === 'ended') && !menu.isSettingsOpen() && !menu.isOnlineModalOpen()) {
      startRace(false);
    }
  });
  window.addEventListener('keyup', e => setKey(e.code, false));

  document.getElementById('hud-cam-btn').addEventListener('click', () => {
    cameraMode = (cameraMode + 1) % 3;
    hud.showBanner(['GTA V OTS CAM', 'FAR CHASE CAM', 'FIRST-PERSON POV'][cameraMode], 0.9);
  });

  if (window.matchMedia('(pointer: coarse)').matches) {
    document.getElementById('touch-controls').style.display = 'flex';
  }
  document.querySelectorAll('.t-btn').forEach(btn => {
    const k = btn.dataset.key;
    const on = e => { e.preventDefault(); input[k] = true; btn.classList.add('active'); };
    const off = e => { e.preventDefault(); input[k] = false; btn.classList.remove('active'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('pointercancel', off);
  });

  window.addEventListener('resize', () => {
    engine.resize();
    water.resize();
  });

  // Finalize initial scene spawn + PRECOMPILE ALL SHADERS (including Nitro plumes & FP hands!) so pressing Nitro has ZERO freeze!
  menu.setLoadProgress(95, 'Compiling shaders for zero-freeze FPS...');
  spawnRace();
  for (const c of cars) {
    if (c.visual.nitroGroup) c.visual.nitroGroup.visible = true;
    if (c.visual.fpHandsGroup) c.visual.fpHandsGroup.visible = true;
    if (c.visual.fpForearmsGroup) c.visual.fpForearmsGroup.visible = true;
  }
  renderer.compile(scene, camera);
  for (const c of cars) {
    if (c.visual.nitroGroup) c.visual.nitroGroup.visible = false;
    if (c.visual.fpHandsGroup) c.visual.fpHandsGroup.visible = false;
    if (c.visual.fpForearmsGroup) c.visual.fpForearmsGroup.visible = false;
  }
  await nextFrame();
  menu.setLoadProgress(100, 'Ready');
  setTimeout(() => menu.hideLoadingScreen(), 240);

  // ---- Main Render & Simulation Loop ----
  let lastNow = performance.now();
  let fpsAccum = 0;
  let fpsFrames = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const rawDt = (now - lastNow) / 1000;
    const dt = Math.min(0.05, rawDt);
    lastNow = now;
    timeUniform.value = now * 0.001;

    fpsAccum += rawDt;
    fpsFrames++;
    if (fpsAccum >= 0.5) {
      hud.setFPS(Math.round(fpsFrames / fpsAccum));
      fpsAccum = 0;
      fpsFrames = 0;
    }

    // Adaptive quality monitor
    if (settings.sampleFrameTime(dt)) {
      engine.applySettings();
    }

    if (gameState === 'racing') {
      raceTime += dt;
      const physCtx = {
        input, cars,
        hazards: hazards.hazards,
        pickups: hazards.pickups,
        boostPads: hazards.boostPads,
        colliders: env.colliders,
        fallingRocks: hazards.fallingRocks,
        player,
        difficulty: settings.difficulty,
        vfx, audio,
        applyDamage,
        showBanner: hud.showBanner
      };
      for (const c of cars) {
        if (c.isRemote) continue;
        updateCarPhysics(c, dt, physCtx);
      }

      // Live P2P online sync: send local state & smoothly interpolate friend's car
      if (mp.connected && player) {
        const localNitro = input.nitro && player.nitro > 1 && player.fuel > 0.5;
        mp.sendLocalState(dt, player, localNitro);
      }
      if (remoteCar && mp.remoteState) {
        const st = mp.remoteState;
        const alpha = clamp(dt * 14, 0, 1);
        remoteCar.x += (st.x - remoteCar.x) * alpha;
        remoteCar.y += (st.y - remoteCar.y) * alpha;
        remoteCar.z += (st.z - remoteCar.z) * alpha;
        remoteCar.vx = st.vx; remoteCar.vz = st.vz;
        remoteCar.heading = wrapAngle(remoteCar.heading + wrapAngle(st.h - remoteCar.heading) * alpha);
        remoteCar.steerAngle = st.s;
        remoteCar.speed = st.sp;
        remoteCar.pitch = st.p;
        remoteCar.roll = st.r;
        remoteCar.hp = st.hp;
        remoteCar.u = st.u;
        remoteCar.lap = st.lap;
        remoteCar.progress = st.prog;
        remoteCar.alive = !!st.a;
        remoteCar.visual.root.visible = remoteCar.alive;
        remoteCar.visual.shadow.grp.visible = remoteCar.alive;
        syncCarVisual(remoteCar, dt, !!st.n, false, st.sp > 5 ? 1 : 0);
      }

      resolveCarCollisions(cars, vfx, audio, applyDamage, hud.showBanner, env.colliders, hazards.hazards, hazards.fallingRocks);
      hazards.update(dt, timeUniform.value, cars, player, applyDamage, hud.showBanner);
      checkWinConditions();

      if (player && player.alive) {
        const isNitro = input.nitro && player.nitro > 1 && player.fuel > 0.5;
        const isDrift = input.drift && player.speed > 10 && !player.airborne;
        audio.updateEngine(player.speed, input.gas ? 1 : 0, isNitro, isDrift, player.surface, true, timeUniform.value);
      }
      hud.update(dt, player, cars, raceTime, audio.currentGear);
    } else if (gameState === 'menu') {
      // Gently bob pickups & animate Dr. Doom's emerald cape in wind on live title screen!
      for (const p of hazards.pickups) {
        p.g.rotation.y = timeUniform.value * 1.8;
        p.g.position.y = p.baseY + Math.sin(timeUniform.value * 3.2 + p.x) * 0.16;
      }
      for (const c of cars) {
        if (c.visual.capeMesh) c.visual.capeMesh.rotation.x = Math.sin(timeUniform.value * 4.5) * 0.08;
      }
    }

    env.update(dt, timeUniform.value, cars);
    vfx.update(dt);
    water.updateWakes(cars);
    updateCamera(dt);

    damageFlash = Math.max(0, damageFlash - dt * 2.2);
    const nitroPost = (gameState === 'racing' && player && input.nitro && player.nitro > 1) ? 1.0 : 0.0;
    const speedNorm = (gameState === 'racing' && player) ? clamp(player.speed / 84, 0, 1) : 0.0;

    // Always force fresh planar reflection when airborne so water never stretches or flickers!
    const airborneForce = !!(player && player.airborne);
    water.renderPlanarReflection(renderer, scene, camera, camTarget, sky, env.vegHideList, airborneForce);
    engine.renderFrame(timeUniform.value, nitroPost, damageFlash, speedNorm);
  }

  requestAnimationFrame(tick);
}

bootstrap().catch(err => {
  console.error('WASTELAND RUN failed to initialize:', err);
  const status = document.getElementById('load-status');
  if (status) status.textContent = `Startup error: ${err.message}`;
});
