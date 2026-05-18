// ─── Rendering & DPR ────────────────────────────────────────────
export const DPR = {
  /** Maximum DPR target (high quality) */
  max: 1.6,
  mobileMax: 1.2,
  /** DPR during interaction (low quality for performance) */
  interaction: 0.5,
  /** DPR lerp start value */
  lerpStart: 1,
  /** DPR lerp duration in ms */
  lerpDuration: 400,
  /** DPR when no lighting environment is active */
  noLighting: 1.4,
} as const;

// ─── Tone Mapping ───────────────────────────────────────────────
export const TONE_MAPPING_EXPOSURE = {
  nightlight: 0.3,
  default: 1.1,
} as const;

// ─── Grid & Snapping ────────────────────────────────────────────
export const GRID_SNAP = {
  /** Default snap increment for most items */
  standard: 0.025,
  /** Fine snap for zone-locked items (e.g. mensole) */
  fine: 0.001,
} as const;

// ─── Collision Detection ────────────────────────────────────────
export const COLLISION = {
  /** Epsilon for bounding box computations */
  epsilon: 0.001,
  /** Default shrink values for collider bounding boxes */
  shrink: { x: 0.01, y: 0.005, z: 0.01 },
  /** Behavior test box half-size */
  behaviorHalfSize: 0.0125,
} as const;

// ─── Drop Zone ──────────────────────────────────────────────────
export const DROP_ZONE = {
  /** Expansion tolerance for zone occupation checks (thin z-scale fix) */
  occupationExpand: 0.02,
  /** Expansion tolerance for drag hover detection */
  hoverExpand: 0.05,
} as const;

// ─── Colors ─────────────────────────────────────────────────────
export const COLORS = {
  error: "#ff0000",
  selected: "#ffff00",
  hover: "#ffffff",
  default: "#ffffff",
  mountPoint: "blue",
  behaviorDebug: "yellow",
  dropZone: {
    hovered: "#00ff00",
    available: "#00aaff",
    hoveredEdge: "#00ff00",
    availableEdge: "#0088ff",
  },
  dropZoneOpacity: {
    hovered: 0.35,
    available: 0.15,
  },
  itemState: {
    error: "#ff0000",
    selected: "#ffff00",
    hover: "#ffffff",
    changing: "#aaaaff",
    deleting: "#ff0000",
  },
} as const;

// ─── UI ─────────────────────────────────────────────────────────
export const UI = {
  /** Pixel threshold to distinguish click from drag */
  clickThreshold: 5,
  /** Billboard offset for item controls */
  controlsZOffset: 0.1,
  /** DimensionLine label size */
  dimensionLabelSize: 0.025,
} as const;

// ─── Material Defaults ──────────────────────────────────────────
export const MATERIALS = {
  wood: {
    normalScale: 1.35,
    roughness: 0.96,
    metalness: 0,
    aoMapIntensity: 0.45,
  },
  white: {
    roughness: 0.58,
    metalness: 0,
    aoMapIntensity: 0,
    envMapIntensity: 0.35,
    emissive: "#ffffff",
    emissiveIntensity: 0.045,
  },
} as const;
