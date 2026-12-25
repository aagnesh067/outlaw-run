// =============================================================================
// WASTELAND RUN — 4-Wheel Articulated Suspension Physics & Vehicular Combat
// Weight transfer, surface grip curves, angular yaw momentum, mass-weighted
// collisions, chasm jump physics, active brake lights & progressive damage FX
// =============================================================================
import * as THREE from 'three';
import { clamp, lerp, wrapAngle } from '../core/noise.js';
import {
  TRACK_WIDTH, WATER_Y, RAMP_START, RAMP_PEAK, GAP_START, GAP_END,
  nearestTrackInfo, trackPos, roadElevation, terrainHeight, getSurfaceType
} from '../world/track.js';
import { computeAIControl } from './ai.js';

const _steerAxisY = new THREE.Vector3(0, 1, 0);
const _steerDeltaQ = new THREE.Quaternion();
const _armUp = new THREE.Vector3(0, 1, 0);
const _wristW = new THREE.Vector3();
const _wristL = new THREE.Vector3();
const _armDir = new THREE.Vector3();

const SURFACE_PARAMS = {
  hardpack: { grip: 9.6, drag: 0.42, dustColor: 0xcab088, isWater: false },
  sand:     { grip: 6.2, drag: 0.92, dustColor: 0xd9bf96, isWater: false },
  rock:     { grip: 7.4, drag: 0.68, dustColor: 0xb99d7a, isWater: false },
  steel:    { grip: 10.4, drag: 0.34, dustColor: 0x9b8e7e, isWater: false },
  water:    { grip: 4.8, drag: 1.05, dustColor: 0xeef7fc, isWater: true }
};

// Bulletproof solid positional push-out + velocity impulse reflection.
// Runs inside EVERY sub-step AND AGAIN after car-vs-car separation!
// ZERO cooldown bypasses — solid obstacles can NEVER be ghosted through!
export function enforceSolidBoundaries(car, colliders, hazards, fallingRocks, vfx, audio, emitFx = false) {
  if (!car.alive) return;
  const carR = car.type === 'rig' ? 2.0 : 1.82;

  const pushCircle = (cx, cz, radius, rest, emitLabel) => {
    // 2-circle bumper capsule (front nose +1.25m & rear tail -1.25m) so neither bumper clips!
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    for (const off of [0, 1.25, -1.25]) {
      const px = car.x + fx * off;
      const pz = car.z + fz * off;
      const localR = off === 0 ? carR : 1.18;
      const dx = px - cx;
      const dz = pz - cz;
      const minDist = radius + localR;
      const d2 = dx * dx + dz * dz;
      if (d2 >= minDist * minDist) continue;

      let nx, nz;
      if (d2 < 0.0001) {
        nx = -fx; nz = -fz;
      } else {
        const d = Math.sqrt(d2);
        nx = dx / d; nz = dz / d;
      }
      const pushDist = minDist - Math.sqrt(Math.max(d2, 0.0001)) + 0.04;
      car.x += nx * pushDist;
      car.z += nz * pushDist;

      const vn = car.vx * nx + car.vz * nz;
      if (vn < 0) {
        const j = -(1 + rest) * vn;
        car.vx += j * nx;
        car.vz += j * nz;
        const impactMag = Math.abs(vn);
        car.angVel += ((car.vx * nz - car.vz * nx) * 0.022) * clamp(impactMag / 16, 0.15, 1.3);
        car.pitchVel += clamp(impactMag * 0.030, 0, 0.50);
        if (emitFx && impactMag > 6.5) {
          vfx.spawnSparks(cx + nx * radius, car.y + 0.85, cz + nz * radius, 8);
          vfx.spawnDust(cx + nx * radius, car.y + 0.45, cz + nz * radius, nx * 2, nz * 2, 2.0, false, 0xd8be94);
          if (car.isPlayer) audio.crash(clamp(impactMag / 25, 0.3, 1.0), { x: cx, y: car.y, z: cz });
        }
      }
    }
    void emitLabel;
  };

  for (let pass = 0; pass < 2; pass++) {
    // 1. World static solid colliders (boulders, arches, poles, tire stacks, gantries, wrecks, towers, outposts)
    if (colliders) {
      for (let i = 0; i < colliders.length; i++) {
        const col = colliders[i];
        pushCircle(col.x, col.z, col.radius, col.bounce ?? 0.42, col.type);
      }
    }

    // 2. Permanent solid track hazards (burning barrels & rock piles — NEVER skipped during damage cooldown!)
    if (hazards && !car.airborne) {
      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i];
        if (h.type === 'barrel' || h.type === 'rock') {
          pushCircle(h.x, h.z, h.solidRadius || (h.type === 'barrel' ? 1.25 : 2.1), 0.38, h.type);
        }
      }
    }

    // 3. Permanent solid falling canyon rocks
    if (fallingRocks) {
      for (let i = 0; i < fallingRocks.length; i++) {
        const fr = fallingRocks[i];
        if (Math.abs(car.y - fr.y) < 3.2) {
          pushCircle(fr.x, fr.z, fr.r * 0.95, 0.45, 'rockslide');
        }
      }
    }

    // 4. Hard mountainside & shoreline guardrails (9m+ flat buffer before cliff starts — IMPOSSIBLE to clip!)
    const info = nearestTrackInfo(car.x, car.z, car.hintIdx);
    car.hintIdx = info.idx;
    const maxOuter = TRACK_WIDTH * 0.49;
    const maxInner = -TRACK_WIDTH * 0.49;
    if (info.lat > maxOuter) {
      car.x -= info.rx * (info.lat - maxOuter + 0.02);
      car.z -= info.rz * (info.lat - maxOuter + 0.02);
      const vn = car.vx * info.rx + car.vz * info.rz;
      if (vn > 0) {
        const vt = car.vx * info.tx + car.vz * info.tz;
        car.vx = info.tx * vt * 0.88 - info.rx * Math.max(2.2, vn * 0.38);
        car.vz = info.tz * vt * 0.88 - info.rz * Math.max(2.2, vn * 0.38);
        if (emitFx && car.speed > 12) vfx.spawnSparks(car.x, car.y + 0.72, car.z, 5);
      }
    } else if (info.lat < maxInner) {
      car.x -= info.rx * (info.lat - maxInner - 0.02);
      car.z -= info.rz * (info.lat - maxInner - 0.02);
      const vn = car.vx * info.rx + car.vz * info.rz;
      if (vn < 0) {
        const vt = car.vx * info.tx + car.vz * info.tz;
        car.vx = info.tx * vt * 0.88 + info.rx * Math.max(2.2, -vn * 0.38);
        car.vz = info.tz * vt * 0.88 + info.rz * Math.max(2.2, -vn * 0.38);
      }
    }
  }
}

export function sampleGroundY(x, z, hintIdx = -1) {
  const info = nearestTrackInfo(x, z, hintIdx);
  const onTrack = Math.abs(info.lat) < TRACK_WIDTH * 0.56;
  const rElev = onTrack ? roadElevation(info.u) : null;
  const tH = terrainHeight(x, z);
  // NEVER return a height lower than the actual rendered terrain surface!
  if (rElev !== null) return Math.max(rElev, tH);
  return tH;
}

export function resetCarToTrack(car) {
  if (!car.alive) return;
  const info = nearestTrackInfo(car.x, car.z, car.hintIdx);
  let safeU = info.u;
  if (safeU >= GAP_START - 0.006 && safeU <= GAP_END + 0.012) safeU = RAMP_START - 0.018;
  const p = trackPos(safeU, 0);
  const elev = roadElevation(safeU) || 0.32;
  car.x = p.x; car.z = p.z; car.y = elev + 0.42;
  car.vx = 0; car.vy = 0; car.vz = 0;
  car.speed = 0;
  car.angVel = 0;
  car.heading = Math.atan2(p.tx, p.tz);
  car.airborne = false;
  car.pitch = 0; car.roll = 0;
  car.pitchVel = 0; car.rollVel = 0;
  car.stuckTimer = 0; car.reverseTimer = 0;
}

export function updateCarPhysics(car, dt, ctx) {
  if (!car.alive) return;
  const { input, input2, cars, hazards, pickups, boostPads = [], colliders = [], fallingRocks = [], player, difficulty, vfx, audio, applyDamage, showBanner } = ctx;

  // Passive repair regeneration so racers don't all get knocked out early in lap 1!
  car.lastHitAgo = (car.lastHitAgo || 10) + dt;
  if (car.lastHitAgo > 5.0 && car.hp < 100) {
    car.hp = Math.min(100, car.hp + (car.isDoom ? 2.4 : 1.4) * dt);
  }

  let ctrl;
  if (car.isPlayer) {
    ctrl = {
      gas: input.gas ? 1 : 0,
      brake: input.brake ? 1 : 0,
      steer: (input.left ? 1 : 0) - (input.right ? 1 : 0),
      drift: input.drift,
      nitro: input.nitro,
      spdMult: 1.0
    };
  } else if (car.isPlayer2 && input2) {
    ctrl = {
      gas: input2.gas ? 1 : 0,
      brake: input2.brake ? 1 : 0,
      steer: (input2.left ? 1 : 0) - (input2.right ? 1 : 0),
      drift: input2.drift,
      nitro: input2.nitro,
      spdMult: 1.0
    };
  } else {
    ctrl = computeAIControl(car, cars, hazards, pickups, player, difficulty, dt, boostPads);
  }

  const fx = Math.sin(car.heading);
  const fz = Math.cos(car.heading);
  const rx = fz;
  const rz = -fx;

  let vFwd = car.vx * fx + car.vz * fz;
  let vLat = car.vx * rx + car.vz * rz;

  const isNitro = ctrl.nitro && car.nitro > 0.5 && car.fuel > 0.5;
  if (isNitro) car.nitro = Math.max(0, car.nitro - 27 * dt);
  else car.nitro = Math.min(100, car.nitro + 2.8 * dt);

  const fuelBurn = (0.80 + Math.abs(vFwd) * 0.028 + (isNitro ? 1.45 : 0)) * dt;
  car.fuel = Math.max(0, car.fuel - (car.isPlayer ? fuelBurn : fuelBurn * 0.30));
  if (!car.isPlayer && car.fuel < 15) car.fuel = 48;

  const emptyMult = car.fuel <= 0.1 ? 0.25 : 1.0;
  const surface = getSurfaceType(car.x, car.y, car.z, car.hintIdx);
  const sp = SURFACE_PARAMS[surface] || SURFACE_PARAMS.hardpack;
  car.surface = surface;

  // Longitudinal throttle / brake with realistic weight transfer feel
  const maxSpd = (car.maxSpd * (ctrl.spdMult || 1.0) + (isNitro ? 28 : 0)) * emptyMult;
  const accel = (car.accelForce * (ctrl.spdMult || 1.0) + (isNitro ? 36 : 0)) * emptyMult;

  let longAccel = 0;
  if (ctrl.gas > 0 && !car.airborne) {
    longAccel += accel * ctrl.gas;
    vFwd += accel * ctrl.gas * dt;
  }
  const isBraking = ctrl.brake > 0 && vFwd > 2;
  if (ctrl.brake > 0 && !car.airborne) {
    const bPower = vFwd > 2 ? car.brakeForce : 24;
    longAccel -= bPower * ctrl.brake;
    vFwd -= bPower * ctrl.brake * dt;
  }

  // Rolling drag & aerodynamic drag
  const aeroDrag = 0.0042 * Math.abs(vFwd);
  const drag = (car.airborne ? 0.08 : sp.drag + (ctrl.drift ? 0.30 : 0)) + aeroDrag;
  vFwd *= Math.max(0, 1 - drag * dt);
  vFwd = clamp(vFwd, -20, maxSpd);

  // Steering response + angular yaw inertia (smooth drift initiation & physical spinouts!)
  const speedRatio = clamp(Math.abs(vFwd) / 14, 0, 1);
  const targetYawRate = car.airborne
    ? ctrl.steer * 0.45
    : ctrl.steer * (ctrl.drift ? 2.85 : 2.15) * car.handling * (vFwd >= -0.5 ? 1 : -1) * speedRatio;
  car.angVel = lerp(car.angVel, targetYawRate, clamp(dt * (ctrl.drift ? 6.5 : 10.5), 0, 1));
  car.heading = wrapAngle(car.heading + car.angVel * dt);
  car.steerAngle = lerp(car.steerAngle, ctrl.steer * 0.46, clamp(dt * 12, 0, 1));

  // Lateral tire slip grip
  const grip = car.airborne ? 0.12 : (ctrl.drift ? sp.grip * 0.24 : sp.grip);
  vLat *= Math.max(0, 1 - grip * dt);

  const nfx = Math.sin(car.heading);
  const nfz = Math.cos(car.heading);
  const nrx = nfz;
  const nrz = -nfx;
  car.vx = nfx * vFwd + nrx * vLat;
  car.vz = nfz * vFwd + nrz * vLat;

  // Swept 3-sub-step integration + permanent solid collision resolution (ZERO tunneling or ghosting!)
  const subSteps = 3;
  const subDt = dt / subSteps;
  for (let s = 0; s < subSteps; s++) {
    car.x += car.vx * subDt;
    car.z += car.vz * subDt;
    enforceSolidBoundaries(car, colliders, hazards, fallingRocks, vfx, audio, s === 0);
  }
  car.speed = Math.hypot(car.vx, car.vz);
  const info = nearestTrackInfo(car.x, car.z, car.hintIdx);
  car.hintIdx = info.idx;

  // Soft auto-unstuck recovery if player is pinned near zero speed while pressing gas
  if (car.isPlayer && ctrl.gas > 0 && car.speed < 2.2 && !car.airborne) {
    car.stuckTimer = (car.stuckTimer || 0) + dt;
    if (car.stuckTimer > 1.5) {
      resetCarToTrack(car);
      showBanner('BACK ON TRACK', 0.9);
    }
  } else if (car.isPlayer) {
    car.stuckTimer = 0;
  }

  // Vertical terrain & canyon chasm jump physics (4-corner clamp guarantees ZERO chassis sinking!)
  const onTrackWidth = Math.abs(info.lat) < TRACK_WIDTH * 0.56;
  const rElev = onTrackWidth ? roadElevation(info.u) : null;
  const centerTerr = terrainHeight(car.x, car.z);
  const cH = (rElev !== null) ? Math.max(rElev, centerTerr) : centerTerr;
  const hF = Math.max(rElev ?? -99, terrainHeight(car.x + nfx * 1.9, car.z + nfz * 1.9));
  const hB = Math.max(rElev ?? -99, terrainHeight(car.x - nfx * 1.9, car.z - nfz * 1.9));
  const hL = Math.max(rElev ?? -99, terrainHeight(car.x + nrx * 1.0, car.z + nrz * 1.0));
  const hR = Math.max(rElev ?? -99, terrainHeight(car.x - nrx * 1.0, car.z - nrz * 1.0));
  const groundY = (rElev === null)
    ? centerTerr
    : Math.max(cH, (hF + hB + hL + hR) * 0.25, Math.max(hF, hB, hL, hR) - 0.14);

  if (car.airborne || car.y > groundY + 0.38) {
    car.airborne = true;
    car.vy -= 26.5 * dt;
    car.y += car.vy * dt;
    if (car.y <= groundY) {
      // Heavy landing compression & impact damage on brutal drops
      const impactV = -car.vy;
      if (impactV > 12) {
        car.pitchVel += clamp(impactV * 0.04, 0, 0.9);
        vfx.spawnDust(car.x, groundY + 0.3, car.z, 0, 0, 3.6, surface === 'water', sp.dustColor);
        if (car.isPlayer) audio.crash(clamp(impactV / 26, 0.3, 0.95));
      }
      if (impactV > 22) {
        applyDamage(car, Math.min(26, (impactV - 18) * 1.45), null, null);
      }
      car.y = groundY;
      car.vy = 0;
      car.airborne = false;
    }
  } else {
    const prevY = car.y;
    car.y = groundY;
    const slopeVy = (car.y - prevY) / Math.max(dt, 0.001);
    if (onTrackWidth && info.u > RAMP_PEAK - 0.009 && info.u < GAP_START + 0.005 && vFwd > 18) {
      car.airborne = true;
      car.vy = Math.max(14.5, slopeVy * 0.76 + vFwd * 0.26);
      if (car.isPlayer) showBanner('CANYON JUMP!', 1.25);
    } else {
      car.vy = 0;
    }
  }

  // No underwater submarine driving! Splash & rescue cleanly back to dry road (zero early knockouts!)
  if (car.y < WATER_Y + 0.12 && !car.airborne) {
    vfx.spawnDust(car.x, WATER_Y + 0.6, car.z, 0, 0, 4.5, true);
    resetCarToTrack(car);
    if (car.isPlayer) showBanner('SPLASHED! RESCUED TO ROAD', 1.2);
  }

  // Chasm fall reset
  if (car.y < -14) {
    applyDamage(car, 26, null, null);
    if (car.alive) {
      resetCarToTrack(car);
      if (car.isPlayer) showBanner('CHASM FALL! RESETTING...', 1.5);
    }
  }

  // Lap progression
  car.prevU = car.u;
  car.u = info.u;
  if (car.u > 0.36 && car.u < 0.68) car.checkpointHalf = true;
  if (car.prevU > 0.85 && car.u < 0.15 && car.checkpointHalf) {
    car.lap++;
    car.checkpointHalf = false;
    if (car.isPlayer && car.lap < 3) showBanner(`LAP ${car.lap + 1} / 3`, 1.8);
  }
  if (car.lap === 0 && !car.checkpointHalf && car.u > 0.80) {
    car.progress = car.u - 1.0;
  } else {
    car.progress = car.lap + car.u;
  }

  // Dynamic spring-damped pitch (weight transfer) & roll (cornering lean)
  const targetPitch = car.airborne
    ? clamp(-car.vy * 0.025, -0.38, 0.32)
    : clamp(-longAccel * 0.0022 + ((rElev !== null && info.u >= RAMP_START && info.u <= RAMP_PEAK) ? -0.22 : 0), -0.26, 0.12);
  const targetRoll = clamp(-vLat * 0.018 + ctrl.steer * (ctrl.drift ? 0.14 : 0.065), -0.22, 0.22);

  car.pitchVel = (car.pitchVel + (targetPitch - car.pitch) * 62 * dt) * Math.exp(-9.5 * dt);
  car.rollVel = (car.rollVel + (targetRoll - car.roll) * 62 * dt) * Math.exp(-9.5 * dt);
  car.pitch += car.pitchVel * dt;
  car.roll += car.rollVel * dt;
  car.wheelSpin += vFwd * dt * 1.72;

  // Tire dust / water splash spray / skidmarks
  car.dustTimer -= dt;
  const hardSlide = (ctrl.drift || Math.abs(vLat) > 6.5 || isBraking) && car.speed > 10;
  if (!car.airborne && car.speed > 6 && car.dustTimer <= 0) {
    car.dustTimer = (hardSlide || sp.isWater) ? 0.04 : 0.095;
    const rearX = car.x - nfx * 2.05;
    const rearZ = car.z - nfz * 2.05;
    vfx.spawnDust(
      rearX + (Math.random() - 0.5) * 1.5,
      car.y + 0.34,
      rearZ + (Math.random() - 0.5) * 1.5,
      -car.vx * 0.15, -car.vz * 0.15,
      sp.isWater ? 2.8 : (hardSlide ? 3.4 : 2.1),
      sp.isWater,
      sp.dustColor
    );
    if (hardSlide && !sp.isWater && surface !== 'water') {
      vfx.addSkidMark(rearX + nrx * 1.12, car.y, rearZ + nrz * 1.12, car.heading);
      vfx.addSkidMark(rearX - nrx * 1.12, car.y, rearZ - nrz * 1.12, car.heading);
    }
  }

  // Progressive visual damage smoke/fire when armor is low!
  car.smokeTimer -= dt;
  if (car.hp < 65 && car.smokeTimer <= 0) {
    car.smokeTimer = car.hp < 30 ? 0.07 : 0.16;
    const hoodX = car.x + nfx * 1.45;
    const hoodZ = car.z + nfz * 1.45;
    vfx.spawnSmoke(hoodX, car.y + 1.35, hoodZ, car.hp < 30 ? 2.1 : 1.5, car.hp < 42);
    if (car.hp < 28 && Math.random() < 0.45) {
      vfx.spawnSparks(hoodX, car.y + 1.4, hoodZ, 2);
    }
  }

  // Guaranteed hard ground clamp so NO corner of the car can ever clip below road or hillside terrain!
  if (!car.airborne) {
    if (car.y < groundY) car.y = groundY;
  }

  syncCarVisual(car, dt, isNitro, isBraking, ctrl.gas);
}

export function syncCarVisual(car, dt, isNitro, isBraking = false, throttle = 0) {
  const v = car.visual;
  v.root.position.set(car.x, car.y, car.z);
  v.root.rotation.set(0, car.heading, 0);
  v.bodyGroup.rotation.set(car.pitch, 0, car.roll);

  // Subtle damage hood tilt & vibration
  if (v.hoodMesh) {
    const dmgFrac = clamp(1 - car.hp / 100, 0, 1);
    const vib = dmgFrac > 0.45 ? Math.sin(performance.now() * 0.045) * 0.025 * dmgFrac : 0;
    v.hoodMesh.rotation.x = 0.085 - dmgFrac * 0.16 + vib;
    v.hoodMesh.rotation.z = dmgFrac * 0.07;
  }

  // Per-wheel articulated vertical suspension (works seamlessly on BOTH real GLB wheels & procedural!)
  const sinH = Math.sin(car.heading);
  const cosH = Math.cos(car.heading);
  for (const w of v.wheels) {
    if (w.directNode) {
      w.directNode.rotation.order = 'YXZ';
      if (w.isFront) w.directNode.rotation.y = (w.baseRotY || 0) + car.steerAngle;
      w.directNode.rotation.x = (w.baseRotX || 0) + car.wheelSpin * (w.wheelSpinSign || -1);
    } else {
      if (w.isFront) w.steerGrp.rotation.y = car.steerAngle;
      w.spinGrp.rotation.x = car.wheelSpin;
      if (!car.airborne) {
        const worldWx = car.x + w.wx * cosH + w.wz * sinH;
        const worldWz = car.z - w.wx * sinH + w.wz * cosH;
        const localGround = sampleGroundY(worldWx, worldWz, car.hintIdx);
        const offset = clamp(localGround - car.y, -0.28, 0.30);
        w.suspGrp.position.y = lerp(w.suspGrp.position.y, w.restY + offset, clamp(dt * 18, 0, 1));
      } else {
        w.suspGrp.position.y = lerp(w.suspGrp.position.y, w.restY - 0.18, clamp(dt * 10, 0, 1));
      }
    }
  }

  // Rotate real 3D GLB steering wheel (+ attached first-person hands/gauntlets & live IK forearms!)
  if (v.steeringWheel && v.steerBaseQuat) {
    _steerDeltaQ.setFromAxisAngle(_steerAxisY, car.steerAngle * 1.55);
    v.steeringWheel.quaternion.copy(v.steerBaseQuat).multiply(_steerDeltaQ);
    if (v.fpForearmsGroup && v.fpForearmsGroup.visible && v.fpWristMarkers && v.fpArms) {
      v.steeringWheel.updateWorldMatrix(true, true);
      for (let i = 0; i < 2; i++) {
        const marker = v.fpWristMarkers[i];
        const arm = v.fpArms[i];
        marker.getWorldPosition(_wristW);
        _wristL.copy(_wristW);
        v.bodyGroup.worldToLocal(_wristL);
        _armDir.subVectors(_wristL, arm.anchor);
        const len = Math.max(0.05, _armDir.length());
        arm.mesh.position.copy(arm.anchor).addScaledVector(_armDir, 0.5);
        arm.mesh.scale.set(1, len, 1);
        arm.mesh.quaternion.setFromUnitVectors(_armUp, _armDir.normalize());
      }
    }
  }

  // Rotate 3D driver helmet into corners & flutter Dr. Doom's emerald cape in wind!
  if (v.headPivot) {
    v.headPivot.rotation.y = lerp(v.headPivot.rotation.y, car.steerAngle * 0.85, clamp(dt * 10, 0, 1));
  }
  if (v.capeMesh) {
    const fl = Math.sin(performance.now() * 0.016) * (0.04 + clamp(car.speed / 70, 0, 1) * 0.16);
    v.capeMesh.rotation.x = fl;
    v.capeMesh.rotation.z = -car.steerAngle * 0.25;
  }

  // Spinning supercharger belt pulleys
  if (v.pulleys && v.pulleys.length) {
    const pSpin = (6.0 + car.speed * 0.62 + throttle * 6) * dt;
    for (const p of v.pulleys) p.rotation.y += pSpin;
  }

  // Active brake lamp brightness
  if (v.brakeMats && v.brakeMats.length) {
    const bi = isBraking ? 6.5 : 2.1;
    for (const bm of v.brakeMats) bm.emissiveIntensity = bi;
  }

  // Nitro exhaust plumes & dynamic glowing surface light
  v.nitroGroup.visible = isNitro;
  if (isNitro) {
    const pulse = 0.85 + Math.random() * 0.50;
    for (const fl of v.flames) {
      if (!fl.isSprite) fl.scale.z = pulse;
    }
    if (v.nitroLight) v.nitroLight.intensity = 5.2 + Math.random() * 2.8;
  } else if (v.nitroLight) {
    v.nitroLight.intensity = 0;
  }

  // Grounded contact ambient occlusion shadow beneath chassis
  const groundH = Math.max(WATER_Y + 0.03, terrainHeight(car.x, car.z));
  const alt = Math.max(0, car.y - groundH);
  const fade = clamp(1.0 - alt * 0.075, 0.14, 1.0);
  v.shadow.grp.position.set(car.x, groundH + 0.02, car.z);
  v.shadow.grp.rotation.set(0, car.heading, 0);
  const grow = 1.0 + alt * 0.06;
  v.shadow.grp.scale.set(grow, 1, grow);
  v.shadow.mat.opacity = v.shadow.baseOp * fade;
}

// Mass-weighted vehicular combat collisions with FULL solid separation & post-reclamp!
export function resolveCarCollisions(cars, vfx, audio, applyDamage, showBanner, colliders = [], hazards = [], fallingRocks = []) {
  for (let i = 0; i < cars.length; i++) {
    const a = cars[i]; if (!a.alive) continue;
    for (let j = i + 1; j < cars.length; j++) {
      const b = cars[j]; if (!b.alive) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = (a.type === 'rig' || b.type === 'rig') ? 4.05 : 3.70;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        const totalMass = a.mass + b.mass;
        const aShare = b.mass / totalMass;
        const bShare = a.mass / totalMass;
        // Full 104% solid separation so cars NEVER interpenetrate or ghost through each other!
        const overlap = (minDist - dist) * 1.04;
        a.x -= nx * overlap * aShare; a.z -= nz * overlap * aShare;
        b.x += nx * overlap * bShare; b.z += nz * overlap * bShare;

        const rvx = a.vx - b.vx;
        const rvz = a.vz - b.vz;
        const relSpeed = rvx * nx + rvz * nz;
        if (relSpeed > 0) {
          const restitution = 0.45;
          const imp = (1 + restitution) * relSpeed;
          a.vx -= nx * imp * aShare; a.vz -= nz * imp * aShare;
          b.vx += nx * imp * bShare; b.vz += nz * imp * bShare;

          // Physical PIT-maneuver rotational spin torque
          a.angVel += ((Math.random() - 0.5) * 0.6 + (rvx * nz - rvz * nx) * 0.035) * aShare;
          b.angVel -= ((Math.random() - 0.5) * 0.6 + (rvx * nz - rvz * nx) * 0.035) * bShare;

          if (relSpeed > 4.2) {
            const aFwdDot = Math.sin(a.heading) * nx + Math.cos(a.heading) * nz;
            const bFwdDot = -(Math.sin(b.heading) * nx + Math.cos(b.heading) * nz);
            const massRatioA = clamp(a.mass / b.mass, 0.72, 1.55);
            const massRatioB = clamp(b.mass / a.mass, 0.72, 1.55);

            // Balanced combat durability so full 6-car pack battles all 3 laps!
            const dmgToB = relSpeed * 0.24 * massRatioA * (1 + a.spikes * 0.14) * (aFwdDot > 0.35 ? 1.40 : 0.80) / b.armorMult;
            const dmgToA = relSpeed * 0.24 * massRatioB * (1 + b.spikes * 0.14) * (bFwdDot > 0.35 ? 1.40 : 0.80) / a.armorMult;

            applyDamage(b, dmgToB, a, { x: a.x, z: a.z });
            applyDamage(a, dmgToA, b, { x: b.x, z: b.z });
            const mx = (a.x + b.x) * 0.5;
            const mz = (a.z + b.z) * 0.5;
            vfx.spawnSparks(mx, Math.max(a.y, b.y) + 1.0, mz, 16);

            if (a.isPlayer || b.isPlayer) {
              audio.crash(clamp(relSpeed / 24, 0.35, 1.25), { x: mx, y: a.y, z: mz });
              if (a.isPlayer && dmgToB > 16) showBanner(`RAM HIT! -${Math.round(dmgToB)} ARMOR`, 0.95);
              if (b.isPlayer && dmgToA > 16) showBanner(`SLAMMED BY ${a.name}! -${Math.round(dmgToA)}`, 0.95);
            }
          }
        }
        // Re-clamp BOTH cars against walls, boulders, barrels & poles so car-vs-car hits NEVER shove through walls!
        const axBefore = a.x, azBefore = a.z;
        const bxBefore = b.x, bzBefore = b.z;
        enforceSolidBoundaries(a, colliders, hazards, fallingRocks, vfx, audio, false);
        enforceSolidBoundaries(b, colliders, hazards, fallingRocks, vfx, audio, false);
        // If a wall pushed one car back toward the other, push the free car outward so they NEVER overlap!
        const d2x = b.x - a.x, d2z = b.z - a.z;
        const dist2 = Math.hypot(d2x, d2z);
        if (dist2 > 0.001 && dist2 < minDist) {
          const push = minDist - dist2 + 0.04;
          const nnx = d2x / dist2, nnz = d2z / dist2;
          const aMoved = Math.hypot(a.x - axBefore, a.z - azBefore) > 0.01;
          const bMoved = Math.hypot(b.x - bxBefore, b.z - bzBefore) > 0.01;
          if (bMoved && !aMoved) { a.x -= nnx * push; a.z -= nnz * push; }
          else if (aMoved && !bMoved) { b.x += nnx * push; b.z += nnz * push; }
          else { a.x -= nnx * push * 0.5; a.z -= nnz * push * 0.5; b.x += nnx * push * 0.5; b.z += nnz * push * 0.5; }
        }
      }
    }
  }
}
