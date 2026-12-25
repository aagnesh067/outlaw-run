// =============================================================================
// WASTELAND RUN — Main Menu, Loading Screen, Settings Modal & MP3 Slot Wiring
// =============================================================================
const $ = id => document.getElementById(id);

export function createMenuUI(settings, audio, callbacks) {
  // ---- Loading screen progress ----
  function setLoadProgress(pct, msg) {
    $('load-bar-fill').style.width = `${Math.round(pct)}%`;
    $('load-status').textContent = msg;
  }
  function hideLoadingScreen() {
    $('loading-screen').classList.add('hidden');
  }

  // Optional custom audio slots (dock removed from start screen per user request; still accessible inside Settings -> Audio)
  audio.onSlotUpdate = (slot, filename, loaded) => {
    const slotEl = $(`slot-${slot}`);
    const nameEl = $(`name-${slot}`);
    const badgeEl = $(`badge-${slot}`);
    if (slotEl) slotEl.classList.toggle('loaded', loaded);
    if (nameEl) nameEl.textContent = filename;
    if (badgeEl) badgeEl.textContent = loaded ? 'MP3 LOADED' : 'SYNTH READY';
  };

  $('load-all-audio-btn')?.addEventListener('click', () => $('audio-multi-input')?.click());
  $('settings-load-mp3-btn')?.addEventListener('click', () => $('audio-multi-input')?.click());
  $('hud-mp3-btn')?.addEventListener('click', () => $('audio-multi-input')?.click());
  $('slot-enter')?.addEventListener('click', () => $('audio-enter-input')?.click());
  $('slot-pickup')?.addEventListener('click', () => $('audio-pickup-input')?.click());
  $('slot-hit')?.addEventListener('click', () => $('audio-hit-input')?.click());

  $('audio-multi-input').addEventListener('change', e => audio.autoAssignFiles(e.target.files));
  $('audio-enter-input').addEventListener('change', e => audio.assignFile('enter', e.target.files[0]));
  $('audio-pickup-input').addEventListener('change', e => audio.assignFile('pickup', e.target.files[0]));
  $('audio-hit-input').addEventListener('change', e => audio.assignFile('hit', e.target.files[0]));

  // ---- Settings Modal Tabs ----
  const modal = $('settings-modal');
  function openSettings(tab = 'graphics') {
    syncSettingsUI();
    modal.classList.add('open');
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
    if (callbacks.onSettingsOpen) callbacks.onSettingsOpen();
  }
  function closeSettings() {
    modal.classList.remove('open');
    if (callbacks.onSettingsClose) callbacks.onSettingsClose();
  }

  $('open-settings-btn').addEventListener('click', () => openSettings('graphics'));
  $('open-controls-btn').addEventListener('click', () => openSettings('controls'));
  $('hud-settings-btn').addEventListener('click', () => openSettings('graphics'));
  $('close-settings-btn').addEventListener('click', closeSettings);
  modal.addEventListener('click', e => { if (e.target === modal) closeSettings(); });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => openSettings(btn.dataset.tab));
  });

  // ---- Graphics Controls Sync ----
  function syncSettingsUI() {
    const g = settings.graphics;
    const a = settings.audio;

    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === settings.preset);
    });
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === settings.difficulty);
    });
    $('val-diff').textContent = settings.difficulty.toUpperCase();

    $('opt-resScale').value = g.resolutionScale;
    $('val-resScale').textContent = `${Math.round(g.resolutionScale * 100)}%`;
    $('opt-viewDist').value = g.viewDistance;
    $('val-viewDist').textContent = `${g.viewDistance}m`;
    $('opt-shadowSize').value = g.shadowSize;
    $('val-shadowSize').textContent = `${g.shadowSize}`;
    $('opt-reflScale').value = g.reflectionScale;
    $('val-reflScale').textContent = `${Math.round(g.reflectionScale * 100)}%`;

    $('opt-shadows').checked = !!g.shadows;
    $('opt-reflections').checked = !!g.reflections;
    $('opt-volumetrics').checked = !!g.volumetrics;
    $('opt-post').checked = !!g.postProcessing;
    $('opt-bloom').checked = !!g.bloom;
    $('opt-adaptive').checked = !!g.adaptiveQuality;

    $('opt-aMaster').value = a.master; $('val-aMaster').textContent = `${Math.round(a.master * 100)}%`;
    $('opt-aEngine').value = a.engine; $('val-aEngine').textContent = `${Math.round(a.engine * 100)}%`;
    $('opt-aSfx').value = a.sfx; $('val-aSfx').textContent = `${Math.round(a.sfx * 100)}%`;
    $('opt-aMusic').value = a.music; $('val-aMusic').textContent = `${Math.round(a.music * 100)}%`;
    $('opt-aAmb').value = a.ambience; $('val-aAmb').textContent = `${Math.round(a.ambience * 100)}%`;

    const muteLabel = a.muted ? 'Audio: Off' : 'Audio: On';
    $('menu-mute-btn').textContent = muteLabel;
    $('hud-mute-btn').textContent = a.muted ? 'SFX Off' : 'SFX On';
  }

  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.applyPreset(btn.dataset.preset);
      syncSettingsUI();
    });
  });
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.setDifficulty(btn.dataset.diff);
      syncSettingsUI();
    });
  });

  $('opt-resScale').addEventListener('input', e => { settings.setGraphic('resolutionScale', parseFloat(e.target.value)); syncSettingsUI(); });
  $('opt-viewDist').addEventListener('input', e => { settings.setGraphic('viewDistance', parseInt(e.target.value, 10)); syncSettingsUI(); });
  $('opt-shadowSize').addEventListener('input', e => { settings.setGraphic('shadowSize', parseInt(e.target.value, 10)); syncSettingsUI(); });
  $('opt-reflScale').addEventListener('input', e => { settings.setGraphic('reflectionScale', parseFloat(e.target.value)); syncSettingsUI(); });

  $('opt-shadows').addEventListener('change', e => settings.setGraphic('shadows', e.target.checked));
  $('opt-reflections').addEventListener('change', e => settings.setGraphic('reflections', e.target.checked));
  $('opt-volumetrics').addEventListener('change', e => settings.setGraphic('volumetrics', e.target.checked));
  $('opt-post').addEventListener('change', e => settings.setGraphic('postProcessing', e.target.checked));
  $('opt-bloom').addEventListener('change', e => settings.setGraphic('bloom', e.target.checked));
  $('opt-adaptive').addEventListener('change', e => settings.setGraphic('adaptiveQuality', e.target.checked));

  $('opt-aMaster').addEventListener('input', e => { settings.setAudio('master', parseFloat(e.target.value)); syncSettingsUI(); });
  $('opt-aEngine').addEventListener('input', e => { settings.setAudio('engine', parseFloat(e.target.value)); syncSettingsUI(); });
  $('opt-aSfx').addEventListener('input', e => { settings.setAudio('sfx', parseFloat(e.target.value)); syncSettingsUI(); });
  $('opt-aMusic').addEventListener('input', e => { settings.setAudio('music', parseFloat(e.target.value)); syncSettingsUI(); });
  $('opt-aAmb').addEventListener('input', e => { settings.setAudio('ambience', parseFloat(e.target.value)); syncSettingsUI(); });

  // ---- Mode & 4-Driver Select (Arthur Morgan, Dr. Doom, Heather Mason, Leon Kennedy!) ----
  let selectedDriver = 'arthur';

  const soloBtn = $('mode-solo-btn');
  const onlineBtn = $('mode-online-btn');
  const mpModal = $('mp-modal');
  const mpCodeEl = $('mp-code-display');
  const mpCopyBtn = $('mp-copy-btn');
  const mpJoinInput = $('mp-join-input');
  const mpStatusEl = $('mp-status');
  const mpStartBtn = $('mp-start-btn');
  const mpDisconnectBtn = $('mp-disconnect-btn');

  function setMpStatus(msg, kind = '') {
    if (!mpStatusEl) return;
    mpStatusEl.textContent = msg;
    mpStatusEl.classList.remove('connected', 'error');
    if (kind === 'connected') mpStatusEl.classList.add('connected');
    else if (kind === 'error') mpStatusEl.classList.add('error');
  }
  function setMpCode(code) {
    if (mpCodeEl) mpCodeEl.textContent = code || '------';
    if (mpCopyBtn) mpCopyBtn.disabled = !code;
  }
  function setMpConnected(connected, role) {
    if (mpStartBtn) {
      mpStartBtn.disabled = !connected;
      mpStartBtn.textContent = role === 'guest' ? 'WAITING FOR HOST...' : 'START ONLINE RACE';
      if (role === 'guest' && connected) mpStartBtn.disabled = true;
    }
    if (mpDisconnectBtn) mpDisconnectBtn.style.display = (connected || role) ? 'inline-flex' : 'none';
    onlineBtn.classList.toggle('active-chip', connected);
    soloBtn.classList.toggle('active-chip', !connected);
  }
  function openOnlineModal() {
    mpModal.classList.add('open');
  }
  function closeOnlineModal() {
    mpModal.classList.remove('open');
  }

  soloBtn.addEventListener('click', () => {
    soloBtn.classList.add('active-chip');
    onlineBtn.classList.remove('active-chip');
    if (callbacks.onDisconnectOnline) callbacks.onDisconnectOnline();
    if (callbacks.onModeChange) callbacks.onModeChange({ selectedDriver });
  });
  onlineBtn.addEventListener('click', () => {
    openOnlineModal();
  });
  $('close-mp-btn').addEventListener('click', closeOnlineModal);
  mpModal.addEventListener('click', e => { if (e.target === mpModal) closeOnlineModal(); });

  $('mp-host-btn').addEventListener('click', () => {
    if (callbacks.onHostOnline) callbacks.onHostOnline();
  });
  mpCopyBtn.addEventListener('click', () => {
    const code = mpCodeEl.textContent.trim();
    if (!code || code === '------') return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setMpStatus(`Copied room code ${code}! Share it with your friend.`, 'connected');
  });
  mpJoinInput.addEventListener('input', () => {
    mpJoinInput.value = mpJoinInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });
  $('mp-join-btn').addEventListener('click', () => {
    if (callbacks.onJoinOnline) callbacks.onJoinOnline(mpJoinInput.value.trim());
  });
  mpDisconnectBtn.addEventListener('click', () => {
    if (callbacks.onDisconnectOnline) callbacks.onDisconnectOnline();
    setMpCode('');
    setMpConnected(false, null);
    setMpStatus('Disconnected. Host a room or enter a friend\'s code.');
  });
  mpStartBtn.addEventListener('click', () => {
    closeOnlineModal();
    $('enter-overlay').classList.add('hidden');
    if (callbacks.onStartOnlineRace) callbacks.onStartOnlineRace();
  });

  document.querySelectorAll('.driver-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedDriver = btn.dataset.driver;
      document.querySelectorAll('.driver-chip').forEach(b => b.classList.toggle('active-chip', b === btn));
      if (callbacks.onModeChange) callbacks.onModeChange({ selectedDriver });
    });
  });

  // ---- Main Menu / End Screen Buttons ----
  $('enter-game-btn').addEventListener('click', () => {
    $('enter-overlay').classList.add('hidden');
    if (callbacks.onStartRace) callbacks.onStartRace();
  });
  $('restart-btn').addEventListener('click', () => {
    $('end-overlay').classList.remove('open');
    if (callbacks.onStartRace) callbacks.onStartRace();
  });
  $('end-menu-btn').addEventListener('click', () => {
    $('end-overlay').classList.remove('open');
    $('enter-overlay').classList.remove('hidden');
    if (callbacks.onReturnMenu) callbacks.onReturnMenu();
  });

  function showEndScreen(title, subtitle, pos, wrecks, timeSec) {
    const mins = Math.floor(timeSec / 60);
    const secs = String(Math.floor(timeSec % 60)).padStart(2, '0');
    $('end-title').textContent = title;
    $('end-sub').textContent = subtitle;
    $('stat-pos').textContent = `${pos}/6`;
    $('stat-wrecks').textContent = wrecks;
    $('stat-time').textContent = `${mins}:${secs}`;
    $('end-overlay').classList.add('open');
  }

  function toggleMute() {
    audio.setMuted(!settings.audio.muted);
    syncSettingsUI();
  }
  $('menu-mute-btn').addEventListener('click', toggleMute);
  $('hud-mute-btn').addEventListener('click', toggleMute);

  syncSettingsUI();

  return {
    setLoadProgress,
    hideLoadingScreen,
    openSettings,
    closeSettings,
    isSettingsOpen: () => modal.classList.contains('open'),
    openOnlineModal,
    closeOnlineModal,
    isOnlineModalOpen: () => mpModal.classList.contains('open'),
    setMpStatus,
    setMpCode,
    setMpConnected,
    showMainMenu: () => $('enter-overlay').classList.remove('hidden'),
    hideMainMenu: () => $('enter-overlay').classList.add('hidden'),
    showEndScreen,
    hideEndScreen: () => $('end-overlay').classList.remove('open'),
    toggleMute
  };
}
