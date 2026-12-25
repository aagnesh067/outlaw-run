// =============================================================================
// WASTELAND RUN — Rock-Solid Race-Winning AI System
// Fixed tight hairpin lookahead (NEVER cuts across S-bends into cliff walls!),
// multi-lane avoidance using worldColliders + hazards, Boost Pad & Jerrycan
// targeting, smooth overtaking, and guaranteed loop-free wall recovery!
// =============================================================================
import { clamp, lerp, wrapAngle } from '../core/noise.js';
import {
  TRACK_WIDTH, RAMP_START, RAMP_PEAK, LAND_END,
  trackPos, nearestTrackInfo
} from '../world/track.js';

const CANDIDATE_LANES = [-8.2, -5.4, -2.7, 0, 2.7, 5.4, 8.2];

function wrapLoopDelta(fromU, toU) {
  let d = toU - fromU;
  if (d > 0.5) d -= 1.0;
  if (d < -0.5) d += 1.0;
  return d;
}

export function computeAIControl(car, cars, hazards, pickups, player, difficulty, dt, boostPads = []) {
  const diffMult = difficulty === 'outlaw' ? 1.08 : difficulty === 'rookie' ? 0.90 : 1.0;
  const curInfo = nearestTrackInfo(car.x, car.z, car.hintIdx);

  // Guaranteed loop-free recovery if stuck or wedged anywhere
  if (car.speed < 5.5 && !car.airborne) car.stuckTimer += dt;
  else car.stuckTimer = Math.max(0, car.stuckTimer - dt * 2.5);

  if (car.stuckTimer > 1.1) {
    car.reverseTimer = 0.55;
    car.stuckTimer = 0;
    // Gently re-aim nose toward track forward tangent after short reverse
    car.recoverSteer = curInfo.lat > 0 ? 0.9 : -0.9;
  }
  if (car.reverseTimer > 0) {
    car.reverseTimer -= dt;
    if (car.reverseTimer <= 0.05) {
      // Smoothly re-aim nose toward forward racing line so AI never loops!
      const fwdAng = Math.atan2(curInfo.tx, curInfo.tz);
      car.heading = wrapAngle(car.heading + wrapAngle(fwdAng - car.heading) * 0.85);
      car.angVel = 0;
      car.aiSmoothLat = 0;
    }
    return { gas: 0, brake: 1, steer: car.recoverSteer || 0.8, drift: false, nitro: false, spdMult: 1.0 };
  }

  // Strategic lane/combat updates every 0.45-0.9s (smooth human driving, zero jitter!)
  car.aiDecisionTimer -= dt;
  if (car.aiDecisionTimer <= 0) {
    car.aiDecisionTimer = 0.45 + Math.random() * 0.45;
    car.aiCommitRam = false;
    car.aiPreferredBias = (Math.random() - 0.5) * 4.5;

    const inJumpZone = car.u > RAMP_START - 0.045 && car.u < LAND_END + 0.025;
    if (!inJumpZone && player && player.alive) {
      const distP = Math.hypot(player.x - car.x, player.z - car.z);
      const duP = wrapLoopDelta(car.u, player.u);
      if (car.personality === 'enforcer' && distP < 18 && Math.abs(duP) < 0.02) {
        car.aiCommitRam = Math.random() < 0.58;
      } else if (car.personality === 'blocker' && duP < 0 && duP > -0.028) {
        car.aiCommitRam = true;
      }
    }
  }

  // TIGHT accurate lookahead along the actual winding 4.5km spline (never cuts across S-bends!)
  const lookDistU = 0.011 + clamp(car.speed / 120, 0, 0.008);
  const fAhead = trackPos((car.u + lookDistU) % 1, 0);
  const fFar = trackPos((car.u + lookDistU * 2.2) % 1, 0);

  let desiredLat = clamp(fAhead.optimalLat + (car.aiPreferredBias || 0), -7.6, 7.6);
  const inJumpZone = car.u > RAMP_START - 0.04 && car.u < LAND_END + 0.02;

  if (inJumpZone) {
    desiredLat = 0;
  } else {
    // Actively hit Speed Boost Pads!
    for (const bp of boostPads) {
      const du = wrapLoopDelta(car.u, bp.u ?? -1);
      if (du > 0.004 && du < 0.032) {
        desiredLat = clamp(bp.lat ?? 0, -7.8, 7.8);
        break;
      }
    }
    // Seek Jerrycans when fuel/nitro drops
    if (car.fuel < 55 || car.nitro < 35) {
      for (const p of pickups) {
        if (!p.active) continue;
        const du = wrapLoopDelta(car.u, p.u);
        if (du > 0.005 && du < 0.036) {
          desiredLat = clamp(p.lat, -7.6, 7.6);
          break;
        }
      }
    }
    // Tactical ram / block player if committed
    if (car.aiCommitRam && player && player.alive) {
      const pInfo = nearestTrackInfo(player.x, player.z, player.hintIdx);
      desiredLat = clamp(pInfo.lat, -7.6, 7.6);
    }

    // Score candidate lanes safely avoiding hazards & slower cars
    let bestLane = desiredLat;
    let bestScore = Infinity;
    for (const lane of CANDIDATE_LANES) {
      let cost = Math.abs(lane - desiredLat) * 1.1;
      for (const h of hazards) {
        const du = wrapLoopDelta(car.u, h.u);
        if (du > -0.002 && du < 0.034) {
          const latGap = Math.abs(lane - h.lat);
          if (latGap < h.radius + 2.8) {
            cost += (h.radius + 2.8 - latGap) * 32.0;
          }
        }
      }
      for (const other of cars) {
        if (other === car || !other.alive) continue;
        if (other.isPlayer && car.aiCommitRam) continue;
        const du = wrapLoopDelta(car.u, other.u);
        if (du > -0.002 && du < 0.025) {
          const oInfo = nearestTrackInfo(other.x, other.z, other.hintIdx);
          const latGap = Math.abs(lane - oInfo.lat);
          if (latGap < 4.0) cost += (4.0 - latGap) * 14.0;
        }
      }
      if (cost < bestScore) { bestScore = cost; bestLane = lane; }
    }
    desiredLat = bestLane;
  }

  if (car.aiSmoothLat === undefined) car.aiSmoothLat = desiredLat;
  car.aiSmoothLat = lerp(car.aiSmoothLat, desiredLat, clamp(dt * 3.8, 0, 1));

  // Pure pursuit steering onto tight road point
  const targetPt = trackPos((car.u + lookDistU) % 1, car.aiSmoothLat);
  const desiredHeading = Math.atan2(targetPt.x - car.x, targetPt.z - car.z);
  const headingErr = wrapAngle(desiredHeading - car.heading);

  // Pull firmly away from cliff & water walls (rx/rz points LEFT where steer > 0!)
  let wallCorrection = 0;
  if (curInfo.lat > TRACK_WIDTH * 0.40) wallCorrection = -0.48;
  else if (curInfo.lat < -TRACK_WIDTH * 0.40) wallCorrection = 0.48;

  const steer = clamp(headingErr * 2.55 + wallCorrection, -1, 1);

  // Corner braking profiler
  const sharp = Math.max(Math.abs(fAhead.curvature), Math.abs(fFar.curvature) * 0.85);
  const safeSpd = clamp(car.maxSpd * (1.08 - sharp * 0.65), 34, car.maxSpd * 1.12);
  const tooFast = car.speed > safeSpd + 4 && !inJumpZone;

  let gas = 1.0;
  let brake = 0.0;
  if (inJumpZone) { gas = 1.0; brake = 0.0; }
  else if (tooFast) { gas = 0.25; brake = clamp((car.speed - safeSpd) / 28, 0.2, 0.65); }
  else if (Math.abs(headingErr) > 0.95) { gas = 0.55; brake = 0.2; }

  const wantDrift = Math.abs(headingErr) > 0.58 && car.speed > 32 && !inJumpZone;

  // Balanced rubber-banding keeps a thrilling competitive 6-car pack!
  let spdMult = diffMult;
  if (player && player.alive) {
    const progGap = player.progress - car.progress;
    if (progGap > 0.025) spdMult *= clamp(1.0 + progGap * 0.72, 1.0, 1.22);
    else if (progGap < -0.08) spdMult *= 0.90;
  }

  const useNitro = car.nitro > 24 && Math.abs(headingErr) < 0.24 && (
    (car.u > RAMP_START - 0.03 && car.u < RAMP_PEAK) ||
    (player && player.progress > car.progress + 0.02)
  );

  return { gas, brake, steer, drift: wantDrift, nitro: useNitro, spdMult };
}
