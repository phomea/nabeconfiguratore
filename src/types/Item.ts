export type ItemTransform = {
  selected?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  minY?: number | undefined;
  maxY?: number | undefined;
  minX?: number | undefined;
  maxX?: number | undefined;
  minZ?: number | undefined;
  maxZ?: number | undefined;
  snaps?: [number, number, number];
};

export type IItemInfo = {
  name?: string;
  type?: string;
  description?: string;
  slug?: string;
  model?: string;
};

export type DropZone = {
  direction: string;
  /** Optional manual key to group alternative drop zones that represent the same physical slot. */
  slotKey?: string;
  /**
   * If this zone exists in the scene, overlapping zones become unavailable
   * for the listed incoming `zoneType`s even when not physically occupied.
   */
  blocksAvailabilityForTypes?: string[];
  /**
   * Minimum overlap (x, y, z in world units) required to activate
   * `blocksAvailabilityForTypes`. Useful to ignore tiny intentional overlaps.
   */
  blocksAvailabilityMinOverlap?: [number, number, number];
  offset: [number, number, number];
  scale?: [number, number, number];
  snapToZone?: [boolean, boolean, boolean];
  acceptTypes: string[];
  cascade?: boolean;
  /** When true, items placed in this zone are also removed when the parent item is deleted. */
  deleteOnParentRemove?: boolean;
};

export type ItemMetaValue =
  | string
  | number
  | boolean
  | null
  | ItemMetaValue[]
  | { [key: string]: ItemMetaValue };

export type ItemMeta = Record<string, ItemMetaValue>;

export type ObjectEditModeSettings = {
  /** Enables dedicated object edit mode for this root object. */
  enabled?: boolean;
  /** Locks direct editing of items attached via cascade drop zones unless mode is active. */
  lockCascadeChildren?: boolean;
  /** Extra world-space padding used while framing the object in edit mode. */
  cameraPadding?: number;
};

export type ItemBehaviorType =
  | "addItem"
  | "checkCollision"
  | "checkHelper"
  | "moveItem"
  | "initialPosition"
  | "snapToHelper"
  | "showDistances"
  | "avoidCollision"
  | "addMeta"
  | (string & {});

export type ItemBehaviorRules = {
  targets: string[];
  position?: [number, number, number];
  offset?: [number, number, number];
  axis?: "x" | "y" | "z";
  scale?: [number, number, number];
  index?: number;
  key?: string;
  onSuccess?: ItemMetaValue;
  onFail?: ItemMetaValue;
  [key: string]: unknown;
};

export type IItemBehavior = {
  passed?: boolean;
  type: ItemBehaviorType;
  label?: string;
  content?: {
    connectedInfo: string;
  };
  rules: ItemBehaviorRules;
  items?: Partial<Item>[];
};

export type ItemMenuVisibility = "selected" | "hovered" | "always" | "never";

export type Item = {
  id?: string;
  modelId?: string;

  variant?: number;
  variantLocked?: boolean;
  variants?: Partial<Item>[];

  menuVisibility?: ItemMenuVisibility;
  meta?: ItemMeta;
  objectEditMode?: ObjectEditModeSettings;

  transformIndex?: number;
  transforms?: ItemTransform[];
  helpers?: Partial<Item>[];
  behaviors?: IItemBehavior[];
  items?: Partial<Item>[];
  showQuotes?: boolean;

  movementMode?: "free" | "zone-locked";
  zoneType?: string;
  targetZoneKey?: string;
  dropZones?: DropZone[];
} & ItemTransform &
  IItemInfo;
