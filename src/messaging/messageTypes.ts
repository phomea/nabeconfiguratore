import type { DropZone, Item } from "../types/Item";

export const MSG_PREFIX = "configurator:" as const;

// ── Inbound message types (parent → configurator) ──────────────
export const INBOUND = {
  SET_AVAILABLE_ITEMS: `${MSG_PREFIX}setAvailableItems`,
  DROP: `${MSG_PREFIX}drop`,
  REMOVE_ITEM: `${MSG_PREFIX}removeItem`,
  SELECT_ITEM: `${MSG_PREFIX}selectItem`,
  DESELECT_ALL: `${MSG_PREFIX}deselectAll`,
  UNDO: `${MSG_PREFIX}undo`,
  CHANGE_COLOR: `${MSG_PREFIX}changeColor`,
  CHANGE_LIGHTING: `${MSG_PREFIX}changeLighting`,
  TOGGLE_CAMERA: `${MSG_PREFIX}toggleCamera`,
  ZOOM_CAMERA: `${MSG_PREFIX}zoomCamera`,
  ORBIT_CAMERA: `${MSG_PREFIX}orbitCamera`,
  SET_ROOM_DIMENSIONS: `${MSG_PREFIX}setRoomDimensions`,
  GET_SCENE_STATE: `${MSG_PREFIX}getSceneState`,
  SET_SCENE_STATE: `${MSG_PREFIX}setSceneState`,
  CLEAR_SCENE: `${MSG_PREFIX}clearScene`,
  EDIT_ITEM_OFF: `${MSG_PREFIX}editItemOff`,
  GET_AVAILABLE_ZONES: `${MSG_PREFIX}getAvailableZones`,
  BATCH_DROP: `${MSG_PREFIX}batchDrop`,
  HEALTH: `${MSG_PREFIX}health`,
  SCREENSHOT: `${MSG_PREFIX}screenshot`,
} as const;

// ── Outbound message types (configurator → parent) ─────────────
export const OUTBOUND = {
  READY: `${MSG_PREFIX}ready`,
  INIT: `${MSG_PREFIX}init`,
  ITEM_ADDED: `${MSG_PREFIX}itemAdded`,
  ITEM_REMOVED: `${MSG_PREFIX}itemRemoved`,
  ITEM_MOVED: `${MSG_PREFIX}itemMoved`,
  ITEM_SELECTED: `${MSG_PREFIX}itemSelected`,
  ITEM_DESELECTED: `${MSG_PREFIX}itemDeselected`,
  EDIT_ITEM_ON: `${MSG_PREFIX}editItemOn`,
  EDIT_ITEM_OFF: `${MSG_PREFIX}editItemOff`,
  COLOR_CHANGED: `${MSG_PREFIX}colorChanged`,
  LIGHTING_CHANGED: `${MSG_PREFIX}lightingChanged`,
  CAMERA_CHANGED: `${MSG_PREFIX}cameraChanged`,
  SCENE_CLEARED: `${MSG_PREFIX}sceneCleared`,
  SCENE_STATE: `${MSG_PREFIX}sceneState`,
  AVAILABLE_ZONES: `${MSG_PREFIX}availableZones`,
  BATCH_DROP_COMPLETE: `${MSG_PREFIX}batchDropComplete`,
  ITEM_ADD_FAILED: `${MSG_PREFIX}itemAddFailed`,
  ERROR: `${MSG_PREFIX}error`,
  HEALTH_OK: `${MSG_PREFIX}healthOk`,
  SCREENSHOT: `${MSG_PREFIX}screenshot`,
  VIEW_MODE_EXIT: `${MSG_PREFIX}viewModeExit`,
} as const;

// ── Inbound payload types ──────────────────────────────────────
export type InboundType = (typeof INBOUND)[keyof typeof INBOUND];

export interface InboundPayloads {
  [INBOUND.SET_AVAILABLE_ITEMS]: { items: Item[] };
  [INBOUND.DROP]: {
    item: Item & { variant?: number; variants?: Partial<Item>[] };
  };
  [INBOUND.REMOVE_ITEM]: { id: string };
  [INBOUND.SELECT_ITEM]: { id: string };
  [INBOUND.DESELECT_ALL]: Record<string, never>;
  [INBOUND.UNDO]: Record<string, never>;
  [INBOUND.CHANGE_COLOR]: { color: "wood" | "white" };
  [INBOUND.CHANGE_LIGHTING]: {
    preset: "none" | "studio" | "daylight" | "nightlight";
  };
  [INBOUND.TOGGLE_CAMERA]: Record<string, never>;
  /** delta > 0 = zoom in, delta < 0 = zoom out */
  [INBOUND.ZOOM_CAMERA]: { delta: number };
  [INBOUND.ORBIT_CAMERA]: {
    phase: "start" | "move" | "end" | "cancel";
    deltaX?: number;
    deltaY?: number;
    sensitivity?: number;
    restore?: boolean;
  };
  [INBOUND.SET_ROOM_DIMENSIONS]: {
    width: number;
    height: number;
    depth: number;
  };
  [INBOUND.GET_SCENE_STATE]: Record<string, never>;
  [INBOUND.SET_SCENE_STATE]: { items: Item[] };
  [INBOUND.CLEAR_SCENE]: Record<string, never>;
  [INBOUND.EDIT_ITEM_OFF]: Record<string, never>;
  [INBOUND.BATCH_DROP]: {
    items: Array<
      Item & {
        variant?: number;
        variants?: Partial<Item>[];
        targetZoneKey?: string;
      }
    >;
  };
  [INBOUND.GET_AVAILABLE_ZONES]: { types: string[]; requestId?: string };
  [INBOUND.HEALTH]: Record<string, never>;
  [INBOUND.SCREENSHOT]: Record<string, never>;
}

// ── Outbound payload types ─────────────────────────────────────
export type OutboundType = (typeof OUTBOUND)[keyof typeof OUTBOUND];

export interface OutboundPayloads {
  [OUTBOUND.READY]: { timestamp: number };
  [OUTBOUND.INIT]: { timestamp: number };
  [OUTBOUND.ITEM_ADDED]: { item: Item };
  [OUTBOUND.ITEM_REMOVED]: { id: string };
  [OUTBOUND.ITEM_MOVED]: { id: string; position: [number, number, number] };
  [OUTBOUND.ITEM_SELECTED]: { id: string; item: Item };
  [OUTBOUND.ITEM_DESELECTED]: { id: string };
  [OUTBOUND.EDIT_ITEM_ON]: { id: string; item: Item };
  [OUTBOUND.EDIT_ITEM_OFF]: { id: string };
  [OUTBOUND.COLOR_CHANGED]: { color: "wood" | "white" };
  [OUTBOUND.LIGHTING_CHANGED]: { preset: string };
  [OUTBOUND.CAMERA_CHANGED]: { type: "perspective" | "orthographic" };
  [OUTBOUND.SCENE_CLEARED]: { timestamp: number };
  [OUTBOUND.SCENE_STATE]: { items: Item[]; color: "wood" | "white" };
  [OUTBOUND.AVAILABLE_ZONES]: {
    requestId?: string;
    zones: Record<
      string,
      Array<{
        zoneKey: string;
        worldPosition: [number, number, number];
        zone: DropZone;
      }>
    >;
  };
  [OUTBOUND.BATCH_DROP_COMPLETE]: {
    results: Array<{ item: string; ok: boolean }>;
    totalAdded: number;
    totalFailed: number;
  };
  [OUTBOUND.ITEM_ADD_FAILED]: { item: string; reason: string };
  [OUTBOUND.ERROR]: { message: string; code?: string };
  [OUTBOUND.HEALTH_OK]: { timestamp: number };
  [OUTBOUND.SCREENSHOT]: { dataUrl: string };
  [OUTBOUND.VIEW_MODE_EXIT]: { reason: "escape" };
}
