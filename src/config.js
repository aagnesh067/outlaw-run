// =============================================================================
// WASTELAND RUN — Expanded Grand Senora Canyon Config & Optimized Presets
// =============================================================================

export const TRACK_CONFIG = {
  width: 26.0,       // wide open racing corridor + driveable desert shoulders
  waterY: -1.45,     // recessed emerald canyon lake — road stays 100% DRY everywhere!
  laps: 3,
  samples: 900,
  rampStart: 0.435,
  rampPeak: 0.464,
  gapStart: 0.467,
  gapEnd: 0.486,
  landEnd: 0.512,
  fordCenters: [],
  // Winding 4.5km Multi-Biome Grand Senora Map (ZERO boring circle!):
  // 1) Lakeside Highway -> 2) Inland Red-Rock S-Switchbacks ->
  // 3) Elevated Plateau & Chasm Jump -> 4) Wide Open Alkali Salt Flats & Outlaw Town!
  controlPoints: [
    [0, -420],          // Start/Finish straight beside the lake
    [195, -415],        // Fast lakeside sweeper
    [390, -320],        // Entering East Canyon Gorge
    [495, -135],        // Tight canyon right-hander
    [360, -20],         // Chicane S-bend cutting INLAND (not a circle!)
    [520, 140],         // Deep East Badlands loop
    [425, 345],         // High desert mesa sweep
    [220, 440],         // Chasm jump approach
    [10, 395],          // Wide Canyon Landing Basin
    [-190, 485],        // South Alkali Salt Flats (huge open riding area!)
    [-440, 415],        // West Salt Flats hairpin
    [-510, 195],        // Outlaw Town high-speed straightaway
    [-335, 85],         // Dramatic West Switchback kink!
    [-475, -125],       // North Gorge canyon bend
    [-370, -335],       // Final lakeside sweeper
    [-190, -415]        // Back to Start/Finish gantry
  ]
};

export const SUN_DIRECTION = { x: -0.62, y: 0.34, z: -0.71 };

export const GRAPHICS_PRESETS = {
  low: {
    label: 'LOW',
    resolutionScale: 0.75,
    maxPixelRatio: 1.0,
    shadowSize: 1024,
    shadowDistance: 50,
    shadows: false,
    ao: false,
    reflectionScale: 0.3,
    reflections: false,
    volumetrics: true,
    antialias: false,
    postProcessing: false,
    bloom: false,
    viewDistance: 1600,
    textureQuality: 0.5,
    foliageDensity: 0.4,
    adaptiveQuality: true
  },
  medium: {
    label: 'MEDIUM',
    resolutionScale: 0.9,
    maxPixelRatio: 1.0,
    shadowSize: 1024,
    shadowDistance: 62,
    shadows: true,
    ao: true,
    reflectionScale: 0.42,
    reflections: true,   // crisp planar water reflections ON!
    volumetrics: true,   // volumetric clouds & dust haze ON!
    antialias: true,
    postProcessing: false, // single-pass native ACES Filmic = zero nitro freeze & 3x FPS!
    bloom: false,
    viewDistance: 2100,
    textureQuality: 0.75,
    foliageDensity: 0.55,
    adaptiveQuality: true
  },
  high: {
    label: 'HIGH',
    resolutionScale: 1.0,
    maxPixelRatio: 1.5,
    shadowSize: 2048,
    shadowDistance: 82,
    shadows: true,
    ao: true,
    reflectionScale: 0.58,
    reflections: true,
    volumetrics: true,
    antialias: true,
    postProcessing: true,
    bloom: true,
    viewDistance: 2400,
    textureQuality: 1.0,
    foliageDensity: 0.85,
    adaptiveQuality: true
  },
  ultra: {
    label: 'ULTRA (4K)',
    resolutionScale: 1.0,
    maxPixelRatio: 1.5,
    shadowSize: 2048,
    shadowDistance: 72,
    shadows: true,
    ao: true,
    reflectionScale: 0.45,
    reflections: true,
    volumetrics: true,
    antialias: true,
    postProcessing: true,
    bloom: true,
    viewDistance: 2400,
    textureQuality: 1.0,
    foliageDensity: 0.85,
    adaptiveQuality: true
  }
};

export const CAR_ROSTER = [
  {
    id: 0,
    name: 'ARTHUR MORGAN',
    callsign: 'OUTLAW V8',
    type: 'arthur',
    isPlayer: true,
    color: 0x222428,          // Weathered black outlaw leather metallic
    secondaryColor: 0x4e3522,
    accentColor: 0xc89d42,
    rustAmount: 0.15,
    spikes: 2,
    mass: 1620,
    maxSpeed: 84,
    accelForce: 46,
    brakeForce: 62,
    handling: 1.06,
    armorMult: 1.25,
    personality: 'player',
    aggro: 0.0,
    skill: 1.0
  },
  {
    id: 1,
    name: 'DR. DOOM',
    callsign: 'DOOMSDAY SOVEREIGN',
    type: 'doom',
    isPlayer: false,
    color: 0x164a2a,          // Latverian Forest Emerald
    secondaryColor: 0x8c949c,
    accentColor: 0xd4a63a,
    rustAmount: 0.05,
    spikes: 6,
    mass: 2250,
    maxSpeed: 82,
    accelForce: 45,
    brakeForce: 60,
    handling: 1.04,
    armorMult: 1.85,
    personality: 'enforcer',
    aggro: 0.85,
    skill: 0.94
  },
  {
    id: 2,
    name: 'HEATHER MASON',
    callsign: 'SILENT HILL 3',
    type: 'heather',
    isPlayer: false,
    color: 0xe2dcd0,          // Cream vest pearl white
    secondaryColor: 0xd48418, // Orange turtleneck accent
    accentColor: 0xd48418,
    rustAmount: 0.08,
    spikes: 2,
    mass: 1420,
    maxSpeed: 82,
    accelForce: 46,
    brakeForce: 60,
    handling: 1.12,
    armorMult: 1.50,
    personality: 'speedster',
    aggro: 0.45,
    skill: 0.95
  },
  {
    id: 3,
    name: 'LEON KENNEDY',
    callsign: 'RE4R BOMBER',
    type: 'leon',
    isPlayer: false,
    color: 0x422a1b,          // RE4R distressed leather brown
    secondaryColor: 0xc8ad84, // Shearling collar tan
    accentColor: 0xc8ad84,
    rustAmount: 0.12,
    spikes: 3,
    mass: 1620,
    maxSpeed: 81,
    accelForce: 45,
    brakeForce: 60,
    handling: 1.06,
    armorMult: 1.60,
    personality: 'drifter',
    aggro: 0.65,
    skill: 0.93
  },
  {
    id: 4,
    name: 'IRON JAW',
    callsign: 'CANYON BLOCKER',
    type: 'rig',
    isPlayer: false,
    color: 0x3c522c,
    secondaryColor: 0x1c2018,
    accentColor: 0xa8d438,
    rustAmount: 0.58,
    spikes: 5,
    mass: 2050,
    maxSpeed: 75,
    accelForce: 39,
    brakeForce: 54,
    handling: 0.92,
    armorMult: 1.75,
    personality: 'blocker',
    aggro: 0.78,
    skill: 0.87
  },
  {
    id: 5,
    name: 'VIPER',
    callsign: 'GOLD RALLY',
    type: 'interceptor',
    isPlayer: false,
    color: 0xc89624,
    secondaryColor: 0x201a12,
    accentColor: 0x1e1e22,
    rustAmount: 0.28,
    spikes: 3,
    mass: 1500,
    maxSpeed: 82,
    accelForce: 45,
    brakeForce: 59,
    handling: 1.08,
    armorMult: 1.52,
    personality: 'opportunist',
    aggro: 0.60,
    skill: 0.94
  }
];

export const AUDIO_DEFAULTS = {
  master: 0.85,
  engine: 0.72,
  sfx: 0.85,
  music: 0.58,
  ambience: 0.50
};
