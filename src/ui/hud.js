// =============================================================================
// WASTELAND RUN — In-Game AAA HUD, Speedometer, Standings Feed & Minimap
// =============================================================================
import { clamp } from '../core/noise.js';
import { TRACK_PTS, N_SAMPLES } from '../world/track.js';

const $ = id => document.getElementById(id);

export function createHUD() {
  const miniCtx = $('minimap').getContext('2d');
  let bannerTimer = 0;
  let dmgRingTimer = 0;
  let slowUpdateTimer = 0;
  let lastRivalHtml = '';

  // Initialize crisp tachometer tick marks
  (function initTicks() {
    const g = $('speedo-ticks');
    for (let i = 0; i <= 12; i++) {
      const ang = (-130 + (i / 12) * 260) * Math.PI / 180;
      const r1 = i % 2 === 0 ? 49 : 53;
      const r2 = 57;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', (70 + Math.sin(ang) * r1).toFixed(1));
      line.setAttribute('y1', (70 - Math.cos(ang) * r1).toFixed(1));
      line.setAttribute('x2', (70 + Math.sin(ang) * r2).toFixed(1));
      line.setAttribute('y2', (70 - Math.cos(ang) * r2).toFixed(1));
      if (i >= 10) line.setAttribute('stroke', '#ff4824');
      g.appendChild(line);
    }
  })();

  function setVisible(visible) {
    $('hud').classList.toggle('active', visible);
  }

  function showBanner(text, duration = 1.6) {
    const el = $('event-banner');
    el.textContent = text;
    el.classList.add('show');
    bannerTimer = duration;
  }

  function showDamageDirection(angleRad) {
    const el = $('damage-ring');
    const deg = (angleRad * 180) / Math.PI;
    el.style.transform = `translate(-50%, -50%) rotate(${deg.toFixed(1)}deg)`;
    el.classList.add('show');
    dmgRingTimer = 0.42;
  }

  function drawMinimap(cars) {
    const w = 140, h = 140;
    miniCtx.clearRect(0, 0, w, h);
    const scale = 0.096;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // Inner river oasis tint
    miniCtx.fillStyle = 'rgba(42, 92, 98, 0.34)';
    miniCtx.beginPath();
    for (let i = 0; i < N_SAMPLES; i += 4) {
      const p = TRACK_PTS[i];
      if (i === 0) miniCtx.moveTo(cx + p.x * scale, cy + p.z * scale);
      else miniCtx.lineTo(cx + p.x * scale, cy + p.z * scale);
    }
    miniCtx.closePath();
    miniCtx.fill();

    // Circuit ribbon
    miniCtx.strokeStyle = 'rgba(232, 218, 194, 0.78)';
    miniCtx.lineWidth = 4.2;
    miniCtx.stroke();

    // Start line tick
    const p0 = TRACK_PTS[0];
    miniCtx.strokeStyle = '#f09538';
    miniCtx.lineWidth = 2.5;
    miniCtx.beginPath();
    miniCtx.moveTo(cx + (p0.x - p0.rx * 12) * scale, cy + (p0.z - p0.rz * 12) * scale);
    miniCtx.lineTo(cx + (p0.x + p0.rx * 12) * scale, cy + (p0.z + p0.rz * 12) * scale);
    miniCtx.stroke();

    for (const c of cars) {
      if (!c.alive) continue;
      miniCtx.fillStyle = c.isPlayer ? '#ffd45e' : '#ff4d2e';
      miniCtx.beginPath();
      miniCtx.arc(cx + c.x * scale, cy + c.z * scale, c.isPlayer ? 4.4 : 2.9, 0, Math.PI * 2);
      miniCtx.fill();
      if (c.isPlayer) {
        miniCtx.strokeStyle = '#140f0a';
        miniCtx.lineWidth = 1.2;
        miniCtx.stroke();
      }
    }
  }

  function update(dt, player, cars, raceTime, gear) {
    if (!player) return;

    const mph = Math.round(player.speed * 2.08);
    $('speedo-num').textContent = mph;
    const norm = clamp(mph / 185, 0, 1);
    $('speedo-needle').setAttribute('transform', `rotate(${-130 + norm * 260} 70 70)`);
    $('speedo-arc').setAttribute('stroke-dashoffset', (260 * (1 - norm)).toFixed(1));
    $('gear-badge').textContent = `G${gear}`;
    $('surface-badge').textContent = (player.surface || 'hardpack').toUpperCase();

    $('lap-val').textContent = `${clamp(player.lap + 1, 1, 3)}/3`;
    const mins = String(Math.floor(raceTime / 60)).padStart(2, '0');
    const secs = (raceTime % 60).toFixed(1).padStart(4, '0');
    $('hud-timer').textContent = `${mins}:${secs}`;

    // Throttle heavy DOM leaderboard & minimap canvas redraws to ~12Hz for buttery FPS
    slowUpdateTimer -= dt;
    if (slowUpdateTimer <= 0) {
      slowUpdateTimer = 0.082;
      const aliveRivals = cars.filter(c => !c.isPlayer && c.alive).length;
      $('hud-rivals-count').textContent = `${aliveRivals}/5`;

      const ranked = [...cars].sort((a, b) => {
        if (a.alive !== b.alive) return a.alive ? -1 : 1;
        return b.progress - a.progress;
      });
      const pos = ranked.indexOf(player) + 1;
      $('hud-pos').innerHTML = `${pos || '-'}<span>/6</span>`;

      const html = ranked.map((c, idx) => {
        const hpPct = Math.round(clamp(c.hp, 0, 100));
        return `<div class="rival-row ${c.isPlayer ? 'is-player' : ''} ${c.alive ? '' : 'wrecked'}">
          <span>${idx + 1}. ${c.name}</span>
          <span class="rival-hp-bar"><i style="width:${hpPct}%;background:${c.isPlayer ? '#f09538' : '#e24424'}"></i></span>
        </div>`;
      }).join('');
      if (html !== lastRivalHtml) {
        $('rival-feed').innerHTML = html;
        lastRivalHtml = html;
      }
      drawMinimap(cars);
    }

    const fuelP = Math.round(player.fuel);
    const hpP = Math.round(player.hp);
    const nitP = Math.round(player.nitro);
    $('fuel-pct').textContent = `${fuelP}%`;
    $('hp-pct').textContent = `${hpP}%`;
    $('nitro-pct').textContent = `${nitP}%`;
    $('fuel-fill').style.width = `${fuelP}%`;
    $('hp-fill').style.width = `${hpP}%`;
    $('nitro-fill').style.width = `${nitP}%`;
    $('fuel-row').classList.toggle('low-warn', fuelP < 20);
    $('hp-row').classList.toggle('low-warn', hpP < 25);

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) $('event-banner').classList.remove('show');
    }
    if (dmgRingTimer > 0) {
      dmgRingTimer -= dt;
      if (dmgRingTimer <= 0) $('damage-ring').classList.remove('show');
    }
  }

  function setFPS(fps) {
    const el = $('hud-fps');
    if (el) el.textContent = `${fps}`;
  }

  return { setVisible, showBanner, showDamageDirection, setFPS, update };
}
