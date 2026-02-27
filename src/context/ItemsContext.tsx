import * as THREE from "three";

import { DropZone, Item } from "../types/Item";
import { useEffect, useRef, useState } from "react";
import { useGLTF, useTexture } from "@react-three/drei";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import React from "react";
import { preloadFont } from "troika-three-text";
import { useCustomization } from "./CustomizationContext";
import { useLoader } from "@react-three/fiber";

const EPSILON = 0.001;

const availableItems: Item[] = [
    {

        id: "spalliera-base",
        name: "Libreria small",
        model: "spalliera-base",
        description: "Libreria con 3 ripiani, disponibile in due larghezze: 60cm e 80cm",
        type: "object",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 0,
        minZ: 0,
        maxZ: 0,
        // snaps: [0.625, 0.025, 0.025],
        snaps: [0.025, 0.025, 0.025],
        helpers: [
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.4, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.325, 0.15],
                scale: [0.6, 0.000, 0.3],
            },

            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.6875, 0.2875],
                rotation: [0, 0, 0],
                scale: [0.026, 0.026, 0.026],
                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.6385, 0.6875, 0.2875],
                rotation: [0, 0, 0],
                scale: [0.026, 0.026, 0.026],
                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            }
        ],
        behaviors: [
            {
                type: "avoidCollision",
                rules: {
                    targets: ["spalliera-base"],
                    offset: [0, 0, 0],
                }
            },
            {
                type: "hideGroupItem",
                rules: {
                    targets: ["spalliera-base"],
                    position: [0, 0, 0],
                    offset: [0.01, 0, 0],
                    index: 0,
                }
            }
        ],
        items: [
            {
                id: "spalliera-base",
                name: "Spalliera base libreria small",
                model: "spalliera-base",
                position: [0, 0, 0],
            },
            {
                id: "11",
                name: "Spalliera base libreria small",
                model: "spalliera-base",
                position: [.625, 0, 0],
            },
            {
                id: "15",
                name: "Connettore 60cm",
                model: "connettore60",
                position: [.025, .15, 0],
            },
            {
                id: "16",
                name: "Connettore 60cm",
                model: "connettore60",
                position: [.025, .6, 0],
            },
        ],
        variants: [
            {
                name: "60cm",
                helpers: [
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.625, 0.15],
                        scale: [0.6, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.55, 0.15],
                        scale: [0.6, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.475, 0.15],
                        scale: [0.6, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.4, 0.15],
                        scale: [0.6, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.325, 0.15],
                        scale: [0.6, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.25, 0.15],
                        scale: [0.6, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.175, 0.15],
                        scale: [0.6, 0.000, 0.3],
                    },
                    {
                        id: "mount-point",
                        name: "Mount point",
                        model: "mount-point",
                        position: [0.0125, 0.6875, 0.2875],
                        rotation: [0, 0, 0],
                        scale: [0.026, 0.026, 0.026],
                        minY: 0,
                        maxY: 0,
                        snaps: [0.025, 0.025, 0.025],
                    },
                    {
                        id: "mount-point",
                        name: "Mount point",
                        model: "mount-point",
                        position: [0.6385, 0.6875, 0.2875],
                        rotation: [0, 0, 0],
                        scale: [0.026, 0.026, 0.026],
                        minY: 0,
                        maxY: 0,
                        snaps: [0.025, 0.025, 0.025],
                    }
                ],
                behaviors: [
                    {
                        type: "avoidCollision",
                        rules: {
                            targets: ["spalliera-base"],
                            offset: [0, 0, 0],
                        }
                    },
                    {
                        type: "hideGroupItem",
                        rules: {
                            targets: ["spalliera-base"],
                            position: [0, 0, 0],
                            offset: [0.01, 0, 0],
                            index: 0,
                        }
                    }
                ],
                items: [
                    {
                        id: "spalliera-base",
                        name: "Spalliera base libreria small",
                        model: "spalliera-base",
                        position: [0, 0, 0],
                    },
                    {
                        id: "11",
                        name: "Spalliera base libreria small",
                        model: "spalliera-base",
                        position: [.625, 0, 0],
                    },
                    {
                        id: "15",
                        name: "Connettore 60cm",
                        model: "connettore60",
                        position: [.025, .15, 0],
                    },
                    {
                        id: "16",
                        name: "Connettore 60cm",
                        model: "connettore60",
                        position: [.025, .6, 0],
                    },
                ],
            },
            {
                name: "80cm",
                helpers: [
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.625, 0.15],
                        scale: [0.8, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.55, 0.15],
                        scale: [0.8, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.475, 0.15],
                        scale: [0.8, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.4, 0.15],
                        scale: [0.8, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.325, 0.15],
                        scale: [0.8, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.25, 0.15],
                        scale: [0.8, 0.000, 0.3],
                    },
                    {
                        id: "appoggio-mensola",
                        model: "appoggio-mensola",
                        position: [0.325, 0.175, 0.15],
                        scale: [0.8, 0.000, 0.3],
                    },
                    {
                        id: "mount-point",
                        name: "Mount point",
                        model: "mount-point",
                        position: [0.0125, 0.6875, 0.2875],
                        rotation: [0, 0, 0],
                        scale: [0.026, 0.026, 0.026],
                        minY: 0,
                        maxY: 0,
                        snaps: [0.025, 0.025, 0.025],
                    },
                    {
                        id: "mount-point",
                        name: "Mount point",
                        model: "mount-point",
                        position: [0.8385, 0.6875, 0.2875],
                        rotation: [0, 0, 0],
                        scale: [0.026, 0.026, 0.026],
                        minY: 0,
                        maxY: 0,
                        snaps: [0.025, 0.025, 0.025],
                    }
                ],
                items: [
                    {
                        id: "spalliera-base",
                        name: "Spalliera base libreria small",
                        model: "spalliera-base",
                        position: [0, 0, 0],
                    },
                    {
                        id: "11",
                        name: "Spalliera base libreria small",
                        model: "spalliera-base",
                        position: [.825, 0, 0],
                    },
                    {
                        id: "15",
                        name: "Connettore 80cm",
                        model: "connettore80",
                        position: [.025, .15, 0],
                    },
                    {
                        id: "16",
                        name: "Connettore 80cm",
                        model: "connettore80",
                        position: [.025, .6, 0],
                    },
                ]
            },
        ],
    },

    {
        id: "spalliera-base",
        name: "Libreria small",
        model: "spalliera-base",
        description: "Libreria con 3 ripiani, larghezza 60cm",
        type: "object",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 0,
        minZ: 0,
        maxZ: 0,
        // snaps: [0.625, 0.025, 0.025],
        snaps: [0.025, 0.025, 0.025],
        helpers: [
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.625, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.55, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.475, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.4, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.325, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.25, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.175, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.6875, 0.2875],
                rotation: [0, 0, 0],
                scale: [0.026, 0.026, 0.026],
                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.6385, 0.6875, 0.2875],
                rotation: [0, 0, 0],
                scale: [0.026, 0.026, 0.026],
                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            }
        ],
        behaviors: [
            {
                type: "avoidCollision",
                rules: {
                    targets: ["spalliera-base"],
                    offset: [0, 0, 0],
                }
            },
            {
                type: "hideGroupItem",
                rules: {
                    targets: ["spalliera-base"],
                    position: [0, 0, 0],
                    offset: [0.01, 0, 0],
                    index: 0,
                }
            }
        ],
        items: [
            {
                id: "spalliera-base",
                name: "Spalliera base libreria small",
                model: "spalliera-base",
                position: [0, 0, 0],
            },
            {
                id: "11",
                name: "Spalliera base libreria small",
                model: "spalliera-base",
                position: [.625, 0, 0],
            },
            {
                id: "15",
                name: "Connettore 60cm",
                model: "connettore60",
                position: [.025, .15, 0],
            },
            {
                id: "16",
                name: "Connettore 60cm",
                model: "connettore60",
                position: [.025, .6, 0],
            },
        ]
    },
    {
        id: "modulo-medium",
        name: "Kit evolutivo medium",
        description: "Utilizzato per ampliare la libreria small",
        model: "spalliera",
        type: "object",
        position: [0, .05, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 100,
        minZ: 0,
        maxZ: 0,
        snaps: [0.025, 0.025, 0.025],
        behaviors: [
            {
                type: "initialPosition",
                passed: false,
                rules: {
                    targets: ["spalliera-base"],
                    position: [.625, 0, 0],
                    offset: [0, .75, 0],
                }
            },
            {
                type: "addItem",
                content: {
                    connectedInfo: "Verrà aggiunto in automatico un connettore per unire le due spalliere una sopra l'altra",
                },
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0.0125, -0.0125, 0.285],
                    position: [0, -.05, 0],
                },
                items: [
                    {
                        id: "16",
                        name: "Mensola 60",
                        model: "connettore-sponde",
                        position: [0, -0.05, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
            {
                type: "addItem",
                content: {
                    connectedInfo: "Verrà aggiunto in automatico un connettore per unire le due spalliere una sopra l'altra",
                },
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0.6385, -0.0125, 0.285],
                    position: [0, -.05, 0],
                },
                items: [
                    {
                        id: "16",
                        name: "Mensola 60",
                        model: "connettore-sponde",
                        position: [0.625, -0.05, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
        ],
        items: [
            {
                id: "modulo-medium",
                name: "Kit evolutivo medium",
                description: "Utilizzato per ampliare la libreria small",
                model: "spalliera",
                position: [0, 0, 0],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0,
                maxY: 100,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "2",
                name: "spalliera",
                model: "spalliera",
                position: [.625, 0, 0],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            },
            // {
            //     id: "2",
            //     name: "Mensola 60",
            //     model: "mensola60",
            //     position: [.025, .1, 0.025],
            //     rotation: [0, 0, 0],
            //     scale: [1, 1, 1],
            //     minY: 0.025,
            //     maxY: 100,
            //     snaps: [0.025, 0.075, 0.025],
            // },
            // {
            //     id: "2",
            //     name: "Mensola 60",
            //     model: "mensola60",
            //     position: [.025, .4, 0.025],
            //     rotation: [0, 0, 0],
            //     scale: [1, 1, 1],
            //     minY: 0.025,
            //     maxY: 100,
            //     snaps: [0.025, 0.075, 0.025],
            // },
            // {
            //     id: "2",
            //     name: "Mensola 60",
            //     model: "mensola60",
            //     position: [.025, .775, 0.025],
            //     rotation: [0, 0, 0],
            //     scale: [1, 1, 1],
            //     minY: 0.025,
            //     maxY: 100,
            //     snaps: [0.025, 0.075, 0.025],
            // },
            {
                id: "2",
                name: "Mensola 60",
                model: "connettore60",
                position: [.025, .15, 0],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0.025,
                maxY: 100,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "2",
                name: "Mensola 60",
                model: "connettore60",
                position: [.025, .6, 0],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0.025,
                maxY: 100,
                snaps: [0.025, 0.025, 0.025],
            },
            // {
            //     id: "2",
            //     name: "connettore",
            //     model: "connettore-sponde",
            //     position: [0, -0.05, 0],
            //     rotation: [0, 0, 0],
            //     scale: [1, 1, 1],
            //     minY: 0.025,
            //     maxY: 100,
            //     snaps: [0.025, 0.025, 0.025],
            // },
            // {
            //     id: "2",
            //     name: "connettore",
            //     model: "connettore-sponde",
            //     position: [.625, -0.05, 0],
            //     rotation: [0, 0, 0],
            //     scale: [1, 1, 1],
            //     minY: 0.025,
            //     maxY: 100,
            //     snaps: [0.025, 0.025, 0.025],
            // },
        ]
    },
    {
        id: "modulo-large",
        name: "Kit evolutivo large",
        description: "Utilizzato per ampliare la libreria, da affiancare al modulo medium",
        model: "spalliera",
        position: [0, .05, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 100,
        minZ: 0,
        maxZ: 0,
        snaps: [0.025, 0.025, 0.025],
        behaviors: [
            {
                type: "initialPosition",
                passed: false,
                rules: {
                    targets: ["spalliera"],
                    position: [.625, 0, 0],
                    offset: [.1, 0, 0],
                }
            }
        ],
        items: [
            {
                id: "modulo-large",
                name: "Kit evolutivo large",
                description: "Utilizzato per ampliare la libreria, da affiancare al modulo medium",
                model: "spalliera",
                position: [0, .05, 0],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0,
                maxY: 100,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "2",
                name: "Mensola 60",
                model: "mensola60",
                position: [.025, .1, 0.025],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0.025,
                maxY: 100,
                snaps: [0.025, 0.075, 0.025],
            },
            {
                id: "2",
                name: "Mensola 60",
                model: "mensola60",
                position: [.025, .4, 0.025],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0.025,
                maxY: 100,
                snaps: [0.025, 0.075, 0.025],
            },
            {
                id: "2",
                name: "Mensola 60",
                model: "mensola60",
                position: [.025, .775, 0.025],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0.025,
                maxY: 100,
                snaps: [0.025, 0.075, 0.025],
            },
            {
                id: "2",
                name: "Mensola 60",
                model: "connettore60",
                position: [.025, .15, 0],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0.025,
                maxY: 100,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "2",
                name: "Mensola 60",
                model: "connettore60",
                position: [.025, .6, 0],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
                minY: 0.025,
                maxY: 100,
                snaps: [0.025, 0.025, 0.025],
            },

        ]
    },
    {
        id: "mensola60",
        name: "Mensola 60cm",
        model: "mensola60",
        position: [.0, 0, .025],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0.025,
        maxY: 100,
        minZ: 0,
        maxZ: 0,
        snaps: [0.001, 0.001, 0.001],

        behaviors: [
            // {
            //     type: "avoidCollision",
            //     rules: {
            //         targets: ["spalliera-base", "spalliera"],
            //         offset: [-0, 0, 0],
            //     },
            // },
            {
                type: "checkHelper",
                rules: {
                    targets: ["appoggio-mensola"],
                    position: [-0, 0, 0],
                    offset: [0.3, 0, 0],
                    scale: [0.02, 0.02, 0.02],
                },
            },
            {
                type: "snapToHelper",
                rules: {
                    targets: ["appoggio-mensola"],
                    position: [0, 0, 0],
                    offset: [0.3, 0, 0],
                    scale: [0.02, 0.02, 0.02],
                },
            },
            {
                type: "avoidCollision",
                rules: {
                    targets: ["mensola60"],
                    offset: [-0, 0, 0],
                },
            },
        ],
    },
    {
        id: "mensola-base60",
        name: "Mensola Libreria small 60",
        description: "Mensola da 60cm, utilizzata per la libreria small. Può essere posizionata sia in orizzontale che in verticale, ,",
        model: "mensola-base60",
        position: [.0, 0, .025],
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
            }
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
            }
        ]
    },
    {
        id: "4",
        name: "Mensola 80cm",
        model: "mensola80",
        position: [.0, 0, .025],
        rotation: [0, 0, 0],
        scale: [.2, 1, 1],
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
                }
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
            }
        ],
    },
    {
        id: "3",
        name: "Base libreria",
        description: "Lato della struttura base della libreria, posizionabile a 60cm o 80cm di distanza.",
        model: "spalliera-base",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 0,
        minZ: 0,
        maxZ: 0,
        snaps: [0.025, 0.025, 0.025],
        helpers: [
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.2, 0.025],
                rotation: [0, 0, 0],

                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.575, 0.025],
                rotation: [0, 0, 0],
                scale: [0.026, 0.026, 0.026],
                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.6875, 0.2875],
                rotation: [0, 0, 0],
                scale: [0.026, 0.026, 0.026],
                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            }
        ],
        behaviors: [
            {
                type: "addItem",
                label: "60 cm",
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0, 0.2, 0.025],
                    position: [.6375, 0, 0],
                },
                items: [
                    {
                        id: "15",
                        name: "Mensola 60",
                        model: "connettore60",
                        position: [.025, .2, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
            {
                type: "addItem",
                label: "60 cm",
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0, 0.575, 0.025],
                    position: [.6375, 0, 0],
                },
                items: [
                    {
                        id: "15",
                        name: "Mensola 60",
                        model: "connettore60",
                        position: [.025, .575, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
            {
                type: "addItem",
                label: "80 cm",
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0, 0.2, 0.025],
                    position: [.8375, 0, 0],
                },
                items: [
                    {
                        id: "15",
                        name: "Mensola 60",
                        model: "connettore80",
                        position: [.025, .2, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
            {
                type: "addItem",
                label: "80 cm",
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0, 0.575, 0.025],
                    position: [.8375, 0, 0],
                },
                items: [
                    {
                        id: "15",
                        name: "Mensola 80",
                        model: "connettore80",
                        position: [.025, .575, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
        ],
    },
    {
        id: "spalliera",
        name: "Spalliera",
        description: "Lato per ampliare la libreria, posizionabile a 60cm o 80cm di distanza.",
        model: "spalliera",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        minZ: 0,
        maxY: 100,
        maxZ: 0,
        snaps: [0.025, 0.025, 0.025],
        helpers: [
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.15, 0.025],
                rotation: [0, 0, 0],

                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.65, 0.025],
                rotation: [0, 0, 0],

                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            },
            {
                id: "mount-point",
                name: "Mount point",
                model: "mount-point",
                position: [0.0125, 0.8375, 0.3],
                rotation: [0, 0, 0],

                minY: 0,
                maxY: 0,
                snaps: [0.025, 0.025, 0.025],
            }
        ],

        behaviors: [
            {
                type: "addItem",
                content: {
                    connectedInfo: "Verrà aggiunto in automatico un connettore per unire le due spalliere una sopra l'altra",
                },
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0.0125, -0.0125, 0.3],
                    position: [0, -.05, 0],
                },
                items: [
                    {
                        id: "16",
                        name: "Mensola 60",
                        model: "connettore-sponde",
                        position: [0, -0.05, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
            {
                type: "addItem",
                content: {
                    connectedInfo: "Verrà aggiunto in automatico un connettore di sostegno per unire i pezzi",
                },
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0, 0.15, 0.025],
                    position: [.6375, 0, 0],
                },
                items: [
                    {
                        id: "15",
                        name: "Mensola 60",
                        model: "connettore60",
                        position: [.025, .15, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
            {
                type: "addItem",
                content: {
                    connectedInfo: "Verrà aggiunto in automatico un connettore di sostegno per unire i pezzi",
                },
                rules:
                {
                    targets: ["mount-point"],
                    offset: [0, 0.65, 0.025],
                    position: [.6375, 0, 0],
                },
                items: [
                    {
                        id: "15",
                        name: "Mensola 60",
                        model: "connettore60",
                        position: [.025, .65, 0],
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY: 0.025,
                        maxY: 100,
                        snaps: [0.025, 0.025, 0.025],
                    },
                ]
            },
            // {
            //     type: "addItem",
            //     rules:
            //     {
            //         targets: ["spalliera-base", "spalliera"],
            //         offset: [0.025, 0.15, 0],
            //         position: [.6, 0, 0],
            //     },
            //     items: [
            //         {
            //             id: "15",
            //             name: "Mensola 60",
            //             model: "connettore60",
            //             position: [.025, .15, 0],
            //             rotation: [0, 0, 0],
            //             scale: [1, 1, 1],
            //             minY: 0.025,
            //             maxY: 100,
            //             snaps: [0.025, 0.025, 0.025],
            //         },
            //     ]
            // },
            // {
            //     type: "addItem",
            //     rules:
            //     {
            //         targets: ["spalliera-base", "spalliera"],
            //         offset: [0.025, 0.6, 0],
            //         position: [.6, 0, 0],
            //     },
            //     items: [
            //         {
            //             id: "16",
            //             name: "Mensola 60",
            //             model: "connettore60",
            //             position: [.025, .6, 0],
            //             rotation: [0, 0, 0],
            //             scale: [1, 1, 1],
            //             minY: 0.025,
            //             maxY: 100,
            //             snaps: [0.025, 0.025, 0.025],
            //         },
            //     ]
            // },
            // {
            //     type: "addItem",
            //     rules:
            //     {
            //         targets: ["spalliera-base", "spalliera"],
            //         offset: [0, 0, 0],
            //         position: [0, -0.05, 0],
            //     },
            //     items: [
            //         {
            //             id: "16",
            //             name: "Mensola 60",
            //             model: "connettore-sponde",
            //             position: [0, -0.05, 0],
            //             rotation: [0, 0, 0],
            //             scale: [1, 1, 1],
            //             minY: 0.025,
            //             maxY: 100,
            //             snaps: [0.025, 0.025, 0.025],
            //         },
            //     ]
            // },
        ],

    },
    {
        id: "connettore60",
        name: "Connettore 60",
        model: "connettore60",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 100,
        snaps: [0.025, 0.025, 0.025],
    },
    {
        id: "connettore80",
        name: "Connettore 80",
        model: "connettore80",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 100,
        snaps: [0.025, 0.025, 0.025],
    },
    {
        id: "connettore-sponde",
        name: "Connettore sponde",
        model: "connettore-sponde",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0,
        maxY: 100,
        snaps: [0.025, 0.025, 0.025],
    },

    // ── Drop Zone items ──────────────────────────────────────────

    {
        id: "cubo-scaffale",
        name: "Cubo Scaffale",
        description: "Modulo base con zone posizionali. Si aggancia lateralmente e in alto ad altri cubi.",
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
        helpers: [
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.625, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.55, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.475, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.4, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.325, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.25, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
            {
                id: "appoggio-mensola",
                model: "appoggio-mensola",
                position: [0.325, 0.175, 0.15],
                scale: [0.6, 0.000, 0.3],
            },
        ],
        dropZones: [
            {
                direction: "cubo-right-cubo",
                offset: [0.625, 0, 0],
                acceptTypes: ["cubo"],
            },
            {
                direction: "cubo-left-cubo",
                offset: [-0.625, 0, 0],
                acceptTypes: ["cubo"],
            },

            {
                direction: "cubo-top-expansion",
                offset: [0, 0.75, 0],
                scale: [0, 0.85, 0],
                acceptTypes: ["expansion"],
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
                position: [.625, 0, 0],
            },
            {
                id: "15",
                name: "Connettore 60cm",
                model: "connettore60",
                position: [.025, .15, 0],
            },
            {
                id: "16",
                name: "Connettore 60cm",
                model: "connettore60",
                position: [.025, .6, 0],
            },
        ],
    },
    {
        id: "cubo-scaffale",
        name: "Espansione Cubo Scaffale",
        description: "Modulo base con zone posizionali. Si aggancia lateralmente e in alto ad altri cubi.",
        model: "spalliera-base",
        type: "object",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        minY: 0.75,
        maxY: 100,
        minZ: 0,
        maxZ: 0,
        snaps: [0.025, 0.025, 0.025],
        zoneType: "expansion",
        movementMode: "free",
        dropZones: [
            {
                direction: "expansion-right-expansion",
                offset: [0.625, 0, 0],
                acceptTypes: ["expansion"],
            },
            {
                direction: "expansion-left-expansion",
                offset: [-0.625, 0, 0],
                acceptTypes: ["expansion"],
            },
            {
                direction: "expansion-top-expansion",
                offset: [0, 0.7, 0],
                acceptTypes: ["expansion"],
            },
            // {
            //     direction: "bottom",
            //     offset: [0, -0.85, 0],
            //     acceptTypes: ["expansion"],
            // },
            {
                direction: "expansion-bottom-cubo",
                offset: [0, -0.75, 0],
                scale: [0, 0.7, 0],
                acceptTypes: ["cubo"],
            },
        ],
        items: [
            {
                id: "modulo-medium",
                name: "Kit evolutivo medium",
                description: "Utilizzato per ampliare la libreria small",
                model: "spalliera",
                position: [0, 0, 0],

            },
            {
                id: "2",
                name: "spalliera",
                model: "spalliera",
                position: [.625, 0, 0],

            },

            {
                id: "2",
                name: "Mensola 60",
                model: "connettore60",
                position: [.025, .15, 0],

            },
            {
                id: "2",
                name: "Mensola 60",
                model: "connettore60",
                position: [.025, .6, 0],

            },




        ],
    },
    {
        id: "mensola-deco",
        name: "Mensola Decorativa",
        description: "Mensola posizionabile liberamente o nelle zone compatibili. Se rilasciata fuori zona rimane dov'e.",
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
];


type ItemsContextType = {
    items: Item[];
    prevState: Array<Item[] | null>;

    undo: () => void;
    setItems: React.Dispatch<React.SetStateAction<Item[]>>;
    addItem: (item: Omit<Item, "id">) => void;
    getAvailableItems: () => Item[];

    selectedItems: string[];
    setSelectedItems: React.Dispatch<React.SetStateAction<string[]>>;
    updateSelectedItems: (id?: string) => void;


    groupItems: (parentId: string, childItems: string[]) => void;
    ungroupItems: (parentId: string) => void;

    removeItem: (id: string) => void;
    updateItems: () => void;
    editItem: (id: string, updatedFields: Partial<Item>, update?: boolean) => void;

    lastEdit: number;
    setLastEdit: React.Dispatch<React.SetStateAction<number>>;

    movingItemId?: string | null;
    setMovingItemId?: React.Dispatch<React.SetStateAction<string | null>>;
    getItemType: (id: string | null) => string | null;

    hoveredDropZoneKey?: string | null;
    setHoveredDropZoneKey?: React.Dispatch<React.SetStateAction<string | null>>;
};


const ItemsContext = React.createContext<ItemsContextType>({} as ItemsContextType);

export const ItemsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [items, setItems] = React.useState<Item[]>([]);
    const [selectedItems, setSelectedItems] = React.useState<string[]>([]);
    const [lastEdit, setLastEdit] = React.useState<number>(Date.now());

    const [movingItemId, setMovingItemId] = React.useState<string | null>(null);
    const [hoveredDropZoneKey, setHoveredDropZoneKey] = React.useState<string | null>(null);
    const [prevState, setPrevState] = React.useState<Array<Item[] | null>>([]);

    // useEffect(() => {
    //     console.log("Items updated:", items);

    //     prevState?.push([items]);
    //     if (prevState.length > 10) {
    //         prevState.shift();
    //     }
    //     setPrevState([...prevState]);
    // }, [items]);

    const undo = () => {
        // const currentState = prevState.pop();
        const lastState = prevState.pop();
        if (lastState) {
            setItems(lastState || []);
            setPrevState([...prevState]);
        }
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                undo();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [prevState]);
    // Preload dei modelli GLB
    useEffect(() => {
        availableItems.forEach(item => {
            useLoader.preload(GLTFLoader, `/assets/models/libreria/${item.model}.glb`);
        });


        useGLTF.preload(`/assets/models/props/cuscino.glb`);
        useGLTF.preload(`/assets/models/props/peluche-foca.glb`);
        useGLTF.preload(`/assets/models/props/peluche-ornitorinco.glb`);
        useGLTF.preload(`/assets/models/props/peluche-palla.glb`);
        useGLTF.preload(`/assets/models/props/poltrona.glb`);
        useGLTF.preload(`/assets/models/props/sgabello-v2.glb`);
        useGLTF.preload(`/assets/models/props/tv.glb`);
        useGLTF.preload(`/assets/omino.glb`);
        useGLTF.preload(`/assets/models/piante.glb`);




        useTexture.preload([
            '/assets/textures/Wood_032_basecolor.png',
            '/assets/textures/Wood_032_height.png',
            '/assets/textures/Wood_032_normal.png',
            '/assets/textures/Wood_032_roughness.png',
            '/assets/textures/Wood_032_ambientOcclusion.png',
        ]);
        useTexture.preload([
            '/assets/textures/floor/wood_floor_diff_4k.jpg',
            '/assets/textures/floor/wood_floor_disp_4k.png',
            '/assets/textures/floor/wood_floor_rough_4k.exr'
        ]);
        useTexture.preload([
            '/assets/textures/wall/beige_wall_001_diff_4k.jpg',
            '/assets/textures/wall/beige_wall_001_disp_4k.png',
            '/assets/textures/wall/beige_wall_001_rough_4k.jpg'
        ]);


        // Preload del font di Troika (usato da <Text> in DimensionLine)
        preloadFont(
            { characters: '0123456789., m' },
            () => { /* font pronto */ }
        );
    }, []);

    const removeItem = (id: string) => {
        colliderBoxes.delete(id);
        setPrevState(prev => [...prev, items]);

        setItems(prevItems => {

            const newItems = prevItems.filter(item => item.id !== id);
            return newItems;
        });
        setSelectedItems(prevSelected => prevSelected.filter(selectedId => selectedId !== id));
        setLastEdit(prev => prev + 1);
    };

    const editItem = (id: string, updatedFields: Partial<Item>, update = true) => {
        setPrevState(prev => [...prev, items]);

        setItems(prevItems => prevItems.map(item => item.id === id ? { ...item, ...updatedFields } : item));
        if (update) {
            setLastEdit(prev => prev + 1);
        }
    }

    const addItem = (item: Omit<Item, "id">) => {
        let position = item.position || [0, 0, 0];

        // Auto-placement: if item has a zoneType, find the rightmost available zone
        if (item.zoneType) {
            const zones = findAvailableZones(item.zoneType);
            if (zones.length > 0) {
                position = zones[0].worldPosition;
            } else {
                // Check if there are ANY zones for this type in the scene (even occupied ones)
                let zonesExist = false;
                for (const [, entry] of dropZoneBoxes) {
                    if (entry.zone.acceptTypes.includes(item.zoneType!)) {
                        zonesExist = true;
                        break;
                    }
                }

                if (zonesExist && item.movementMode === "zone-locked") {
                    // Zones exist but all occupied: don't insert zone-locked item
                    console.warn("No available zones for zone-locked item:", item.name);
                    return;
                }
                // If no zones exist at all, allow placement at default position (first item of this type)
            }
        }

        const newItem: Item = {
            ...item,
            id: Date.now().toString(),
            position: position as [number, number, number],
            items: item.items ? item.items.map(child => ({ ...child, id: Date.now().toString() + Math.random().toString() })) : [],
            helpers: item.helpers ? item.helpers.map(child => ({ ...child, id: Date.now().toString() + Math.random().toString() })) : [],
            dropZones: item.dropZones ? [...item.dropZones] : undefined,

        };
        setPrevState(prev => [...prev, items]);
        setItems(prevItems => [...prevItems, newItem]);
        setLastEdit(prev => prev + 1);
    };


    const ungroupItems = (parentId: string) => {
        setPrevState(prev => [...prev, items]);
        console.log("Ungrouping", parentId);
        console.log("Ungrouping", items);
        const parent = items.find(item => item.id === parentId);
        if (!parent || !parent.items) return;
        console.log("Ungrouping", parent);
        const childItems = parent.items.map(child => ({ ...child, position: child.position.map((coord, index) => coord + parent.position[index]) as [number, number, number] }));
        setItems(prevItems => [...prevItems.filter(item => item.id !== parentId), { ...parent, items: [] }, ...childItems]);
    };

    const groupItems = (parentId: string, childItems: string[]) => {
        setPrevState(prev => [...prev, items]);
        const childrens = items.filter(item => childItems.some(childId => childId === item.id));
        const parent = items.find(item => item.id === parentId);

        if (!parent) return;

        const updatedParent = {
            ...parent,
            items: [...(parent.items || []), ...childrens.map(child => ({ ...child, position: child.position.map((coord, index) => coord - parent.position[index]) as [number, number, number], selected: false }))]
        };

        colliderBoxes.delete(parentId);
        childItems.forEach(childId => colliderBoxes.delete(childId));
        setItems(prevItems => prevItems.map(item => item.id === parentId ? updatedParent : item).filter(item => !childItems.some(childId => childId === item.id)));
    };


    const updateSelectedItems = (id?: string) => {
        if (!id) {
            setSelectedItems(items.filter(item => item.selected).map(item => item.id));
        } else {
            items.forEach(item => {
                item.selected = item.id === id ? item.selected : false;
            });
            setSelectedItems(selectedItems.includes(id) ? [] : [id]);
        }
    };

    const updateItems = () => {
        setItems(prevItems => [...prevItems]);
    };

    const getItemType = (id: string | null) => {
        if (!id) return null;
        const item = items.find(item => item.id === id);
        return item ? item.model : null;
    }



    return (
        <ItemsContext.Provider value={{ items, setItems, addItem, editItem, getAvailableItems: () => availableItems, selectedItems, setSelectedItems, updateSelectedItems, groupItems, ungroupItems, removeItem, updateItems, lastEdit, setLastEdit, movingItemId, setMovingItemId, hoveredDropZoneKey, setHoveredDropZoneKey, prevState, undo, getItemType }}>
            {children}
        </ItemsContext.Provider>
    );
};

export const useItems = () => React.useContext(ItemsContext);




const colliderBoxes = new Map<string, THREE.Box3>();
const helpersBoxes = new Map<string, THREE.Box3>();

type DropZoneEntry = {
    box: THREE.Box3;
    zone: DropZone;
    parentId: string;
    parentPosition: [number, number, number];
};
const dropZoneBoxes = new Map<string, DropZoneEntry>();

const findAvailableZones = (zoneType: string, excludeItemId?: string): Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> => {
    const available: Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> = [];

    for (const [zoneKey, entry] of dropZoneBoxes) {
        if (!entry.zone.acceptTypes.includes(zoneType)) continue;

        // Check if zone is already occupied by another collider
        let occupied = false;
        for (const [colliderId, colliderBox] of colliderBoxes) {
            if (colliderId === excludeItemId) continue;
            if (colliderId === entry.parentId) continue;
            if (colliderBox.intersectsBox(entry.box)) {
                occupied = true;
                break;
            }
        }
        if (occupied) continue;

        const center = entry.box.getCenter(new THREE.Vector3());
        available.push({
            zoneKey,
            worldPosition: [entry.box.min.x, entry.box.min.y, entry.box.min.z],
            zone: entry.zone,
        });
    }

    // Sort by X descending (rightmost first)
    available.sort((a, b) => b.worldPosition[0] - a.worldPosition[0]);
    return available;
};


const computeBoundingBox = (
    object: THREE.Object3D,
    shrinkX = 0.01,
    shrinkY = 0.005,
    shrinkZ = 0.01
) => {
    const box = new THREE.Box3().setFromObject(object);

    const size = new THREE.Vector3();
    box.getSize(size);

    const halfX = size.x / 2;
    const halfY = size.y / 2;
    const halfZ = size.z / 2;

    const sx = Math.min(shrinkX, halfX);
    const sy = Math.min(shrinkY, halfY);
    const sz = Math.min(shrinkZ, halfZ);

    box.min.x += sx;
    box.max.x -= sx;

    box.min.y += sy;
    box.max.y -= sy;

    box.min.z += sz;
    box.max.z -= sz;

    box.expandByScalar(-EPSILON);

    return box;
};

const hasOverlapWithOthers = (id: string, box: THREE.Box3, boxes: Map<string, THREE.Box3> = colliderBoxes, multiple = false) => {
    const otherToReturn = [];
    for (const [otherId, otherBox] of boxes) {
        // const otherItem = availableItems.find(item => item.id === otherId);
        // if (models.length > 0 && !models.includes(otherItem?.model || "")) continue;
        if (otherId === id) continue;
        if (otherBox.intersectsBox(box)) {
            if (multiple) {
                otherToReturn.push(otherId);
            } else {
                return otherId;
            }
        }
    }
    return multiple ? otherToReturn : null;
};


export { colliderBoxes, helpersBoxes, dropZoneBoxes, computeBoundingBox, hasOverlapWithOthers, findAvailableZones };