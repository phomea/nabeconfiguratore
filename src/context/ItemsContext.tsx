import * as THREE from "three";

import { DropZone, Item } from "../types/Item";
import { useEffect, useRef, useState } from "react";
import { useGLTF, useTexture } from "@react-three/drei";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import React from "react";
import { availableItems } from "../config/availableItems";
import { preloadFont } from "troika-three-text";
import { useCustomization } from "./CustomizationContext";
import { useLoader } from "@react-three/fiber";

const EPSILON = 0.001;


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
        claimedZoneKeys.clear();
        // Remove this item from zone occupancy
        for (const [zk, occupantId] of zoneOccupants) {
            if (occupantId === id) { zoneOccupants.delete(zk); break; }
        }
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
                            for (const childId of findItemsInDropZones(pid)) {
                                if (!descendants.has(childId)) {
                                    descendants.add(childId);
                                    queue.push(childId);
                                }
                            }
                        }

                        if (descendants.size > 0) {
                            const deltaVec = new THREE.Vector3(dx, dy, dz);

                            // Update React positions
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

        // Mark this zone as claimed so subsequent addItem calls skip it
        // (before StillItem mounts and the real collider box is registered)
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
const claimedZoneKeys = new Set<string>();

type DropZoneEntry = {
    box: THREE.Box3;
    zone: DropZone;
    parentId: string;
    parentPosition: [number, number, number];
};
const dropZoneBoxes = new Map<string, DropZoneEntry>();
// Explicit mapping: zoneKey → itemId (set when items are placed into zones)
const zoneOccupants = new Map<string, string>();

// Find all items placed in cascade-enabled drop zones of the given parent
const findItemsInDropZones = (parentId: string): string[] => {
    const childIds: string[] = [];
    for (const [zoneKey, itemId] of zoneOccupants) {
        const entry = dropZoneBoxes.get(zoneKey);
        if (!entry) continue;
        if (entry.parentId !== parentId) continue;
        if (!entry.zone.cascade) continue;
        if (!childIds.includes(itemId)) {
            childIds.push(itemId);
        }
    }
    return childIds;
};

const findAvailableZones = (zoneType: string, sceneItems: Item[] = [], excludeItemId?: string): Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> => {
    const available: Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> = [];

    for (const [zoneKey, entry] of dropZoneBoxes) {
        if (!entry.zone.acceptTypes.includes(zoneType)) continue;

        // Skip zones claimed by a recent addItem (before StillItem mounts)
        if (claimedZoneKeys.has(zoneKey)) continue;

        // Check if zone is already occupied by a compatible item
        // Expand zone box slightly to handle thin zones (e.g. z-scale 0.001)
        const expandedBox = entry.box.clone().expandByScalar(0.02);
        let occupied = false;
        for (const [colliderId, colliderBox] of colliderBoxes) {
            if (colliderId === excludeItemId) continue;
            if (colliderId === entry.parentId) continue;
            if (colliderBox.intersectsBox(expandedBox)) {
                // Only count as occupied if the item has a zoneType matching acceptTypes
                const occupyingItem = sceneItems.find(i => i.id === colliderId);
                if (occupyingItem?.zoneType && entry.zone.acceptTypes.includes(occupyingItem.zoneType)) {
                    occupied = true;
                    break;
                }
            }
        }
        // Also check via zoneOccupants: use occupant's collider box against expanded zone
        if (!occupied) {
            for (const [, occupantId] of zoneOccupants) {
                if (excludeItemId && occupantId === excludeItemId) continue;
                if (occupantId === entry.parentId) continue;
                const occupantBox = colliderBoxes.get(occupantId);
                if (!occupantBox) continue;
                if (occupantBox.intersectsBox(expandedBox)) {
                    const occupyingItem = sceneItems.find(i => i.id === occupantId);
                    if (occupyingItem?.zoneType && entry.zone.acceptTypes.includes(occupyingItem.zoneType)) {
                        occupied = true;
                        break;
                    }
                }
            }
        }

        if (occupied) continue;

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


export { colliderBoxes, helpersBoxes, dropZoneBoxes, zoneOccupants, computeBoundingBox, hasOverlapWithOthers, findAvailableZones };