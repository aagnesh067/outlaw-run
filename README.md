<div align="center">

<img src="./assets/banner-hero.png" alt="WASTELAND RUN — Grand Senora Desert Canyon Death-Race" width="100%" />

<br />

[![Play Live](https://img.shields.io/badge/PLAY%20LIVE-WASTELAND%20RUN-cf2618?style=for-the-badge&logo=githubpages&logoColor=white)](https://aagnesh067.github.io/wasteland-run/)
[![Three.js](https://img.shields.io/badge/Three.js-0.172.0-049EF4?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Online Multiplayer](https://img.shields.io/badge/Multiplayer-WebRTC%20Room%20Code-46d87e?style=for-the-badge)](https://peerjs.com/)

**A high-FPS, Red Dead Redemption 2 × GTA V-inspired 3D desert canyon racing & vehicular combat game running straight in your browser.**  
Real 3D Draco-compressed `ferrari.glb` supercars, 4 playable iconic character drivers, solid 2-circle bumper collision physics, cross-PC online room-code multiplayer, animated First-Person cockpit steering & hands, planar water reflections, volumetric clouds & dust haze, and scalable Low → Ultra (4K) graphics.

</div>

---

## Playable Drivers & Crossover Roster

Pick any of the **4 playable drivers** directly on the start screen — all 4 race together in a 6-car pack alongside **Iron Jaw** and **Viper**, each with matching **First-Person gloves & sleeves**:

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./assets/drivers/arthur-morgan.jpg" alt="Arthur Morgan — Red Dead Redemption 2" width="180" /><br />
      <b>ARTHUR MORGAN</b><br />
      <sub>Red Dead Redemption 2</sub><br />
      <sub><i>Default Driver</i> • Obsidian Leather Ferrari</sub>
    </td>
    <td align="center" width="25%">
      <img src="./assets/drivers/dr-doom.jpg" alt="Doctor Doom — Avengers: Doomsday" width="180" /><br />
      <b>DR. DOOM</b><br />
      <sub>Avengers: Doomsday</sub><br />
      <sub>Emerald Ferrari • Armored Gauntlets & Cape</sub>
    </td>
    <td align="center" width="25%">
      <img src="./assets/drivers/heather-mason.jpg" alt="Heather Mason — Silent Hill 3" width="180" /><br />
      <b>HEATHER MASON</b><br />
      <sub>Silent Hill 3</sub><br />
      <sub>Cream-White Ferrari • Vest & Flashlight</sub>
    </td>
    <td align="center" width="25%">
      <img src="./assets/drivers/leon-kennedy.jpg" alt="Leon S. Kennedy — Resident Evil 4 Remake" width="180" /><br />
      <b>LEON KENNEDY</b><br />
      <sub>Resident Evil 4 Remake</sub><br />
      <sub>Espresso Ferrari • Shearling Bomber</sub>
    </td>
  </tr>
</table>

---

## In-Game Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./assets/screenshots/menu-arthur.png" alt="Main Menu — Arthur Morgan" width="100%" /><br />
      <sub>Main Menu — Arthur Morgan & Driver Picker</sub>
    </td>
    <td align="center" width="50%">
      <img src="./assets/screenshots/menu-leon.png" alt="Leon Kennedy & Pack" width="100%" /><br />
      <sub>Leon S. Kennedy, Dr. Doom & Heather Mason</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./assets/screenshots/race-doom-nitro.png" alt="Dr. Doom Racing with Nitro" width="100%" /><br />
      <sub>Grand Senora Chase Cam & Zero-Freeze Nitro Glow</sub>
    </td>
    <td align="center" width="50%">
      <img src="./assets/screenshots/fp-cockpit-doom.png" alt="First-Person Cockpit POV" width="100%" /><br />
      <sub>First-Person Cockpit — Moving Wheel & IK Gauntlets</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="./assets/screenshots/online-friends.png" alt="Online Friends Room Code Multiplayer" width="68%" /><br />
      <sub>Cross-PC Online Multiplayer — Host or Join via 6-Character Room Code</sub>
    </td>
  </tr>
</table>

---

<div align="center">
  <img src="./assets/banner-features.png" alt="Gameplay & Combat Mechanics" width="82%" />
</div>

- **Expanded Winding 4.5 km Canyon Circuit:** Start/Finish lakeside straight, red-rock S-switchbacks, elevated chasm jump ramp, wide open shoulders, and towering Monument Valley mesas.
- **Cross-PC Online Multiplayer (`Online Friends`):** Powered by **PeerJS WebRTC DataChannel** (`~20 Hz` live P2P sync). Share a **6-character room code** so friends play full-screen on their own PCs — no split screen required.
- **Solid Anti-Clipping Collision Physics:**
  - **3 swept physics sub-steps per frame** with **2-circle front/rear bumper capsules** (`±1.25 m`) against boulders, canyon arches, telegraph poles, curve tire stacks, gantry pillars, wrecks, towers, outposts, barrels, falling rocks, and rival cars.
  - Permanent solid push-out (never bypassed during damage cooldown) plus a flat road shelf (`lat ∈ [-20 m, +22 m]`) and 4-corner terrain height clamping so cars never sink into hillsides.
- **Competitive Racing AI:** Tight curve lookahead, active **Boost Pad** and **Jerrycan** targeting, hazard avoidance, balanced rubber-banding, and loop-free stuck recovery.
- **Combat & Track Events:** Speed boost pads, upgraded 3D welded steel jerrycans (`+45% Fuel / +42% Nitro`), 4D volumetric flaming oil barrels, spike traps, rockslide boulders, and broken chasm jump physics.
- **3 Camera Modes:** **GTA V Close OTS Chase Cam**, **Far Chase Cam**, and **Unobstructed First-Person Cockpit POV** with an animated `ferrari.glb` steering wheel and live IK forearms matching each driver.

---

<div align="center">
  <img src="./assets/banner-graphics.png" alt="Graphics & 3D Tech" width="82%" />
</div>

Built with **Three.js `0.172.0`**, **WebGL2**, custom **GLSL shaders**, and **scalable graphics presets** (`Low`, `Medium`, `High`, `Ultra 4K` + adaptive resolution scaling):

| System | Implementation |
| :--- | :--- |
| **Procedural Noise Sand** | 512×512 tileable FBM noise, wind ripples, pebbles, roughness, and Sobel normal maps. |
| **Normal-Mapped Boulders & Cliffs** | Stratified sandstone strata & fracture crevices with triplanar projection. |
| **Chrome vs. Rust Roughness** | Separate metallic/roughness calibration for mirror Ferrari paint vs. matte rust, rubber & dust. |
| **Ambient Occlusion** | 8-neighbor terrain concavity AO, boulder vertex base AO, and grounded vehicle contact shadows. |
| **Soft Directional Shadows** | Player-tracking `PCFSoftShadowMap` rig (optimized `1024–2048` with tight frustum for smooth 4K). |
| **Subsurface Scattering Flags** | Backlit amber sun transmission through animated tattered checkered gantry banners. |
| **Planar Water Reflections** | Live mirrored cars, mesas & clouds with airborne refresh guard and fast 3-octave wave normals. |
| **Underwater Caustics** | Rippling dual-layer caustics across shallow submerged canyon rocks and riverbed. |
| **Fresnel Rim Lighting** | View-dependent rim highlights on spikes, boulders, and wasteland props. |
| **Volumetric Clouds & Dust Fog** | Multi-layer backlit cumulus/cirrus sky dome feeding HDR `PMREM` env maps + height-based dust haze. |
| **Zero-Freeze Emissive Nitro** | Precompiled additive plasma exhaust cones + road glow pool decals (no `PointLight` stalls). |
| **ACES Filmic Tone Mapping** | Balanced HDR highlights & canyon shadows with optional half-res selective `UnrealBloomPass`. |
| **Performance Optimizations** | Draco-compressed shared GLB vehicles, instanced 3D flora, reduced boulder tris, and adaptive DPR. |

---

<div align="center">
  <img src="./assets/banner-cars.png" alt="Vehicle & Driver Roster" width="82%" />
</div>

All 6 racers use real 3D **Draco-compressed `ferrari.glb`** convertibles with articulated steering wheels, spinning wheels, dynamic brake lights, and open-top 3D drivers:

| Driver | Car Paint | Role | Top Speed | Armor Mult | Personality |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **ARTHUR MORGAN** | Obsidian Black Leather | **Default Player** | `84` | `1.25×` | Outlaw V8 |
| **DR. DOOM** | Latverian Emerald | Playable / Rival | `82` | `1.85×` | Enforcer |
| **HEATHER MASON** | Cream Pearl White | Playable / Rival | `82` | `1.50×` | Speedster |
| **LEON KENNEDY** | Espresso Bomber Brown | Playable / Rival | `81` | `1.60×` | Drifter |
| **IRON JAW** | Olive Rust | Rival AI | `75` | `1.75×` | Blocker |
| **VIPER** | Gold Rally | Rival AI | `82` | `1.52×` | Opportunist |

---

<div align="center">
  <img src="./assets/banner-controls.png" alt="Controls & HUD" width="82%" />
</div>

| Key | Action |
| :---: | :--- |
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake / Reverse |
| `A` / `←` and `D` / `→` | Steer Left / Right |
| `Space` | Handbrake Drift |
| `Shift` | Nitro Boost |
| `C` | Cycle Camera (`GTA V OTS` → `Far Chase` → `First-Person Cockpit`) |
| `R` | Reset Vehicle to Track |
| `M` | Mute / Unmute Audio |
| `ESC` / `P` | Pause & Open Settings (`Low` / `Medium` / `High` / `Ultra 4K`) |

*Touch controls appear automatically on mobile and tablet screens.*

---

<div align="center">
  <img src="./assets/banner-run.png" alt="How to Play & Run Locally" width="82%" />
</div>

### Play Online
Open **[https://aagnesh067.github.io/wasteland-run/](https://aagnesh067.github.io/wasteland-run/)** in any modern desktop or mobile browser.

### Run Locally (Vite)
```bash
git clone https://github.com/aagnesh067/wasteland-run.git
cd wasteland-run
npm install
npm run build
npx vite preview --port 4173 --strictPort --host 127.0.0.1
```

Then open **`http://127.0.0.1:4173`** in Chrome or Edge.

### Repository Structure

```text
wasteland-run/
├── index.html                        # Entry shell, HUD, menu & Online Friends modal
├── package.json                      # Vite, Three.js, PeerJS
├── vite.config.js                    # Relative base path for GitHub Pages
├── .github/workflows/deploy.yml      # Auto build & deploy to GitHub Pages
├── public/
│   ├── assets/models/ferrari.glb     # Draco-compressed Ferrari 458 Spider 3D model
│   └── draco/gltf/                   # Local Draco WASM decoders
├── src/
│   ├── config.js                     # Track spline, presets & 6-driver roster
│   ├── main.js                       # Game loop, cameras, P2P sync & shader precompile
│   ├── styles.css                    # Glass-steel UI stylesheet
│   ├── core/                         # audio, multiplayer (PeerJS), noise, settings
│   ├── rendering/                    # WebGL2 ACES engine, bloom & VFX particles
│   ├── ui/                           # HUD telemetry & menu/modal controller
│   ├── vehicles/                     # GLB loader, Doom/Arthur/Heather/Leon avatars, AI, physics
│   └── world/                        # Track, terrain, water, sky, textures, props, hazards
└── assets/
    ├── banner-*.png                  # Chinese Rocks section banners
    ├── drivers/                      # Playable character portrait references
    └── screenshots/                  # Verified in-game captures
```

<div align="center">
<sub>Built with Three.js, Vite, WebGL2, GLSL shaders, PeerJS WebRTC, and Web Audio API.</sub>
</div>
