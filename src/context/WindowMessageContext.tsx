import { INBOUND, OUTBOUND } from "../messaging";
import type { InboundPayloads, OutboundPayloads } from "../messaging";
import React, { createContext, useContext, useEffect, useRef } from "react";
import { colliderBoxes, dropZoneBoxes, findAvailableZones } from "./ItemsContext";

import type { Item } from "../types/Item";
import { screenshotRef } from "../utils/screenshotRef";
import { useCameraContext } from "./CameraContext";
import { useCustomization } from "./CustomizationContext";
import { useItems } from "./ItemsContext";
import useWindowMessages from "../hooks/useWindowMessages";

// ── Context type ───────────────────────────────────────────────
interface WindowMessageContextType {
    send: <K extends keyof OutboundPayloads>(type: K, payload: OutboundPayloads[K]) => void;
    on: <K extends keyof InboundPayloads>(type: K, callback: (payload: InboundPayloads[K]) => void) => () => void;
    off: (type: string) => void;
}

const WindowMessageContext = createContext<WindowMessageContextType | null>(null);

// ── Provider ───────────────────────────────────────────────────
export const WindowMessageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { send, on, off } = useWindowMessages();

    const {
        addItem, batchAddItems, removeItem, editItem, undo,
        items, setItems, selectedItems,
        updateSelectedItems, selectOnlyItem, movingItemId,
        objectEditModeParentId, exitObjectEditMode,
    } = useItems();
    const {
        setColor, setLightingPreset, setRoomDimensions,
        color, lightingPreset,
    } = useCustomization();
    const { toggleCamera, cameraType, setZoomDelta, sendCameraOrbitCommand } = useCameraContext();

    // Stable refs for handler closures
    const itemsRef = useRef(items);
    itemsRef.current = items;
    const colorRef = useRef(color);
    colorRef.current = color;
    const waitForOutboundItemCommit = React.useCallback((itemId: string, remainingFrames = 90) => {
        const item = itemsRef.current.find((sceneItem) => sceneItem.id === itemId);
        if (!item) return;

        const hasCollider = colliderBoxes.has(itemId);
        const hasRegisteredDropZones = !item.dropZones?.length || item.dropZones.every((zone) =>
            dropZoneBoxes.has(`${itemId}-dz-${zone.direction}`)
        );

        if ((hasCollider && hasRegisteredDropZones) || remainingFrames <= 0) {
            requestAnimationFrame(() => {
                const latestItem = itemsRef.current.find((sceneItem) => sceneItem.id === itemId);
                if (latestItem) {
                    send(OUTBOUND.ITEM_ADDED, { item: latestItem });
                }
            });
            return;
        }

        requestAnimationFrame(() => {
            waitForOutboundItemCommit(itemId, remainingFrames - 1);
        });
    }, [send]);

    // ── Wrap handler with error reporting ──────────────────────
    const safeHandler = <T,>(handler: (payload: T) => void | Promise<void>) => (payload: T) => {
        try {
            const result = handler(payload);
            if (result instanceof Promise) {
                result.catch((err) => {
                    send(OUTBOUND.ERROR, {
                        message: err instanceof Error ? err.message : String(err),
                        code: "HANDLER_ERROR",
                    });
                });
            }
        } catch (err) {
            send(OUTBOUND.ERROR, {
                message: err instanceof Error ? err.message : String(err),
                code: "HANDLER_ERROR",
            });
        }
    };

    // ── Register all inbound handlers ──────────────────────────
    useEffect(() => {
        const unsubs: (() => void)[] = [];
        let disposed = false;

        const sendAvailableZonesWhenReady = (types: string[], requestId?: string, remainingFrames = 12) => {
            if (disposed) return;

            const zones: Record<string, ReturnType<typeof findAvailableZones>> = {};
            let shouldRetry = false;
            const activeEditParentId = objectEditModeParentId;
            const activeEditParent = activeEditParentId
                ? itemsRef.current.find((item) => item.id === activeEditParentId)
                : null;

            for (const type of types) {
                zones[type] = findAvailableZones(type, itemsRef.current);

                const hasRegisteredZones = Array.from(dropZoneBoxes.values()).some((entry) =>
                    entry.zone.acceptTypes.includes(type)
                );
                const hasConfiguredZones = itemsRef.current.some((item) =>
                    item.dropZones?.some((zone) => zone.acceptTypes.includes(type))
                );
                const expectedZonesForActiveParent = activeEditParent?.dropZones?.filter((zone) =>
                    zone.acceptTypes.includes(type)
                ).length ?? 0;
                const registeredZonesForActiveParent = activeEditParentId
                    ? Array.from(dropZoneBoxes.values()).filter((entry) =>
                        entry.parentId === activeEditParentId &&
                        entry.zone.acceptTypes.includes(type)
                    ).length
                    : 0;
                const activeParentStillRegistering =
                    expectedZonesForActiveParent > 0 &&
                    registeredZonesForActiveParent < expectedZonesForActiveParent;
                const activeParentAvailabilityStillSettling =
                    expectedZonesForActiveParent > 0 &&
                    zones[type].length === 0;

                if (
                    (
                        (!hasRegisteredZones && hasConfiguredZones) ||
                        activeParentStillRegistering ||
                        activeParentAvailabilityStillSettling
                    ) &&
                    remainingFrames > 0
                ) {
                    shouldRetry = true;
                }
            }

            if (shouldRetry) {
                requestAnimationFrame(() => sendAvailableZonesWhenReady(types, requestId, remainingFrames - 1));
                return;
            }

            send(OUTBOUND.AVAILABLE_ZONES, { zones, requestId });
        };

        unsubs.push(on(INBOUND.HEALTH, safeHandler(() => {
            send(OUTBOUND.HEALTH_OK, { timestamp: Date.now() });
        })));

        unsubs.push(on(INBOUND.DROP, safeHandler((payload: InboundPayloads[typeof INBOUND.DROP]) => {
            const { item } = payload;
            const merged = (item.variants && item.variant !== undefined)
                ? { ...item, ...item.variants[item.variant] }
                : item;
            const ok = addItem(merged);
            if (!ok) {
                send(OUTBOUND.ITEM_ADD_FAILED, {
                    item: item.name || item.id || "unknown",
                    reason: "NO_AVAILABLE_ZONES",
                });
            }
        })));

        unsubs.push(on(INBOUND.BATCH_DROP, safeHandler((payload: InboundPayloads[typeof INBOUND.BATCH_DROP]) => {
            const mergedItems = payload.items.map(item => {
                const { targetZoneKey, ...rest } = item;
                const merged = (rest.variants && rest.variant !== undefined)
                    ? { ...rest, ...rest.variants[rest.variant] }
                    : rest;
                return { ...merged, targetZoneKey };
            });
            batchAddItems(mergedItems, (results) => {
                send(OUTBOUND.BATCH_DROP_COMPLETE, {
                    results: results.map((r, i) => ({
                        item: payload.items[i].name || payload.items[i].id || "unknown",
                        ok: r.ok,
                    })),
                    totalAdded: results.filter(r => r.ok).length,
                    totalFailed: results.filter(r => !r.ok).length,
                });
            });
        })));

        unsubs.push(on(INBOUND.REMOVE_ITEM, safeHandler((payload: InboundPayloads[typeof INBOUND.REMOVE_ITEM]) => {
            // alert("Rimuovi " + payload.id);
            removeItem(payload.id);
        })));

        unsubs.push(on(INBOUND.SELECT_ITEM, safeHandler((payload: InboundPayloads[typeof INBOUND.SELECT_ITEM]) => {
            selectOnlyItem(payload.id);
        })));

        unsubs.push(on(INBOUND.DESELECT_ALL, safeHandler(() => {
            const currentItems = itemsRef.current;
            currentItems.forEach((item) => {
                if (item.selected && item.id) {
                    editItem(item.id, { selected: false });
                }
            });
            updateSelectedItems();
        })));

        unsubs.push(on(INBOUND.UNDO, safeHandler(() => {
            undo();
        })));

        unsubs.push(on(INBOUND.CHANGE_COLOR, safeHandler((payload: InboundPayloads[typeof INBOUND.CHANGE_COLOR]) => {
            setColor(payload.color);
        })));

        unsubs.push(on(INBOUND.CHANGE_LIGHTING, safeHandler((payload: InboundPayloads[typeof INBOUND.CHANGE_LIGHTING]) => {
            setLightingPreset(payload.preset);
        })));

        unsubs.push(on(INBOUND.TOGGLE_CAMERA, safeHandler(() => {
            toggleCamera();
        })));

        unsubs.push(on(INBOUND.ZOOM_CAMERA, safeHandler((payload: InboundPayloads[typeof INBOUND.ZOOM_CAMERA]) => {
            setZoomDelta(payload.delta);
        })));

        unsubs.push(on(INBOUND.ORBIT_CAMERA, safeHandler((payload: InboundPayloads[typeof INBOUND.ORBIT_CAMERA]) => {
            sendCameraOrbitCommand(payload);
        })));

        unsubs.push(on(INBOUND.GET_SCENE_STATE, safeHandler(() => {
            send(OUTBOUND.SCENE_STATE, { items: itemsRef.current, color: colorRef.current });
        })));

        unsubs.push(on(INBOUND.SET_SCENE_STATE, safeHandler((payload: InboundPayloads[typeof INBOUND.SET_SCENE_STATE]) => {
            setItems(payload.items);
        })));

        unsubs.push(on(INBOUND.CLEAR_SCENE, safeHandler(() => {
            setItems([]);
            send(OUTBOUND.SCENE_CLEARED, { timestamp: Date.now() });
        })));

        unsubs.push(on(INBOUND.SET_ROOM_DIMENSIONS, safeHandler((payload: InboundPayloads[typeof INBOUND.SET_ROOM_DIMENSIONS]) => {
            setRoomDimensions({ width: payload.width, height: payload.height, depth: payload.depth });
        })));

        unsubs.push(on(INBOUND.EDIT_ITEM_OFF, safeHandler(() => {
            exitObjectEditMode();
        })));

        unsubs.push(on(INBOUND.SCREENSHOT, safeHandler(async () => {
            const takeFn = screenshotRef.current;
            if (!takeFn) {
                send(OUTBOUND.ERROR, { message: 'Screenshot not available', code: 'SCREENSHOT_ERROR' });
                return;
            }
            const dataUrl = await takeFn();
            if (!dataUrl) {
                send(OUTBOUND.ERROR, { message: 'Scene is empty', code: 'SCREENSHOT_EMPTY' });
                return;
            }
            send(OUTBOUND.SCREENSHOT, { dataUrl });
        })));

        unsubs.push(on(INBOUND.GET_AVAILABLE_ZONES, safeHandler((payload: InboundPayloads[typeof INBOUND.GET_AVAILABLE_ZONES]) => {
            sendAvailableZonesWhenReady(payload.types, payload.requestId);
        })));

        return () => {
            disposed = true;
            unsubs.forEach((fn) => fn());
        };
    }, [addItem, batchAddItems, removeItem, editItem, undo, updateSelectedItems, selectOnlyItem, setColor,
        setLightingPreset, toggleCamera, setZoomDelta, sendCameraOrbitCommand, setItems, setRoomDimensions, exitObjectEditMode, send, on]);

    // ── Outbound: item add/remove tracking ─────────────────────
    const prevItemIdsRef = useRef<Set<string>>(new Set());
    const isFirstItemsRender = useRef(true);
    const hasBroadcastedSceneStateRef = useRef(false);

    useEffect(() => {
        if (isFirstItemsRender.current) {
            isFirstItemsRender.current = false;
            prevItemIdsRef.current = new Set(items.filter((i) => i.id).map((i) => i.id!));
            return;
        }

        const prevIds = prevItemIdsRef.current;
        const currIds = new Set(items.filter((i) => i.id).map((i) => i.id!));

        // Detect added items
        for (const id of currIds) {
            if (!prevIds.has(id)) {
                waitForOutboundItemCommit(id);
            }
        }

        // Detect removed items
        for (const id of prevIds) {
            if (!currIds.has(id)) {
                send(OUTBOUND.ITEM_REMOVED, { id });
            }
        }

        prevItemIdsRef.current = currIds;
    }, [items, send, waitForOutboundItemCommit]);

    // Keep host cart/state in sync with runtime behavior updates (e.g. addMeta -> inCart/visible).
    // Broadcast only when no item is being actively dragged.
    useEffect(() => {
        if (!hasBroadcastedSceneStateRef.current) {
            hasBroadcastedSceneStateRef.current = true;
            return;
        }
        if (movingItemId) return;
        send(OUTBOUND.SCENE_STATE, { items, color: colorRef.current });
    }, [items, movingItemId, send]);

    // ── Outbound: item moved (only on drop, not during drag) ───
    const prevMovingRef = useRef(movingItemId);

    useEffect(() => {
        const wasMoving = prevMovingRef.current;
        prevMovingRef.current = movingItemId;

        // movingItemId went from a value to null → item was dropped
        if (wasMoving && movingItemId === null) {
            const movedItem = items.find((i) => i.id === wasMoving);
            if (movedItem?.id) {
                send(OUTBOUND.ITEM_MOVED, {
                    id: movedItem.id,
                    position: movedItem.position as [number, number, number],
                });
            }
        }
    }, [movingItemId, items, send]);

    // ── Outbound: selection changes ────────────────────────────
    const prevSelectedRef = useRef<string[]>([]);
    const prevEditItemBroadcastRef = useRef<{ parentId: string | null; itemRef: Item | null }>({
        parentId: null,
        itemRef: null,
    });

    useEffect(() => {
        const previousSelectedIds = prevSelectedRef.current;
        const previousSelectedSet = new Set(previousSelectedIds);
        const currentSelectedSet = new Set(selectedItems);

        for (const id of previousSelectedIds) {
            if (!currentSelectedSet.has(id)) {
                send(OUTBOUND.ITEM_DESELECTED, { id });
            }
        }

        for (const id of selectedItems) {
            if (previousSelectedSet.has(id)) continue;
            const item = items.find((i) => i.id === id);
            if (item) {
                send(OUTBOUND.ITEM_SELECTED, { id, item });
            }
        }

        prevSelectedRef.current = [...selectedItems];
    }, [selectedItems, items, send]);


    useEffect(() => {
        if (objectEditModeParentId) {
            const item = items.find((i) => i.id === objectEditModeParentId);
            if (!item) return;
            const prevBroadcast = prevEditItemBroadcastRef.current;
            if (prevBroadcast.parentId === objectEditModeParentId && prevBroadcast.itemRef === item) {
                return;
            }
            prevEditItemBroadcastRef.current = {
                parentId: objectEditModeParentId,
                itemRef: item,
            };
            send(OUTBOUND.EDIT_ITEM_ON, { id: objectEditModeParentId, item });
        } else {
            const previousParentId = prevEditItemBroadcastRef.current.parentId;
            prevEditItemBroadcastRef.current = {
                parentId: null,
                itemRef: null,
            };
            if (previousParentId) {
                send(OUTBOUND.EDIT_ITEM_OFF, { id: previousParentId });
            }
        }
    }, [objectEditModeParentId, items, send]);

    // ── Outbound: color change ─────────────────────────────────
    const prevColorRef = useRef(color);

    useEffect(() => {
        if (prevColorRef.current !== color) {
            send(OUTBOUND.COLOR_CHANGED, { color });
            prevColorRef.current = color;
        }
    }, [color, send]);

    // ── Outbound: lighting change ──────────────────────────────
    const prevLightingRef = useRef(lightingPreset);

    useEffect(() => {
        if (prevLightingRef.current !== lightingPreset) {
            send(OUTBOUND.LIGHTING_CHANGED, { preset: lightingPreset });
            prevLightingRef.current = lightingPreset;
        }
    }, [lightingPreset, send]);

    // ── Outbound: camera change ────────────────────────────────
    const prevCameraRef = useRef(cameraType);

    useEffect(() => {
        if (prevCameraRef.current !== cameraType) {
            send(OUTBOUND.CAMERA_CHANGED, { type: cameraType as "perspective" | "orthographic" });
            prevCameraRef.current = cameraType;
        }
    }, [cameraType, send]);

    // ── Context value ──────────────────────────────────────────
    const contextValue = React.useMemo<WindowMessageContextType>(
        () => ({ send, on, off }),
        [send, on, off],
    );

    return (
        <WindowMessageContext.Provider value={contextValue}>
            {children}
        </WindowMessageContext.Provider>
    );
};

// ── Consumer hook ──────────────────────────────────────────────
export const useWindowMessageContext = () => {
    const ctx = useContext(WindowMessageContext);
    if (!ctx) throw new Error("useWindowMessageContext must be used within WindowMessageProvider");
    return ctx;
};
