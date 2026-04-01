import * as THREE from "three";

import { COLLISION, DROP_ZONE } from "../config/config";
import { DropZone, Item } from "../types/Item";
import { EXTRA_MODELS, FLOOR_TEXTURES, FONT_PRELOAD_CHARS, MODEL_BASE_PATH, PRELOAD_MODELS, PROP_MODELS, WALL_TEXTURES, WOOD_TEXTURES } from "../config/assets";
import { invalidate, useLoader } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useGLTF, useProgress, useTexture } from "@react-three/drei";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import React from "react";
import { availableItems as internalAvailableItems } from "../config/availableItems";
import { preloadFont } from "troika-three-text";

export type { Item } from "../types/Item";



type ItemsContextType = {
    availableItems: Item[];
    setAvailableItems: React.Dispatch<React.SetStateAction<Item[]>>;
    items: Item[];
    prevState: Array<Item[] | null>;

    undo: () => void;
    setItems: React.Dispatch<React.SetStateAction<Item[]>>;
    addItem: (item: Partial<Pick<Item, "id">> & Omit<Item, "id">, options?: { targetZoneKey?: string }) => string | false;
    batchAddItems: (
        items: Array<Partial<Pick<Item, "id">> & Omit<Item, "id"> & { targetZoneKey?: string }>,
        onComplete?: (results: Array<{ item: Partial<Pick<Item, "id">> & Omit<Item, "id"> & { targetZoneKey?: string }; ok: boolean }>) => void,
    ) => void;
    getAvailableItems: () => Item[];

    selectedItems: string[];
    setSelectedItems: React.Dispatch<React.SetStateAction<string[]>>;
    updateSelectedItems: (id?: string) => void;
    selectOnlyItem: (id: string) => void;

    groupItems: (parentId: string, childItems: string[]) => void;
    ungroupItems: (parentId: string) => void;

    removeItem: (id: string) => void;
    updateItems: () => void;
    snapItemToZone: (itemId: string, zoneKey: string) => boolean;
    editItem: (
        id: string,
        updatedFields: Partial<Item>,
        update?: boolean,
        options?: { previousPosition?: [number, number, number] }
    ) => void;

    lastEdit: number;
    setLastEdit: React.Dispatch<React.SetStateAction<number>>;

    movingItemId?: string | null;
    setMovingItemId?: React.Dispatch<React.SetStateAction<string | null>>;
    getItemType: (id: string | null) => string | null;
    getCascadeDescendantIds: (parentId: string, excludeIds?: string[]) => string[];
    getObjectEditLockParentId: (itemId: string | null) => string | null;
    isItemLockedByObjectEditMode: (itemId: string | null) => boolean;
    isItemEditable: (itemId: string | null) => boolean;
    objectEditModeParentId: string | null;
    isObjectEditModeActive: boolean;
    enterObjectEditMode: (parentId: string) => void;
    exitObjectEditMode: () => void;

    hoveredDropZoneKey?: string | null;
    setHoveredDropZoneKey?: React.Dispatch<React.SetStateAction<string | null>>;
};


const ItemsContext = React.createContext<ItemsContextType>({} as ItemsContextType);

/** Build the initial scene synchronously so no useEffect / async loop is needed. */
const buildInitialScene = (): Item[] => {
    return [];
    const templateIds = ["cubo-scaffale", "mensola-montessoriana"];
    const templates = templateIds.flatMap(templateId =>
        availableItems.filter(i => i.id === templateId).map(item => ({
            ...item,
            ...item.variants ? item.variants[item.variant ?? 0] : {},
        }))
    );

    const items: Item[] = [];

    for (const template of templates) {
        let position: [number, number, number] = template.position
            ? [...template.position] as [number, number, number]
            : [0, 0, 0];

        // Auto-placement: if item has a zoneType, find a matching drop zone
        // in the items we already built (processed sequentially).
        if (template.zoneType) {
            for (const existing of items) {
                const zone = existing.dropZones?.find(z =>
                    z.acceptTypes.includes(template.zoneType!)
                );
                if (zone) {
                    position = [
                        existing.position[0] + zone.offset[0],
                        existing.position[1] + zone.offset[1],
                        existing.position[2] + zone.offset[2],
                    ];
                    break;
                }
            }
        }

        const newId = createRuntimeId();
        const pfx = `${newId}-child-`;
        items.push({
            ...template,
            id: newId,
            position,
            items: template.items
                ? template.items.map((c, i) => ({ ...c, id: `${pfx}i-${i}-${Math.random().toString(36).slice(2, 8)}` }))
                : [],
            helpers: template.helpers
                ? template.helpers.map((c, i) => ({ ...c, id: `${pfx}h-${i}-${Math.random().toString(36).slice(2, 8)}` }))
                : [],
            dropZones: template.dropZones ? [...template.dropZones] : undefined,
        });
    }

    return items;
}



const createRuntimeId = (): string =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const ItemsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [items, setItems] = React.useState<Item[]>(buildInitialScene);
    const [selectedItems, setSelectedItems] = React.useState<string[]>([]);
    const [lastEdit, setLastEdit] = React.useState<number>(Date.now());
    const [availableItems, setAvailableItems] = React.useState<Item[]>(internalAvailableItems);

    // const { active, loaded, total } = useProgress()


    const [movingItemId, setMovingItemId] = React.useState<string | null>(null);
    const [objectEditModeParentId, setObjectEditModeParentId] = React.useState<string | null>(null);
    const [hoveredDropZoneKey, setHoveredDropZoneKey] = React.useState<string | null>(null);
    const [prevState, setPrevState] = React.useState<Array<Item[] | null>>([]);
    const isMigratingRef = useRef(false);
    const isInitialLoadRef = useRef(true);
    const itemsRef = useRef(items);
    itemsRef.current = items;
    const movingItemIdRef = useRef(movingItemId);
    movingItemIdRef.current = movingItemId;
    const objectEditModeParentIdRef = useRef<string | null>(objectEditModeParentId);
    objectEditModeParentIdRef.current = objectEditModeParentId;
    const prevMovingItemIdRef = useRef<string | null>(null);

    // (batch drop uses no persistent refs — see batchAddItems below)





    useEffect(() => {
        // Force one extra render right after drag end so UI helpers/quotes
        // read the already-updated spatial maps (collider/helpers/dropzones).
        if (prevMovingItemIdRef.current && movingItemId === null) {
            // Purge possible stale transient entries (e.g. behavior-driven mounts)
            // and let components repopulate fresh spatial maps on the next tick.
            colliderBoxes.clear();
            helpersBoxes.clear();
            setLastEdit(prev => prev + 1);
        }
        prevMovingItemIdRef.current = movingItemId;
    }, [movingItemId]);


    // useEffect(() => {

    //     if (!availableItems) return;

    //     const cubo = availableItems.find(i => i.id === "cubo-scaffale");
    //     if (!cubo) return;

    //     addItem({
    //         ...cubo,
    //         ...cubo.variants ? cubo.variants[cubo.variant ?? 0] : {},
    //     });
    //     invalidate();


    //     const mensola = availableItems.find(i => i.id === "mensola-montessoriana");

    //     if (!mensola) return;
    //     setTimeout(() => {
    //         addItem({
    //             ...mensola,
    //             ...mensola.variants ? mensola.variants[mensola.variant ?? 0] : {},
    //         });
    //         invalidate();
    //     }, 1000);

    // }, []);

    useEffect(() => {
        if (!objectEditModeParentId) return;
        const activeParent = items.find((sceneItem) => sceneItem.id === objectEditModeParentId);
        if (!activeParent || !activeParent.objectEditMode?.enabled) {
            setObjectEditModeParentId(null);
        }
    }, [items, objectEditModeParentId]);


    useEffect(() => {
        if (!objectEditModeParentId && selectedItems.length > 0) {
            setItems((prevItems) => {
                const nextItems = prevItems.map((sceneItem) => {
                    const shouldSelect = false;
                    if (!!sceneItem.selected === shouldSelect) return sceneItem;
                    return { ...sceneItem, selected: shouldSelect };
                });
                setSelectedItems([]);
                return nextItems;
            });
        }
    }, [objectEditModeParentId]);
    const undo = React.useCallback(() => {
        setPrevState((prev) => {
            if (prev.length === 0) return prev;

            const lastState = prev[prev.length - 1];
            const nextHistory = prev.slice(0, -1);

            if (lastState) {
                claimedZoneKeys.clear();
                zoneOccupants.clear();
                setItems(lastState);
            }

            return nextHistory;
        });
    }, []);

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
    }, [undo]);

    // Safety migration: keep scene state coherent after config/runtime changes.
    useEffect(() => {
        if (isInitialLoadRef.current) return;
        if (isMigratingRef.current) {
            isMigratingRef.current = false;
            return;
        }

        const seen = new Set<string>();
        let changed = false;
        const remap = new Map<string, string>();

        const stripLegacyShelfSlotKey = (zone: DropZone): DropZone => {
            const isLegacyShelfSlot =
                zone.slotKey === "mensole" &&
                zone.direction.startsWith("appoggio-mensola-") &&
                zone.acceptTypes.some((t) => t === "mensola" || t === "mensola80" || t === "scrivania");

            if (!isLegacyShelfSlot) {
                return zone;
            }

            const { slotKey: _slotKey, ...zoneWithoutSlotKey } = zone;
            changed = true;
            return zoneWithoutSlotKey;
        };

        const nextItems = items.map((it) => {
            let nextItem = it;
            const currentId = nextItem.id;
            if (!currentId || seen.has(currentId)) {
                const nextId = createRuntimeId();
                if (currentId && !remap.has(currentId)) {
                    remap.set(currentId, nextId);
                }
                changed = true;
                seen.add(nextId);
                nextItem = { ...nextItem, id: nextId };
            } else {
                seen.add(currentId);
            }

            if (nextItem.dropZones?.length) {
                let dropZonesChanged = false;
                const normalizedDropZones = nextItem.dropZones.map((zone) => {
                    const normalizedZone = stripLegacyShelfSlotKey(zone);
                    if (normalizedZone !== zone) {
                        dropZonesChanged = true;
                    }
                    return normalizedZone;
                });
                if (dropZonesChanged) {
                    nextItem = { ...nextItem, dropZones: normalizedDropZones };
                }
            }

            return nextItem;
        });

        if (!changed) return;

        isMigratingRef.current = true;

        claimedZoneKeys.clear();
        zoneOccupants.clear();
        colliderBoxes.clear();
        helpersBoxes.clear();
        dropZoneBoxes.clear();

        setSelectedItems((prev) => {
            const mapped = prev.map((id) => remap.get(id) ?? id);
            return mapped.filter((id, idx) => mapped.indexOf(id) === idx);
        });
        setMovingItemId((prev) => (prev ? (remap.get(prev) ?? prev) : prev));
        setItems(nextItems);
        setLastEdit((prev) => prev + 1);

    }, [items]);



    const removeItem = React.useCallback((id: string) => {
        claimedZoneKeys.clear();

        // Collect child items that should be cascade-deleted (deleteOnParentRemove)
        const idsToRemove = new Set<string>([id]);
        const queue = [id];
        while (queue.length > 0) {
            const parentId = queue.shift()!;
            for (const [zoneKey, occupantId] of zoneOccupants) {
                if (idsToRemove.has(occupantId)) continue;
                const entry = dropZoneBoxes.get(zoneKey);
                if (!entry) continue;
                if (entry.parentId !== parentId) continue;
                if (!entry.zone.deleteOnParentRemove) continue;
                idsToRemove.add(occupantId);
                queue.push(occupantId);
            }
        }

        // Clean up spatial data for all removed items
        for (const removedId of idsToRemove) {
            const occupiedZoneKeys = [...zoneOccupants.entries()]
                .filter(([, occupantId]) => occupantId === removedId)
                .map(([zoneKey]) => zoneKey);
            occupiedZoneKeys.forEach((zoneKey) => zoneOccupants.delete(zoneKey));
            colliderBoxes.delete(removedId);
        }

        setPrevState(prev => [...prev, itemsRef.current]);
        setItems(prevItems => prevItems.filter(item => !item.id || !idsToRemove.has(item.id)));
        setSelectedItems(prevSelected => prevSelected.filter(selectedId => !idsToRemove.has(selectedId)));
        setLastEdit(prev => prev + 1);
    }, []);

    const editItem = React.useCallback((
        id: string,
        updatedFields: Partial<Item>,
        update = true,
        options?: { previousPosition?: [number, number, number] }
    ) => {
        // setPrevState(prev => [...prev, items]);

        setItems(prevItems => {
            let updatedItems = prevItems.map(item =>
                item.id === id ? { ...item, ...updatedFields } : item
            );

            // Cascade position changes to items in drop zones
            if (updatedFields.position) {
                const oldItem = prevItems.find(i => i.id === id);
                if (oldItem) {
                    const basePosition = options?.previousPosition ?? oldItem.position;
                    const dx = updatedFields.position[0] - basePosition[0];
                    const dy = updatedFields.position[1] - basePosition[1];
                    const dz = updatedFields.position[2] - basePosition[2];

                    if (dx !== 0 || dy !== 0 || dz !== 0) {
                        const deltaVec = new THREE.Vector3(dx, dy, dz);

                        // Final/snap updates must keep parent collider/dropzones aligned immediately.
                        // During live drag (update=false) parent collider is already updated externally.
                        if (update) {
                            const rootCollider = colliderBoxes.get(id);
                            if (rootCollider) {
                                rootCollider.translate(deltaVec);
                            }

                            for (const [, entry] of dropZoneBoxes) {
                                if (entry.parentId !== id) continue;
                                entry.box.translate(deltaVec);
                                entry.parentPosition = [
                                    entry.parentPosition[0] + dx,
                                    entry.parentPosition[1] + dy,
                                    entry.parentPosition[2] + dz,
                                ];
                            }
                        }

                        // BFS: find all descendants recursively
                        const descendants = new Set<string>();
                        const queue = [id];
                        while (queue.length > 0) {
                            const pid = queue.shift()!;
                            for (const childId of findItemsInDropZones(pid, [id, movingItemIdRef.current || ""])) {
                                if (!descendants.has(childId)) {
                                    descendants.add(childId);
                                    queue.push(childId);
                                }
                            }
                        }

                        // Keep helper boxes in sync with moved parent + cascade descendants.
                        const movedItemIds = new Set<string>([id, ...descendants]);
                        const movedItemPrefixes = [...movedItemIds].map((movedId) => `${movedId}-child-`);
                        const translatedHelperIds = new Set<string>();

                        for (const movedItemId of movedItemIds) {
                            const movedItem = prevItems.find(i => i.id === movedItemId);
                            if (!movedItem?.helpers?.length) continue;
                            for (const helper of movedItem.helpers) {
                                if (!helper.id) continue;
                                const helperBox = helpersBoxes.get(helper.id);
                                if (helperBox) {
                                    helperBox.translate(deltaVec);
                                    translatedHelperIds.add(helper.id);
                                }
                            }
                        }

                        // Also include helper boxes belonging to moved runtime subtrees (child ids).
                        for (const [helperId, helperBox] of helpersBoxes) {
                            if (translatedHelperIds.has(helperId)) continue;
                            const belongsToMovedTree =
                                movedItemIds.has(helperId) ||
                                movedItemPrefixes.some((prefix) => helperId.startsWith(prefix));
                            if (!belongsToMovedTree) continue;
                            helperBox.translate(deltaVec);
                            translatedHelperIds.add(helperId);
                        }

                        // Keep collider boxes of moved runtime subtrees (child ids) aligned too.
                        // Without this, scene-level quote lines can remain in previous positions.
                        for (const [colliderId, colliderBox] of colliderBoxes) {
                            if (movedItemIds.has(colliderId)) continue;
                            const belongsToMovedTree = movedItemPrefixes.some((prefix) => colliderId.startsWith(prefix));
                            if (!belongsToMovedTree) continue;
                            colliderBox.translate(deltaVec);
                        }

                        if (descendants.size > 0) {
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
    }, []);

    const addItem = React.useCallback((item: Partial<Pick<Item, "id">> & Omit<Item, "id">, options?: { targetZoneKey?: string }): string | false => {
        let position = item.position || [0, 0, 0];
        let placedZoneKey: string | null = null;

        // If a specific target zone is requested, try to use it
        if (options?.targetZoneKey) {
            const entry = dropZoneBoxes.get(options.targetZoneKey);
            if (entry && item.zoneType && entry.zone.acceptTypes.includes(item.zoneType)) {
                if (
                    !isZoneOccupied(entry, [], itemsRef.current, options.targetZoneKey, item.zoneType) &&
                    isDropZoneYCompatibleWithItem(entry, item, position as [number, number, number])
                ) {
                    position = computeDropZoneSnapPosition(entry, position as [number, number, number]);
                    placedZoneKey = options.targetZoneKey;
                }
            }
        }

        // Auto-placement: if no target zone was resolved and item has a zoneType
        if (!placedZoneKey && item.zoneType) {
            const zones = findAvailableZones(item.zoneType, itemsRef.current, undefined, item);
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
                    return false;
                }
            }
        }

        const newId = item.id || createRuntimeId();
        const childIdPrefix = `${newId}-child-`;
        const runtimeChildId = (kind: "i" | "h", idx: number) =>
            `${childIdPrefix}${kind}-${idx}-${Math.random().toString(36).slice(2, 8)}`;
        const newItem: Item = {
            ...item,
            id: newId,
            position: position as [number, number, number],
            targetZoneKey: placedZoneKey || undefined,
            // Always generate runtime-unique nested ids to avoid collisions in spatial maps.
            items: item.items ? item.items.map((child, idx) => ({ ...child, id: runtimeChildId("i", idx) })) : [],
            helpers: item.helpers ? item.helpers.map((child, idx) => ({ ...child, id: runtimeChildId("h", idx) })) : [],
            dropZones: item.dropZones ? [...item.dropZones] : undefined,
        };

        if (placedZoneKey) {
            zoneOccupants.set(placedZoneKey, newItem.id!);
        }

        setPrevState(prev => [...prev, itemsRef.current]);
        setItems(prevItems => [...prevItems, newItem]);
        setLastEdit(prev => prev + 1);
        // Run a second behavior pass on next frame, after helper/collider maps are populated.
        requestAnimationFrame(() => {
            setLastEdit(prev => prev + 1);
        });
        return newId;
    }, []);

    type BatchDropItem = Partial<Pick<Item, "id">> & Omit<Item, "id"> & { targetZoneKey?: string };

    // ── Batch drop: process items sequentially, waiting for zone registration ───
    const batchAddItems = React.useCallback((
        itemsToAdd: Array<BatchDropItem>,
        onComplete?: (results: Array<{ item: BatchDropItem; ok: boolean }>) => void,
    ) => {
        if (itemsToAdd.length === 0) {
            onComplete?.([]);
            return;
        }
        const queue = [...itemsToAdd];
        const results: Array<{ item: BatchDropItem; ok: boolean }> = [];

        const processNext = () => {
            if (queue.length === 0) {
                onComplete?.(results);
                return;
            }

            const { targetZoneKey, ...itemData } = queue.shift()!;
            const addedId = addItem(itemData, targetZoneKey ? { targetZoneKey } : undefined);
            results.push({ item: { ...itemData, targetZoneKey }, ok: !!addedId });

            if (queue.length === 0) {
                // All done, no need to wait
                onComplete?.(results);
                return;
            }

            if (!addedId) {
                // Item failed (no zones), move on immediately
                processNext();
                return;
            }

            // Wait for the added item's drop zones to be registered in dropZoneBoxes.
            // Flow: addItem → setItems → React render → StillItem useEffect computes bbox
            //   → setParentBBoxSize → React render → DropZoneHelper useLayoutEffect registers zones.
            // We poll because we need to wait for 2+ React render cycles + possible model loading.
            const hasDropZones = itemData.dropZones && itemData.dropZones.length > 0;
            if (!hasDropZones) {
                // No drop zones to wait for — just wait 2 frames for collider registration
                requestAnimationFrame(() => requestAnimationFrame(processNext));
                return;
            }

            const expectedZoneKey = `${addedId}-dz-${itemData.dropZones![0].direction}`;
            const pollForZones = () => {
                if (dropZoneBoxes.has(expectedZoneKey)) {
                    processNext();
                } else {
                    requestAnimationFrame(pollForZones);
                }
            };
            requestAnimationFrame(pollForZones);
        };

        processNext();
    }, [addItem]);

    // Unblock safety migration after the first render.
    // The initial items are built synchronously inside useState,
    // so the safety migration for that first render must be skipped.
    useEffect(() => {
        isInitialLoadRef.current = false;
    }, []);

    const ungroupItems = React.useCallback((parentId: string) => {
        setPrevState(prev => [...prev, itemsRef.current]);
        const parent = itemsRef.current.find(item => item.id === parentId);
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
    }, []);

    const groupItems = React.useCallback((parentId: string, childItems: string[]) => {
        setPrevState(prev => [...prev, itemsRef.current]);
        const childrens = itemsRef.current.filter(item => childItems.some(childId => childId === item.id));
        const parent = itemsRef.current.find(item => item.id === parentId);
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
    }, []);

    const updateSelectedItems = React.useCallback((id?: string) => {
        if (!id) {
            setItems((prevItems) => {
                setSelectedItems(prevItems.filter(item => item.selected).map(item => item.id));
                return prevItems;
            });
            return;
        }

        setItems((prevItems) => {
            const targetSelected = !!prevItems.find(item => item.id === id)?.selected;
            const nextItems = prevItems.map(item =>
                item.id === id ? item : { ...item, selected: false }
            );
            setSelectedItems(targetSelected ? [id] : []);
            return nextItems;
        });
    }, []);

    const selectOnlyItem = React.useCallback((id: string) => {
        setItems((prevItems) => {
            const nextItems = prevItems.map((sceneItem) => {
                const shouldSelect = sceneItem.id === id;
                if (!!sceneItem.selected === shouldSelect) return sceneItem;
                return { ...sceneItem, selected: shouldSelect };
            });
            setSelectedItems([id]);
            return nextItems;
        });
    }, []);

    const getCascadeDescendantIds = React.useCallback((parentId: string, excludeIds?: string[]) => {
        return Array.from(getCascadeDescendants(parentId, excludeIds));
    }, []);

    const getObjectEditLockParentId = React.useCallback((itemId: string | null) => {
        if (!itemId) return null;

        const activeParentId = objectEditModeParentIdRef.current;
        const visited = new Set<string>([itemId]);
        let cursor = itemId;

        while (true) {
            let cascadeParentId: string | null = null;
            for (const [zoneKey, occupantId] of zoneOccupants) {
                if (occupantId !== cursor) continue;
                const entry = dropZoneBoxes.get(zoneKey);
                if (!entry || !entry.zone.cascade) continue;
                cascadeParentId = entry.parentId;
                break;
            }

            if (!cascadeParentId || visited.has(cascadeParentId)) {
                return null;
            }

            visited.add(cascadeParentId);
            cursor = cascadeParentId;

            const parentItem = itemsRef.current.find((sceneItem) => sceneItem.id === cascadeParentId);
            const requiresEditMode =
                parentItem?.type === "object" &&
                parentItem.objectEditMode?.enabled &&
                (parentItem.objectEditMode?.lockCascadeChildren ?? true);

            if (!requiresEditMode) {
                continue;
            }

            if (activeParentId && activeParentId === cascadeParentId) {
                return null;
            }

            return cascadeParentId;
        }
    }, []);

    const isItemLockedByObjectEditMode = React.useCallback((itemId: string | null) => {
        return getObjectEditLockParentId(itemId) !== null;
    }, [getObjectEditLockParentId]);

    const isItemEditable = React.useCallback((itemId: string | null) => {
        if (!itemId) return false;

        const activeParentId = objectEditModeParentIdRef.current;
        if (activeParentId) {
            if (itemId === activeParentId) return true;
            const scopeDescendants = getCascadeDescendants(activeParentId);
            return scopeDescendants.has(itemId);
        }

        return getObjectEditLockParentId(itemId) === null;
    }, [getObjectEditLockParentId]);

    const enterObjectEditMode = React.useCallback((parentId: string) => {
        const parentItem = itemsRef.current.find((sceneItem) => sceneItem.id === parentId);
        if (!parentItem) return;
        if (parentItem.type !== "object") return;
        if (!parentItem.objectEditMode?.enabled) return;

        setSelectedItems([]);
        setMovingItemId(null);
        setObjectEditModeParentId(parentId);
    }, []);

    const exitObjectEditMode = React.useCallback(() => {
        setMovingItemId(null);
        setHoveredDropZoneKey(null);
        setObjectEditModeParentId(null);
    }, []);

    const updateItems = React.useCallback(() => {
        setItems(prevItems => [...prevItems]);
    }, []);

    const snapItemToZone = React.useCallback((itemId: string, zoneKey: string): boolean => {
        const activeObjectEditParentId = objectEditModeParentIdRef.current;
        if (activeObjectEditParentId && activeObjectEditParentId === itemId) {
            return false;
        }

        const sceneItems = itemsRef.current;
        const activeItem = sceneItems.find((sceneItem) => sceneItem.id === itemId);
        if (!activeItem || !activeItem.zoneType) return false;

        const entry = dropZoneBoxes.get(zoneKey);
        if (!entry) return false;
        if (!entry.zone.acceptTypes.includes(activeItem.zoneType)) return false;
        if (entry.parentId === activeItem.id) return false;

        if (isZoneOccupied(entry, [itemId], sceneItems, zoneKey, activeItem.zoneType)) {
            return false;
        }

        const currentPosition = (activeItem.position ?? [0, 0, 0]) as [number, number, number];
        if (!isDropZoneYCompatibleWithItem(entry, activeItem, currentPosition)) {
            return false;
        }

        const occupiedZoneKeys = [...zoneOccupants.entries()]
            .filter(([, occupantId]) => occupantId === itemId)
            .map(([occupiedZoneKey]) => occupiedZoneKey);
        occupiedZoneKeys.forEach((occupiedZoneKey) => zoneOccupants.delete(occupiedZoneKey));

        const snapPos = computeDropZoneSnapPosition(entry, currentPosition);

        zoneOccupants.set(zoneKey, itemId);
        editItem(itemId, { position: snapPos, selected: false, targetZoneKey: zoneKey }, true, { previousPosition: currentPosition });
        setSelectedItems((prevSelected) => prevSelected.filter((selectedId) => selectedId !== itemId));
        setHoveredDropZoneKey(null);
        return true;
    }, [editItem]);

    const getItemType = React.useCallback((id: string | null) => {
        if (!id) return null;
        const item = itemsRef.current.find(item => item.id === id);
        return item ? item.model : null;
    }, []);

    const contextValue = React.useMemo(() => ({
        items, setItems, addItem, batchAddItems, editItem,
        getAvailableItems: () => availableItems,
        setAvailableItems,
        selectedItems, setSelectedItems, updateSelectedItems, selectOnlyItem,
        groupItems, ungroupItems, removeItem, updateItems, snapItemToZone,
        lastEdit, setLastEdit,
        movingItemId, setMovingItemId,
        getCascadeDescendantIds,
        getObjectEditLockParentId,
        isItemLockedByObjectEditMode,
        isItemEditable,
        objectEditModeParentId,
        isObjectEditModeActive: !!objectEditModeParentId,
        enterObjectEditMode,
        exitObjectEditMode,
        hoveredDropZoneKey, setHoveredDropZoneKey,
        prevState, undo, getItemType
    }), [items, selectedItems, lastEdit, movingItemId, objectEditModeParentId, hoveredDropZoneKey, prevState,
        addItem, batchAddItems, editItem, updateSelectedItems, selectOnlyItem, groupItems, ungroupItems,
        removeItem, updateItems, snapItemToZone, undo, getItemType, getCascadeDescendantIds,
        getObjectEditLockParentId, isItemLockedByObjectEditMode, isItemEditable,
        enterObjectEditMode, exitObjectEditMode]);


    return (
        <ItemsContext.Provider value={contextValue}>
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
const EXCLUSIVE_ZONE_ACCEPT_TYPES = new Set(["cubo", "cubo-80", "expansion", "expansion-80", "expansion-mini"]);
const CORE_MODULE_ZONE_TYPES = new Set(["cubo", "cubo-80"]);
const EXPANSION_MODULE_ZONE_TYPES = new Set(["expansion", "expansion-80"]);
const CORE_MODULE_WIDTH: Record<string, number> = {
    cubo: 0.625,
    "cubo-80": 0.825,
};

const isStructuralZone = (zone: DropZone): boolean =>
    zone.acceptTypes.some((t) => EXCLUSIVE_ZONE_ACCEPT_TYPES.has(t));
const isCoreModuleZone = (zone: DropZone): boolean =>
    zone.acceptTypes.some((t) => CORE_MODULE_ZONE_TYPES.has(t));
const isExpansionModuleZone = (zone: DropZone): boolean =>
    zone.acceptTypes.some((t) => EXPANSION_MODULE_ZONE_TYPES.has(t));
const isExpansionMiniZone = (zone: DropZone): boolean =>
    zone.acceptTypes.includes("expansion-mini");
const getExpansionLateralSide = (direction: string): "left" | "right" | null => {
    if (direction.startsWith("expansion-left-")) return "left";
    if (direction.startsWith("expansion-right-")) return "right";
    return null;
};
const isMontessorianaShelfZone = (zone: DropZone): boolean =>
    zone.acceptTypes.includes("mensola-montessoriana") ||
    zone.direction.includes("mensola-montessoriana");
const isStandardShelfSlotZone = (zone: DropZone): boolean => {
    if (!zone.direction.startsWith("appoggio-mensola")) return false;
    if (isMontessorianaShelfZone(zone)) return false;
    return zone.acceptTypes.some((t) => t === "mensola" || t === "mensola80" || t === "scrivania");
};

// ─── Zone utility functions ─────────────────────────────────────

const stripZoneTypeSuffixFromDirection = (direction: string, acceptTypes: string[]): string => {
    const lowerDirection = direction.toLowerCase();

    for (const accepted of acceptTypes) {
        const normalizedAccepted = accepted.toLowerCase();
        const compactAccepted = normalizedAccepted.replace(/-/g, "");
        const suffixes = [`-${normalizedAccepted}`, `-${compactAccepted}`];

        for (const suffix of suffixes) {
            if (!lowerDirection.endsWith(suffix)) continue;
            const stripped = direction.slice(0, direction.length - suffix.length);
            return stripped.endsWith("-") ? stripped.slice(0, -1) : stripped;
        }
    }

    return direction;
};

const getDropZoneSlotKey = (entry: DropZoneEntry): string => {
    const slot = entry.zone.slotKey ?? stripZoneTypeSuffixFromDirection(entry.zone.direction, entry.zone.acceptTypes);
    return `${entry.parentId}::${slot}`;
};

const getBoxOverlapSize = (a: THREE.Box3, b: THREE.Box3): [number, number, number] => {
    const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
    const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
    const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
    return [overlapX, overlapY, overlapZ];
};

const AXIS_CONSTRAINT_EPS = 0.0005;

const isAxisWithinBounds = (value: number, min?: number, max?: number): boolean => {
    if (typeof min === "number" && value < min - AXIS_CONSTRAINT_EPS) return false;
    if (typeof max === "number" && value > max + AXIS_CONSTRAINT_EPS) return false;
    return true;
};

const computeDropZoneSnapPosition = (
    entry: DropZoneEntry,
    fallbackPosition: [number, number, number],
): [number, number, number] => {
    const snapToZone = entry.zone.snapToZone;
    return [
        !snapToZone || snapToZone[0] ? entry.box.min.x : fallbackPosition[0],
        !snapToZone || snapToZone[1] ? entry.box.min.y : fallbackPosition[1],
        !snapToZone || snapToZone[2] ? entry.box.min.z : fallbackPosition[2],
    ];
};

const isDropZoneYCompatibleWithItem = (
    entry: DropZoneEntry,
    item: Pick<Item, "position" | "minY" | "maxY">,
    fallbackPosition?: [number, number, number],
): boolean => {
    const hasLockedY =
        typeof item.minY === "number" &&
        typeof item.maxY === "number" &&
        Math.abs(item.maxY - item.minY) <= AXIS_CONSTRAINT_EPS;

    // Enforce Y compatibility only for items that are explicitly locked on Y
    // (e.g. base cubi with minY === maxY). For the others, drop zones can still
    // dictate placement even if their generic drag bounds are wider.
    if (!hasLockedY) {
        return true;
    }

    const basePosition = fallbackPosition ?? (item.position ?? [0, 0, 0]) as [number, number, number];
    const snapPosition = computeDropZoneSnapPosition(entry, basePosition);
    return isAxisWithinBounds(snapPosition[1], item.minY, item.maxY);
};

/** Collect recursively all items anchored in drop zones whose parent chain starts from `parentId`. */
const getAnchoredDescendants = (
    parentId: string,
    excludeIds?: string[],
    opts?: { nonStructuralOnly?: boolean },
): Set<string> => {
    const descendants = new Set<string>();
    const queue: string[] = [parentId];
    const nonStructuralOnly = !!opts?.nonStructuralOnly;

    while (queue.length > 0) {
        const currentParentId = queue.shift()!;
        for (const [zoneKey, itemId] of zoneOccupants) {
            const entry = dropZoneBoxes.get(zoneKey);
            if (!entry) continue;
            if (entry.parentId !== currentParentId) continue;
            if (nonStructuralOnly && isStructuralZone(entry.zone)) continue;
            if (excludeIds && excludeIds.includes(itemId)) continue;
            if (descendants.has(itemId)) continue;

            descendants.add(itemId);
            queue.push(itemId);
        }
    }

    return descendants;
};

/** Collect recursively only descendants connected through cascade-enabled drop zones. */
const getCascadeDescendants = (parentId: string, excludeIds?: string[]): Set<string> => {
    const descendants = new Set<string>();
    const queue: string[] = [parentId];

    while (queue.length > 0) {
        const currentParentId = queue.shift()!;
        for (const [zoneKey, itemId] of zoneOccupants) {
            const entry = dropZoneBoxes.get(zoneKey);
            if (!entry) continue;
            if (entry.parentId !== currentParentId) continue;
            if (!entry.zone.cascade) continue;
            if (excludeIds && excludeIds.includes(itemId)) continue;
            if (descendants.has(itemId)) continue;

            descendants.add(itemId);
            queue.push(itemId);
        }
    }

    return descendants;
};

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
 * Check if a zone is occupied.
 * - If another OCCUPIED drop zone maps to the same physical slot, it's occupied.
 * - Otherwise, use collider intersection with compatibility filtering to allow embed-style zones
 *   (e.g. mensole inside a module) while still blocking incompatible collisions.
 * Shared logic used by findAvailableZones, findOverlappingDropZone, and DropZoneHelper.
 */
const isZoneOccupied = (
    entry: DropZoneEntry,
    excludeIds: string[],
    sceneItems?: Item[],
    zoneKey?: string,
    targetZoneType?: string,
): boolean => {
    const expandedBox = entry.box.clone().expandByScalar(DROP_ZONE.occupationExpand);
    const slotKey = getDropZoneSlotKey(entry);
    const strictOccupation = isStructuralZone(entry.zone);
    const coreModuleZone = isCoreModuleZone(entry.zone);
    const expansionModuleZone = isExpansionModuleZone(entry.zone);
    const expansionMiniZone = isExpansionMiniZone(entry.zone);
    const expansionSide = getExpansionLateralSide(entry.zone.direction);
    const excludedIdsSet = new Set<string>(excludeIds);
    const anchoredToSameParent = getAnchoredDescendants(entry.parentId, excludeIds, { nonStructuralOnly: true });

    // If caller excludes an item, exclude only descendants that move in cascade with it.
    for (const excludedId of excludeIds) {
        const descendants = getCascadeDescendants(excludedId, excludeIds);
        for (const descendantId of descendants) {
            excludedIdsSet.add(descendantId);
        }
    }

    // Direct occupancy check by concrete zone key (stable even if dropZoneBoxes is transiently rebuilding).
    if (zoneKey) {
        const directOccupantId = zoneOccupants.get(zoneKey);
        if (directOccupantId && !excludedIdsSet.has(directOccupantId) && directOccupantId !== entry.parentId) {
            return true;
        }
    }

    // Config-driven availability blockers:
    // if an overlapping zone declares this incoming type as blocked,
    // this zone is considered unavailable even without an occupant.
    const incomingType = targetZoneType ?? entry.zone.acceptTypes[0];
    if (incomingType) {
        for (const [otherZoneKey, otherEntry] of dropZoneBoxes) {
            if (otherZoneKey === zoneKey) continue;
            if (excludedIdsSet.has(otherEntry.parentId)) continue;

            const blockedTypes = otherEntry.zone.blocksAvailabilityForTypes;
            if (!blockedTypes?.includes(incomingType)) continue;

            const otherExpandedBox = otherEntry.box.clone().expandByScalar(DROP_ZONE.occupationExpand);
            const [overlapX, overlapY, overlapZ] = getBoxOverlapSize(expandedBox, otherExpandedBox);
            const minOverlap = otherEntry.zone.blocksAvailabilityMinOverlap ?? [0, 0, 0];
            const hasSufficientOverlap =
                overlapX > minOverlap[0] &&
                overlapY > minOverlap[1] &&
                overlapZ > minOverlap[2];

            if (hasSufficientOverlap) {
                return true;
            }
        }
    }

    // Montessori shelf zone and standard shelf slots are mutually exclusive within the same parent module.
    const blocksMontessoriana = isStandardShelfSlotZone(entry.zone);
    const blocksStandardShelfSlots = isMontessorianaShelfZone(entry.zone);
    if (blocksMontessoriana || blocksStandardShelfSlots) {
        for (const [occupiedZoneKey, occupantId] of zoneOccupants) {
            if (excludedIdsSet.has(occupantId)) continue;
            const occupiedEntry = dropZoneBoxes.get(occupiedZoneKey);
            if (!occupiedEntry) continue;
            if (occupiedEntry.parentId !== entry.parentId) continue;

            if (blocksMontessoriana && isMontessorianaShelfZone(occupiedEntry.zone)) {
                return true;
            }
            if (blocksStandardShelfSlots && isStandardShelfSlotZone(occupiedEntry.zone)) {
                return true;
            }
        }
    }

    // Expansion mini slots and full expansion side slots are mutually exclusive.
    // This must work both within the same parent and across overlapping reciprocal side zones.
    if (expansionSide && (expansionModuleZone || expansionMiniZone)) {
        for (const [occupiedZoneKey, occupantId] of zoneOccupants) {
            if (excludedIdsSet.has(occupantId)) continue;
            const occupiedEntry = dropZoneBoxes.get(occupiedZoneKey);
            if (!occupiedEntry) continue;
            const occupiedSide = getExpansionLateralSide(occupiedEntry.zone.direction);
            if (occupiedSide !== expansionSide) continue;
            if (occupantId === entry.parentId) continue;

            const isCounterpartPair =
                (expansionModuleZone && isExpansionMiniZone(occupiedEntry.zone)) ||
                (expansionMiniZone && isExpansionModuleZone(occupiedEntry.zone));
            if (!isCounterpartPair) continue;

            const occupiedExpanded = occupiedEntry.box.clone().expandByScalar(DROP_ZONE.occupationExpand);
            const overlapsByZoneVolume =
                expandedBox.intersectsBox(occupiedExpanded) ||
                occupiedEntry.box.intersectsBox(expandedBox);

            if (overlapsByZoneVolume || occupiedEntry.parentId === entry.parentId) {
                return true;
            }
        }
    }

    // 1) Any occupied zone on the same slot blocks this one.
    // For core module slots, occupancy is derived from module intervals (below), not zoneOccupants.
    if (!coreModuleZone) {
        for (const [occupiedZoneKey, occupantId] of zoneOccupants) {
            if (excludedIdsSet.has(occupantId)) continue;
            if (occupantId === entry.parentId) continue;

            const occupiedEntry = dropZoneBoxes.get(occupiedZoneKey);
            if (!occupiedEntry) continue;
            const occupiedIsStructural = isStructuralZone(occupiedEntry.zone);
            if (strictOccupation && occupiedEntry.parentId === entry.parentId && !occupiedIsStructural) continue;

            if (getDropZoneSlotKey(occupiedEntry) === slotKey) {
                return true;
            }
        }
    }

    // For core module slots (cubo/cubo-80), use snapped logical position as occupancy source.
    // This avoids stale zoneOccupants/collider artifacts with long editing sessions.
    if (coreModuleZone && sceneItems) {
        const eps = 0.03;
        const overlapEps = 0.001;
        const targetX = entry.box.min.x;
        const targetY = entry.box.min.y;
        const targetZ = entry.box.min.z;

        const candidateTypes = entry.zone.acceptTypes.filter((t) => CORE_MODULE_ZONE_TYPES.has(t));
        const candidateWidths = candidateTypes
            .map((t) => CORE_MODULE_WIDTH[t])
            .filter((w): w is number => typeof w === "number");
        if (candidateWidths.length === 0) {
            return false;
        }

        for (const sceneItem of sceneItems) {
            if (!sceneItem.id) continue;
            if (excludedIdsSet.has(sceneItem.id)) continue;
            if (sceneItem.id === entry.parentId) continue;
            if (anchoredToSameParent.has(sceneItem.id)) continue;

            const occupyingType = sceneItem.zoneType;
            if (!occupyingType || !CORE_MODULE_ZONE_TYPES.has(occupyingType)) continue;
            const occupyingWidth = CORE_MODULE_WIDTH[occupyingType];
            if (typeof occupyingWidth !== "number") continue;

            const [ix, iy, iz] = sceneItem.position;
            if (Math.abs(iy - targetY) > eps || Math.abs(iz - targetZ) > eps) {
                continue;
            }

            const itemStart = ix;
            const itemEnd = itemStart + occupyingWidth;

            for (const targetWidth of candidateWidths) {
                const zoneStart = targetX;
                const zoneEnd = zoneStart + targetWidth;
                const overlaps = zoneStart < itemEnd - overlapEps && zoneEnd > itemStart + overlapEps;
                if (overlaps) {
                    return true;
                }
            }
        }
    }

    // 2) Collider box intersection (compatibility-aware when item list is available).
    for (const [colliderId, colliderBox] of colliderBoxes) {
        if (excludedIdsSet.has(colliderId)) continue;
        if (colliderId === entry.parentId) continue;
        if (anchoredToSameParent.has(colliderId)) continue;

        if (!colliderBox.intersectsBox(expandedBox)) continue;

        // Structural connection slots are exclusive by physical occupancy.
        if (strictOccupation) {
            // Core module slots are handled by slotKey + snapped-position checks above.
            if (coreModuleZone) {
                continue;
            }

            if (!sceneItems) {
                return true;
            }

            const occupyingItem = sceneItems.find(i => i.id === colliderId);
            const occupyingType = occupyingItem?.zoneType;
            if (!occupyingType) {
                continue;
            }

            // Ignore non-structural colliders (e.g. mensole) for structural slots.
            if (!EXCLUSIVE_ZONE_ACCEPT_TYPES.has(occupyingType)) {
                continue;
            }

            // Any structural occupier makes a structural slot unavailable.
            return true;
        }

        if (!sceneItems) {
            return true;
        }

        const occupyingItem = sceneItems.find(i => i.id === colliderId);
        if (!occupyingItem?.zoneType) {
            return true;
        }
        if (entry.zone.acceptTypes.includes(occupyingItem.zoneType)) {
            return true;
        }
    }

    return false;
};

const findAvailableZones = (
    zoneType: string,
    sceneItems: Item[] = [],
    excludeItemId?: string,
    candidateItem?: Pick<Item, "position" | "minY" | "maxY">,
): Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> => {
    const available: Array<{ zoneKey: string; worldPosition: [number, number, number]; zone: DropZone }> = [];
    const excludeIds = excludeItemId ? [excludeItemId] : [];
    const fallbackPosition = (candidateItem?.position ?? [0, 0, 0]) as [number, number, number];

    for (const [zoneKey, entry] of dropZoneBoxes) {
        if (!entry.zone.acceptTypes.includes(zoneType)) continue;
        if (isZoneOccupied(entry, excludeIds, sceneItems, zoneKey, zoneType)) continue;
        if (candidateItem && !isDropZoneYCompatibleWithItem(entry, candidateItem, fallbackPosition)) continue;

        available.push({
            zoneKey,
            worldPosition: computeDropZoneSnapPosition(entry, fallbackPosition),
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
    // Keep world transforms in sync when objects are positioned imperatively
    // (e.g. right after insertion) so the first bbox is not computed at origin.
    object.updateWorldMatrix(true, false);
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


export {
    colliderBoxes,
    helpersBoxes,
    dropZoneBoxes,
    zoneOccupants,
    isZoneOccupied,
    computeBoundingBox,
    hasOverlapWithOthers,
    findAvailableZones,
    computeDropZoneSnapPosition,
    isDropZoneYCompatibleWithItem,
};
