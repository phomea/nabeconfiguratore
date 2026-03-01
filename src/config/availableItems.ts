import { Item } from "../types/Item";

export const availableItems: Item[] = [
  // ── Drop Zone items ──────────────────────────────────────────

  {
    id: "cubo-scaffale",
    name: "Cubo Scaffale",
    description:
      "Modulo base con zone posizionali. Si aggancia lateralmente e in alto ad altri cubi.",
    model: "spalliera-base",
    type: "object",
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    minY: 0,
    maxY: 0,
    minZ: 0,
    maxZ: 0,
    snaps: [0.025, 0.025, 0.025],
    zoneType: "cubo",
    movementMode: "zone-locked",
    showQuotes: true,
    behaviors: [
      {
        type: "hideGroupItem",
        rules: {
          targets: ["spalliera-base"],
          position: [0, 0, 0],
          offset: [0.01, 0, 0],
          index: 0,
        },
      },
    ],
    helpers: [
      // {
      //   id: "appoggio-mensola",
      //   model: "appoggio-mensola",
      //   position: [0.325, 0.625, 0.15],
      //   scale: [0.6, 0.0, 0.3],
      // },
      // {
      //   id: "appoggio-mensola",
      //   model: "appoggio-mensola",
      //   position: [0.325, 0.55, 0.15],
      //   scale: [0.6, 0.0, 0.3],
      // },
      // {
      //   id: "appoggio-mensola",
      //   model: "appoggio-mensola",
      //   position: [0.325, 0.475, 0.15],
      //   scale: [0.6, 0.0, 0.3],
      // },
      // {
      //   id: "appoggio-mensola",
      //   model: "appoggio-mensola",
      //   position: [0.325, 0.4, 0.15],
      //   scale: [0.6, 0.0, 0.3],
      // },
      // {
      //   id: "appoggio-mensola",
      //   model: "appoggio-mensola",
      //   position: [0.325, 0.325, 0.15],
      //   scale: [0.6, 0.0, 0.3],
      // },
      // {
      //   id: "appoggio-mensola",
      //   model: "appoggio-mensola",
      //   position: [0.325, 0.25, 0.15],
      //   scale: [0.6, 0.0, 0.3],
      // },
      // {
      //   id: "appoggio-mensola",
      //   model: "appoggio-mensola",
      //   position: [0.325, 0.175, 0.15],
      //   scale: [0.6, 0.0, 0.3],
      // },
    ],
    dropZones: [
      {
        direction: "cubo-right-cubo",
        offset: [0.625, 0, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["cubo"],
      },
      {
        direction: "cubo-left-cubo",
        offset: [-0.625, 0, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["cubo"],
      },

      {
        direction: "cubo-top-expansion",
        offset: [0, 0.84, 0.01],
        scale: [0, 0.85, 0.001],
        acceptTypes: ["expansion"],
      },
      {
        direction: "cubo-top-left-expansion",
        offset: [-0.625, 0.84, 0.01],
        scale: [0, 0.85, 0.001],
        acceptTypes: ["expansion"],
      },
      {
        direction: "cubo-top-right-expansion",
        offset: [0.625, 0.84, 0.01],
        scale: [0, 0.85, 0.001],
        acceptTypes: ["expansion"],
      },

      {
        direction: "appoggio-mensola-1",
        acceptTypes: ["mensola"],
        cascade: true,
        offset: [0.025, 0.625, 0.025],
        scale: [0.6, 0.001, 0.3],
      },
      {
        direction: "appoggio-mensola-2",
        acceptTypes: ["mensola"],
        cascade: true,
        offset: [0.025, 0.55, 0.0025],
        scale: [0.6, 0.001, 0.3],
      },
      {
        direction: "appoggio-mensola-3",
        acceptTypes: ["mensola"],
        cascade: true,
        offset: [0.025, 0.475, 0.025],
        scale: [0.6, 0.001, 0.3],
      },
      {
        direction: "appoggio-mensola-4",
        acceptTypes: ["mensola"],
        cascade: true,
        offset: [0.025, 0.4, 0.025],
        scale: [0.6, 0.001, 0.3],
      },
      {
        direction: "appoggio-mensola-5",
        acceptTypes: ["mensola"],
        cascade: true,
        offset: [0.025, 0.325, 0.025],
        scale: [0.6, 0.001, 0.3],
      },
      {
        direction: "appoggio-mensola-6",
        acceptTypes: ["mensola"],
        cascade: true,
        offset: [0.025, 0.25, 0.025],
        scale: [0.6, 0.001, 0.3],
      },
      {
        direction: "appoggio-mensola-7",
        acceptTypes: ["mensola"],
        cascade: true,
        offset: [0.025, 0.175, 0.025],
        scale: [0.6, 0.001, 0.3],
      },
    ],
    items: [
      {
        id: "spalliera-base",
        name: "Spalliera base",
        model: "spalliera-base",
        position: [0, 0, 0],
      },
      {
        id: "11",
        name: "Spalliera base",
        model: "spalliera-base",
        position: [0.625, 0, 0],
      },
      {
        id: "15",
        name: "Connettore 60cm",
        model: "connettore60",
        position: [0.025, 0.312, 0],
      },
      {
        id: "16",
        name: "Connettore 60cm",
        model: "connettore60",
        position: [0.025, 0.648, 0],
      },
    ],
  },
  {
    id: "cubo-scaffale",
    name: "Espansione Cubo Scaffale",
    description:
      "Modulo base con zone posizionali. Si aggancia lateralmente e in alto ad altri cubi.",
    model: "spalliera-base",
    type: "object",
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    minY: 0.84,
    maxY: 100,
    minZ: 0,
    maxZ: 0,
    snaps: [0.025, 0.025, 0.025],
    zoneType: "expansion",
    movementMode: "free",
    showQuotes: true,
    behaviors: [
      {
        type: "hideGroupItem",
        rules: {
          targets: ["spalliera-base"],
          position: [0, 0, 0],
          offset: [0.01, 0, 0],
          index: 0,
        },
      },
    ],
    dropZones: [
      {
        direction: "expansion-right-expansion",
        offset: [0.625, 0, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["expansion"],
      },
      {
        direction: "expansion-left-expansion",
        offset: [-0.625, 0, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["expansion"],
      },
      {
        direction: "expansion-top-expansion",
        offset: [0, 0.9, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["expansion"],
      },
      {
        direction: "expansion-top-left-expansion",
        offset: [-0.625, 0.9, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["expansion"],
      },
      {
        direction: "expansion-top-right-expansion",
        offset: [0.625, 0.9, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["expansion"],
      },

      {
        direction: "expansion-right-expansion-mini",
        offset: [0.625, 0, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["expansion-mini"],
        snapToZone: [true, false, true],
      },
      {
        direction: "expansion-left-expansion-mini",
        offset: [-0.625, 0, 0.01],
        scale: [0, 0, 0.001],
        acceptTypes: ["expansion-mini"],
        snapToZone: [true, false, true],
        cascade: true,
      },

      // {
      //     direction: "bottom",
      //     offset: [0, -0.85, 0],
      //     acceptTypes: ["expansion"],
      // },
      {
        direction: "expansion-bottom-cubo",
        offset: [0, -0.84, 0.01],
        scale: [0, 0.7, 0.001],
        acceptTypes: ["cubo"],
      },
      {
        direction: "expansion-bottom-left-cubo",
        offset: [-0.625, -0.84, 0.01],
        scale: [0, 0.7, 0.001],
        acceptTypes: ["cubo"],
      },
      {
        direction: "expansion-bottom-right-cubo",
        offset: [0.625, -0.84, 0.01],
        scale: [0, 0.7, 0.001],
        acceptTypes: ["cubo"],
      },
    ],
    items: [
      {
        id: "modulo-medium",
        name: "Kit evolutivo medium",
        description: "Utilizzato per ampliare la libreria small",
        model: "spalliera-b",
        position: [0, 0, 0],
      },
      {
        id: "2",
        name: "spalliera",
        model: "spalliera-b",
        position: [0.625, 0, 0],
      },

      {
        id: "2",
        name: "Mensola 60",
        model: "connettore60",
        position: [0.025, 0.055, 0],
      },
      {
        id: "2",
        name: "Mensola 60",
        model: "connettore60",
        position: [0.025, 0.875, 0],
      },
    ],
  },
  {
    id: "espansione-mini",
    name: "Espansione Mini",
    description:
      "Modulo base con zone posizionali. Si aggancia lateralmente e in alto ad altri cubi.",
    model: "spalliera-base",
    type: "object",
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    minY: 0.84,
    maxY: 100,
    minZ: 0,
    maxZ: 0,
    snaps: [0.025, 0.025, 0.025],
    zoneType: "expansion-mini",
    movementMode: "free",
    showQuotes: true,
    behaviors: [
      {
        type: "hideGroupItem",
        rules: {
          targets: ["spalliera-b"],
          position: [0, 0, 0],
          offset: [0.01, 0, 0],
          index: 0,
        },
      },
    ],
    dropZones: [],
    items: [
      {
        id: "spalliera-mini",
        name: "Spalliera mini",
        description: "Utilizzato per ampliare la libreria small",
        model: "spalliera-mini",
        position: [0, 0, 0],
      },
      {
        id: "spalliera-mini",
        name: "Spalliera mini",
        model: "spalliera-mini",
        position: [0.625, 0, 0],
      },

      {
        id: "2",
        name: "Mensola 60",
        model: "connettore60",
        position: [0.025, 0.31, 0],
      },
    ],
  },
  {
    id: "mensola-deco",
    name: "Mensola Decorativa",
    description:
      "Mensola posizionabile liberamente o nelle zone compatibili. Se rilasciata fuori zona rimane dov'e.",
    model: "mensola60",
    position: [0, 0, 0.025],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    minY: 0,
    maxY: 100,
    minZ: 0,
    maxZ: 0,
    snaps: [0.025, 0.025, 0.025],
    zoneType: "mensola-deco",
    movementMode: "free",
  },

  {
    id: "mensola60",
    name: "Mensola 60cm",
    model: "mensola60",
    position: [0.0, 0, 0.025],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    minY: 0.025,
    maxY: 100,
    minZ: 0,
    maxZ: 0,
    zoneType: "mensola",
    snaps: [0.001, 0.001, 0.001],
    movementMode: "zone-locked",
    behaviors: [
      // {
      //   type: "checkHelper",
      //   rules: {
      //     targets: ["appoggio-mensola"],
      //     position: [-0, 0, 0],
      //     offset: [0.3, 0, 0],
      //     scale: [0.02, 0.02, 0.02],
      //   },
      // },
      // {
      //   type: "snapToHelper",
      //   rules: {
      //     targets: ["appoggio-mensola"],
      //     position: [0, 0, 0],
      //     offset: [0.3, 0, 0],
      //     scale: [0.02, 0.02, 0.02],
      //   },
      // },
      {
        type: "avoidCollision",
        rules: {
          targets: ["mensola60"],
          offset: [-0, 0, 0],
        },
      },
      {
        type: "showDistances",
        rules: {
          targets: ["mensola60"],
          axis: "y",
          offset: [0, 0, 0.15],
        },
      },
    ],
  },
  {
    id: "mensola-base60",
    name: "Mensola Libreria small 60",
    description:
      "Mensola da 60cm, utilizzata per la libreria small. Può essere posizionata sia in orizzontale che in verticale, ,",
    model: "mensola-base60",
    position: [0.0, 0, 0.025],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    minY: 0.025,
    maxY: 100,
    minZ: 0.025,
    maxZ: 0,
    snaps: [0.025, 0.025, 0.025],
    transformIndex: 0,
    behaviors: [
      {
        type: "checkCollision",
        passed: false,
        rules: {
          targets: ["spalliera-base", "spalliera"],
          position: [-0, 0, 0],
          offset: [-0, 0, 0],
        },
      },
      {
        type: "checkCollision",
        passed: false,

        rules: {
          targets: ["spalliera-base", "spalliera"],
          position: [0.6, 0, 0],
          offset: [0, 0, 0],
        },
      },
    ],
    transforms: [
      {
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0.025,
        maxY: 100,
        minZ: 0.025,
        maxZ: 0,
        snaps: [0.025, 0.025, 0.25],
      },
      {
        rotation: [Math.PI / 2, Math.PI, 0],
        scale: [1, 1, 1],
        minY: 0.025,
        maxY: 100,
        minZ: 0.025,
        maxZ: 1,
        snaps: [0.025, 0.025, 0.1],
      },
    ],
  },
  {
    id: "4",
    name: "Mensola 80cm",
    model: "mensola80",
    position: [0.0, 0, 0.025],
    rotation: [0, 0, 0],
    scale: [0.2, 1, 1],
    minY: 0.025,
    maxY: 100,
    maxZ: 0,
    minZ: 0,
    snaps: [0.025, 0.025, 0.025],
    behaviors: [
      {
        type: "moveItem",
        rules: {
          targets: ["spalliera-base", "spalliera"],
          position: [-0.5, 0, 0],
          offset: [0, 0, 0],
        },
      },
      {
        type: "checkCollision",
        passed: false,

        rules: {
          targets: ["spalliera-base", "spalliera"],
          position: [-0, 0, 0],
          offset: [-0, 0, 0],
        },
      },
      {
        type: "checkCollision",
        passed: false,

        rules: {
          targets: ["spalliera-base", "spalliera"],
          position: [0.8, 0, 0],
          offset: [0, 0, 0],
        },
      },
    ],
  },
];
