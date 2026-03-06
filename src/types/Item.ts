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
  offset: [number, number, number];
  scale?: [number, number, number];
  snapToZone?: [boolean, boolean, boolean];
  acceptTypes: string[];
  cascade?: boolean;
};

export type IItemBehavior = {
  passed?: boolean;
  type: string;
  label?: string;
  content?: {
    connectedInfo: string;
  };
  rules: {
    targets: string[];
    position?: [number, number, number];
    offset?: [number, number, number];
    axis?: "x" | "y" | "z";
    scale?: [number, number, number];
    index?: number;
  };
  items?: Partial<Item>[];
};

export type ItemMenuVisibility = "selected" | "hovered" | "always" | "never";

export type Item = {
  id?: string;

  variant?: number;
  variantLocked?: boolean;
  variants?: Partial<Item>[];

  menuVisibility?: ItemMenuVisibility;
  hideFromCart?: boolean;

  transformIndex?: number;
  transforms?: ItemTransform[];
  helpers?: Partial<Item>[];
  behaviors?: IItemBehavior[];
  items?: Partial<Item>[];
  showQuotes?: boolean;

  movementMode?: "free" | "zone-locked";
  zoneType?: string;
  dropZones?: DropZone[];
} & ItemTransform &
  IItemInfo;
