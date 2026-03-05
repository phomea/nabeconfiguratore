import * as THREE from "three";

import { COLLISION, DROP_ZONE } from "../config/config";
import { DropZone, Item } from "../types/Item";
import { EXTRA_MODELS, FLOOR_TEXTURES, FONT_PRELOAD_CHARS, MODEL_BASE_PATH, PROP_MODELS, WALL_TEXTURES, WOOD_TEXTURES } from "../config/assets";
import { useEffect, useRef, useState } from "react";
import { useGLTF, useTexture } from "@react-three/drei";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import React from "react";
import { availableItems } from "../config/availableItems";
import { preloadFont } from "troika-three-text";
import { useLoader } from "@react-three/fiber";

export type { Item } from "../types/Item";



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

    const undo = () => {
        const lastState = prevState.pop();
        if (lastState) {
            claimedZoneKeys.clear();
            zoneOccupants.clear();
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

    // Preload assets (models, textures, fonts)
    useEffect(() => {
        // Library item models
        availableItems.forEach(item => {
            useLoader.preload(GLTFLoader, `${MODEL_BASE_PATH}/${item.model}.glb`);
        });

        // Prop & extra models
        PROP_MODELS.forEach(m => useGLTF.preload(`/assets/models/${m}.glb`));
        EXTRA_MODELS.forEach(m => useGLTF.preload(`/assets/${m}.glb`));

        // Textures
        useTexture.preload(Object.values(WOOD_TEXTURES));
        useTexture.preload([...FLOOR_TEXTURES]);
        useTexture.preload([...WALL_TEXTURES]);

        // Font (used by <Text> in DimensionLine)
        preloadFont(
            { characters: FONT_PRELOAD_CHARS },
            () => { /* font ready */ }
        );
    }, []);

    const removeItem = (id: string) => {
        claimedZoneKeys.clear();
        for (const [zk, occupantId] of zoneOccupants) {
            if (occupantId === id) { zoneOccupants.delete(zk); break; }
        }
        colliderBoxes.delete(id);
        setPrevState(prev => [...prev, items]);
        setItems(prevItems => prevItems.filter(item => item.id !== id));
        setSelectedItems(prevSelected => prevSelected.filter(selectedId => selectedId !== id));
        setLastEdit(prev => prev + 1);
    };

    const editItem = (id: string, updatedFields: Partial<Item>, update = true) => {
        // setPrevState(prev => [...prev, items]);

        setItems(prevItems => {
            let updatedItems = prevItems.map(item =>
                item.id === id ? { ...item, ...updatedFields } : item
            );

            // Cascade position changes to items in drop zones
            if (updatedFields.position) {
                const oldItem = prevItems.find(i => i.id === id);
                if (oldItem) {
                    const dx = updatedFields.position[0] - oldItem.position[0];
                    const dy = updatedFields.position[1] - oldItem.position[1];
                    const dz = updatedFields.position[2] - oldItem.position[2];

                    if (dx !== 0 || dy !== 0 || dz !== 0) {
                        // BFS: find all descendants recursively
                        const descendants = new Set<string>();
                        const queue = [id];
                        while (queue.length > 0) {
                            const pid = queue.shift()!;
                            for (const childId of findItemsInDropZones(pid, [id, movingItemId || ""])) {
                                if (!descendants.has(childId)) {
                                    descendants.add(childId);
                                    queue.push(childId);
                                }
                            }
                        }

                        if (descendants.size > 0) {
                            const deltaVec = new THREE.Vector3(dx, dy, dz);

                            updatedItems = updatedItems.map(item => {
                                if (!descendants.has(item.id)) return item;
                                return {
                                    ...item,
                                    position: [
                                        item.position[0] + dx,
                                        item.position[1] + dy,
                                        item.position[2] + dz,
                                    ] as [number, number, number],
                                };
                            });

                            // Update collider boxes synchronously (for smooth drag)
                            for (const childId of descendants) {
                                const box = colliderBoxes.get(childId);
                                if (box) box.translate(deltaVec);
                            }

                            // Update drop zone boxes of descendants
                            for (const [, entry] of dropZoneBoxes) {
                                if (descendants.has(entry.parentId)) {
                                    entry.box.translate(deltaVec);
                                    entry.parentPosition = [
                                        entry.parentPosition[0] + dx,
                                        entry.parentPosition[1] + dy,
                                        entry.parentPosition[2] + dz,
                                    ];
                                }
                            }
                        }
                    }
                }
            }

            return updatedItems;
        });

        if (update) {
            setLastEdit(prev => prev + 1);
        }
    }

    const addItem = (item: Omit<Item, "id">) => {
        let position = item.position || [0, 0, 0];
        let placedZoneKey: string | null = null;

        // Auto-placement: if item has a zoneType, find the rightmost available zone
        if (item.zoneType) {
            const zones = findAvailableZones(item.zoneType, items);
            if (zones.length > 0) {
                position = zones[0].worldPosition;
                placedZoneKey = zones[0].zoneKey;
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
                    console.warn("No available zones for zone-locked item:", item.name);
                    return;
                }
            }
        }

        const now = Date.now().toString();
        const newItem: Item = {
            ...item,
            id: now,
            position: position as [number, number, number],
            items: item.items ? item.items.map(child => ({ ...child, id: now + Math.random().toString() })) : [],
            helpers: item.helpers ? item.helpers.map(child => ({ ...child, id: now + Math.random().toString() })) : [],
            dropZones: item.dropZones ? [...item.dropZones] : undefined,
        };

        if (placedZoneKey) {
            claimedZoneKeys.add(placedZoneKey);
            zoneOccupants.set(placedZoneKey, newItem.id!);
        }

        setPrevState(prev => [...prev, items]);
        setItems(prevItems => [...prevItems, newItem]);
        setLastEdit(prev => prev + 1);
    };

    const ungroupItems = (parentId: string) => {
        setPrevState(prev => [...prev, items]);
        const parent = items.find(item => item.id === parentId);
        if (!parent || !parent.items) return;
        const childItems = parent.items.map(child => ({
            ...child,
            position: child.position.map((coord, index) => coord + parent.position[index]) as [number, number, number]
        }));
        setItems(prevItems => [
            ...prevItems.filter(item => item.id !== parentId),
            { ...parent, items: [] },
            ...childItems
        ]);
    };

    const groupItems = (parentId: string, childItems: string[]) => {
        setPrevState(prev => [...prev, items]);
        const childrens = items.filter(item => childItems.some(childId => childId === item.id));
        const parent = items.find(item => item.id === parentId);
        if (!parent) return;

        const updatedParent = {
            ...parent,
            items: [
                ...(parent.items || []),
                ...childrens.map(child => ({
                    ...child,
                    position: child.position.map((coord, index) => coord - parent.position[index]) as [number, number, number],
                    selected: false
                }))
            ]
        };

        colliderBoxes.delete(parentId);
        childItems.forEach(childId => colliderBoxes.delete(childId));
        setItems(prevItems =>
            prevItems
                .map(item => item.id === parentId ? updatedParent : item)
                .filter(item => !childItems.includes(item.id))
        );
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


// ─── Module-level collision data structures ─────────────────────
const colliderBoxes = new Map<string, THREE.Box3>();
const helpersBoxes = new Map<string, THREE.Box3>();
const claimedZoneKeys = new Set<string>();

export type DropZoneEntry = {
    box: THREE.Box3;
    zone: DropZone;
    parentId: string;
    parentPosition: [number, number, number];
};
const dropZoneBoxes = new Map<string, DropZoneEntry>();
const zoneOccupants = new Map<string, string>();

// ─── Zone utility functions ─────────────────────────────────────

/** Find all items placed in cascade-enabled drop zones of the given parent */
const findItemsInDropZones = (parentId: string, excludeIds?: string[]): string[] => {

    const childIds: string[] = [];
    for (const [zoneKey, itemId] of zoneOccupants) {
        const entry = dropZoneBoxes.get(zoneKey);
        if (!entry) continue;
        if (entry.parentId !== parentId) continue;
        if (!entry.zone.cascade) continue;
        if (excludeIds && excludeIds.includes(itemId)) continue;
        if (!childIds.includes(itemId)) {
            childIds.push(itemId);
        }
    }
    return childIds;
};

/**
 * Check if a zone is occupied by a compatible item.
 * Shared logic used by findAvailableZones, findOverlappingDropZone, and DropZoneHelper.
 */
const isZoneOccupied = (
    entry: DropZoneEntry,
    excludeIds: string[],
    sceneItems?: Item[],
): boolean => {
    const expandedBox = entry.box.clone().expandByScalar(DROP_ZONE.occupationExpand);

    // Check collider box intersection
    for (const [colliderId, colliderBox] of colliderBoxes) {
        if (excludeIds.includes(colliderId)) continue;
        if (colliderId === entry.parentId) continue;
        if (colliderBox.intersectsBox(expandedBox)) {
            if (sceneItems) {
                const occupyingItem = sceneItems.find(i => i.id === colliderId);
                if (occupyingItem?.zoneType && entry.zone.acceptTypes.includes(occupyingItem.zoneType)) {
                    return true;
                }
            } else {
                return true;
            }
        }
    }

    // Check via zoneOccupants (occupant's collider box against expanded zone)
    for (const [, occupantId] of zoneOccupants) {
        if (excludeIds.includes(occupantId)) continue;
        if (occupantId === entry.parentId) continue;
        const occupantBox = colliderBoxes.get(occupantId);
        if (!occupantBox) continue;
        if (occupantBox.intersectsBox(expandedBox)) {
            if (sceneItems) {
                const occupyingItem = sceneItems.find(i => i.id === occupantId);
                if (occupyingItem?.zoneType && entry.zone.acceptTypes.includes(occupyingItem.zoneType)) {
                    return true;
                }
            } else {
                return true;
            }
        }
    }

    return false;
};

const findAvailableZones = (
    zoneType: string,
    sceneItems: Item[] = [],
    excludeItemId?: string,
): Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> => {
    const available: Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> = [];
    const excludeIds = excludeItemId ? [excludeItemId] : [];

    for (const [zoneKey, entry] of dropZoneBoxes) {
        if (!entry.zone.acceptTypes.includes(zoneType)) continue;
        if (claimedZoneKeys.has(zoneKey)) continue;
        if (isZoneOccupied(entry, excludeIds, sceneItems)) continue;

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

// ─── Collision utility functions ────────────────────────────────

const computeBoundingBox = (
    object: THREE.Object3D,
    shrinkX = COLLISION.shrink.x,
    shrinkY = COLLISION.shrink.y,
    shrinkZ = COLLISION.shrink.z,
) => {
    const box = new THREE.Box3().setFromObject(object);
    const size = new THREE.Vector3();
    box.getSize(size);

    const sx = Math.min(shrinkX, size.x / 2);
    const sy = Math.min(shrinkY, size.y / 2);
    const sz = Math.min(shrinkZ, size.z / 2);

    box.min.x += sx;
    box.max.x -= sx;
    box.min.y += sy;
    box.max.y -= sy;
    box.min.z += sz;
    box.max.z -= sz;

    box.expandByScalar(-COLLISION.epsilon);
    return box;
};

const hasOverlapWithOthers = (
    id: string,
    box: THREE.Box3,
    boxes: Map<string, THREE.Box3> = colliderBoxes,
    multiple = false,
) => {
    const otherToReturn: string[] = [];
    for (const [otherId, otherBox] of boxes) {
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


export { colliderBoxes, helpersBoxes, dropZoneBoxes, zoneOccupants, isZoneOccupied, computeBoundingBox, hasOverlapWithOthers, findAvailableZones };
