// ─── Model Paths ────────────────────────────────────────────────
export const MODEL_BASE_PATH = "/assets/models/libreria";

export const PROP_MODELS = [
  // "props/cuscino",
  // "props/peluche-foca",
  // "props/peluche-ornitorinco",
  // "props/peluche-palla",
  // "props/poltrona",
  // "props/sgabello-v2",
  // "props/tv",
] as const;

export const EXTRA_MODELS = [
  // "omino", "models/piante"
] as const;

export const PRELOAD_MODELS = [
  "connettore60",
  "connettore80",
  "spalliera-b",
  "spalliera-mini",
];

// ─── Texture Paths ──────────────────────────────────────────────
export const WOOD_TEXTURES = {
  map: "/assets/textures/Wood_032_basecolor.png",
  normalMap: "/assets/textures/Wood_032_normal.png",
  roughnessMap: "/assets/textures/Wood_032_roughness.png",
  aoMap: "/assets/textures/Wood_032_ambientOcclusion.png",
} as const;

export const FLOOR_TEXTURES = [
  "/assets/textures/floor/wood_floor_diff_4k.webp",
  "/assets/textures/floor/wood_floor_disp_4k.webp",
  "/assets/textures/floor/wood_floor_rough_4k.exr",
] as const;

export const WALL_TEXTURES = [
  "/assets/textures/wall/beige_wall_001_diff_4k.webp",
  "/assets/textures/wall/beige_wall_001_disp_4k.webp",
  "/assets/textures/wall/beige_wall_001_rough_4k.webp",
] as const;

// ─── Fonts ──────────────────────────────────────────────────────
export const FONT_PRELOAD_CHARS = "0123456789., m";
