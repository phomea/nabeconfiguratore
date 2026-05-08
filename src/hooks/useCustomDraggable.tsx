import * as THREE from "three";

import {
    colliderBoxes,
    computeDropZoneSnapPosition,
    dropZoneBoxes,
    hasOverlapWithOthers,
    isDropZoneYCompatibleWithItem,
    isZoneOccupied,
    useItems,
    zoneOccupants,
} from "../context/ItemsContext";
import { useEffect, useRef } from "react";

import { DROP_ZONE } from "../config/config";
import { Item } from "../types/Item";
import { isViewOnly } from "../config/lighting";
import { useCustomization } from "../context/CustomizationContext";
import { useThree } from "@react-three/fiber";
import { expandShelfModelTargets } from "../utils/shelfModels";
import {
    isSingleTouchGestureActive,
    isTouchPointerEvent,
    shouldHandleSingleTouchPointer,
    subscribeToTouchGestureCancel,
} from "../utils/touchInteraction";

const snapToGrid = (value: number, snap: number) =>
    (!Number.isFinite(snap) || Math.abs(snap) < 1e-8)
        ? value
        : Math.round(value / snap) * snap;

const DRAG_START_THRESHOLD_PX = 2;
const DRAG_MIN_WORLD_DELTA = 0.00001;

type UseCustomDraggableProps = {
    movingObject: React.RefObject<THREE.Mesh>;
    object: React.RefObject<THREE.Mesh>;
    boundingBoxObject: React.RefObject<THREE.Mesh>;
    item: Item;
};

export const useCustomDraggable = ({ movingObject, object, boundingBoxObject, item }: UseCustomDraggableProps) => {
    const camera = useThree((s) => s.camera);
    const gl = useThree((s) => s.gl);
    const controls = useThree((s) => s.controls);
    const {
        editItem,
        setMovingItemId,
        getItemType,
        items,
        setHoveredDropZoneKey,
        setLastEdit,
        getObjectEditLockParentId,
        isObjectEditModeActive,
        objectEditModeParentId,
        isItemEditable,
    } = useItems();
    const { lightingPreset } = useCustomization();
    const isDragging = useRef(false);
    const overlapWith = useRef(null);

    const hasMoved = useRef(false);
    const activePointerId = useRef<number | null>(null);
    const activePointerIsTouch = useRef(false);
    const startPointer = useRef(new THREE.Vector2());
    const startMouse = useRef(new THREE.Vector3());
    const startPos = useRef(new THREE.Vector3());
    const startColliderBox = useRef(new THREE.Box3());
    const originalPosition = useRef<[number, number, number]>([0, 0, 0]);
    const originalZoneKey = useRef<string | null>(null);
    const plane = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0));
    const raycaster = useRef(new THREE.Raycaster());
    const itemRef = useRef(item);
    const itemsRef = useRef(items);
    const startCascadeColliderBoxes = useRef<Map<string, THREE.Box3>>(new Map());
    const startCascadeDropZoneSnapshots = useRef<
        Map<string, { box: THREE.Box3; parentPosition: [number, number, number] }>
    >(new Map());

    useEffect(() => {
        itemRef.current = item;
    }, [item]);

    useEffect(() => {
        itemsRef.current = items;
    }, [items]);

    /** Convert screen coordinates to a point on the drag plane */
    const getPointOnPlane = (clientX: number, clientY: number): THREE.Vector3 | null => {
        const rect = gl.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -((clientY - rect.top) / rect.height) * 2 + 1
        );

        raycaster.current.setFromCamera(ndc, camera);
        const target = new THREE.Vector3();
        return raycaster.current.ray.intersectPlane(plane.current, target);
    };

    /** Find which drop zone (if any) overlaps with the item's current collider box */
    const findOverlappingDropZone = (): string | null => {
        const activeItem = itemRef.current;
        const sceneItems = itemsRef.current;

        if (!activeItem.zoneType) return null;
        const itemBox = colliderBoxes.get(activeItem.id);
        if (!itemBox) return null;

        const itemCenter = itemBox.getCenter(new THREE.Vector3());
        const excludeIds = [activeItem.id];
        let bestZoneKey: string | null = null;
        let bestDistance = Number.POSITIVE_INFINITY;

        for (const [zoneKey, entry] of dropZoneBoxes) {
            if (entry.parentId === activeItem.id) continue;
            if (!entry.zone.acceptTypes.includes(activeItem.zoneType)) continue;
            if (!isDropZoneYCompatibleWithItem(entry, activeItem)) continue;

            if (isZoneOccupied(entry, excludeIds, sceneItems, zoneKey, activeItem.zoneType)) continue;

            const expandedZone = entry.box.clone().expandByScalar(DROP_ZONE.hoverExpand);
            if (itemBox.intersectsBox(expandedZone)) {
                const zoneCenter = entry.box.getCenter(new THREE.Vector3());
                const distance = zoneCenter.distanceToSquared(itemCenter);

                if (distance < bestDistance) {
                    bestDistance = distance;
                    bestZoneKey = zoneKey;
                }
            }
        }
        return bestZoneKey;
    };

    const collectCascadeDescendantIds = (parentId: string): Set<string> => {
        const descendants = new Set<string>();
        const queue: string[] = [parentId];

        while (queue.length > 0) {
            const currentParentId = queue.shift()!;
            for (const [zoneKey, occupantId] of zoneOccupants) {
                const entry = dropZoneBoxes.get(zoneKey);
                if (!entry) continue;
                if (entry.parentId !== currentParentId) continue;
                if (!entry.zone.cascade) continue;
                if (descendants.has(occupantId)) continue;
                descendants.add(occupantId);
                queue.push(occupantId);
            }
        }

        return descendants;
    };

    const captureDragSnapshot = (activeItemId: string) => {
        startCascadeColliderBoxes.current.clear();
        startCascadeDropZoneSnapshots.current.clear();

        const descendants = collectCascadeDescendantIds(activeItemId);

        for (const descendantId of descendants) {
            const box = colliderBoxes.get(descendantId);
            if (box) {
                startCascadeColliderBoxes.current.set(descendantId, box.clone());
            }
        }

        for (const [zoneKey, entry] of dropZoneBoxes) {
            if (!descendants.has(entry.parentId)) continue;
            startCascadeDropZoneSnapshots.current.set(zoneKey, {
                box: entry.box.clone(),
                parentPosition: [
                    entry.parentPosition[0],
                    entry.parentPosition[1],
                    entry.parentPosition[2],
                ],
            });
        }
    };

    const restoreDragSnapshot = (activeItemId: string) => {
        colliderBoxes.set(activeItemId, startColliderBox.current.clone());

        for (const [descendantId, box] of startCascadeColliderBoxes.current) {
            colliderBoxes.set(descendantId, box.clone());
        }

        for (const [zoneKey, snapshot] of startCascadeDropZoneSnapshots.current) {
            const entry = dropZoneBoxes.get(zoneKey);
            if (!entry) continue;
            entry.box.copy(snapshot.box);
            entry.parentPosition = [...snapshot.parentPosition];
        }
    };

    const resetDragState = () => {
        isDragging.current = false;
        hasMoved.current = false;
        activePointerId.current = null;
        activePointerIsTouch.current = false;
        document.body.style.cursor = "default";
        setHoveredDropZoneKey?.(null);
        setMovingItemId?.(null);
        if (controls) (controls as any).enabled = !isObjectEditModeActive;
    };

    const cancelActiveDrag = (restorePosition = true) => {
        if (!isDragging.current || !object.current) return;

        const activeItem = itemRef.current;
        const releasePos: [number, number, number] = [
            object.current.position.x,
            object.current.position.y,
            object.current.position.z,
        ];

        if (restorePosition && hasMoved.current && activeItem.id) {
            const restoredPosition: [number, number, number] = [...originalPosition.current];
            object.current.position.set(...restoredPosition);
            restoreDragSnapshot(activeItem.id);
            editItem(
                activeItem.id,
                {
                    position: restoredPosition,
                    targetZoneKey: originalZoneKey.current || undefined,
                },
                true,
                { previousPosition: releasePos }
            );
            requestAnimationFrame(() => {
                restoreDragSnapshot(activeItem.id);
                setLastEdit((prev) => prev + 1);
            });
        }

        resetDragState();
    };

    useEffect(() => subscribeToTouchGestureCancel(() => {
        if (!activePointerIsTouch.current) return;
        cancelActiveDrag(true);
    }), [cancelActiveDrag]);

    useEffect(() => {
        const dom = gl.domElement;
        if (!object.current || isViewOnly(lightingPreset)) return;

        const handlePointerMove = (e: PointerEvent) => {
            if (!isDragging.current || !object.current) return;
            if (activePointerId.current !== null && e.pointerId !== activePointerId.current) return;
            if (activePointerIsTouch.current && !isSingleTouchGestureActive()) {
                cancelActiveDrag(true);
                return;
            }

            const pointerDx = e.clientX - startPointer.current.x;
            const pointerDy = e.clientY - startPointer.current.y;
            if (!hasMoved.current && Math.hypot(pointerDx, pointerDy) < DRAG_START_THRESHOLD_PX) {
                return;
            }

            const currentPoint = getPointOnPlane(e.clientX, e.clientY);
            if (!currentPoint) return;
            hasMoved.current = true;
            const activeItem = itemRef.current;
            if (isObjectEditModeActive && objectEditModeParentId === activeItem.id) {
                return;
            }
            const { minY, maxY, minZ, maxZ } = activeItem;

            const delta = currentPoint.clone().sub(startMouse.current);
            if (Math.abs(delta.x) < DRAG_MIN_WORLD_DELTA &&
                Math.abs(delta.y) < DRAG_MIN_WORLD_DELTA &&
                Math.abs(delta.z) < DRAG_MIN_WORLD_DELTA) {
                return;
            }

            let newX = startPos.current.x + delta.x;
            let newY = startPos.current.y + delta.y;
            let newZ = startPos.current.z + delta.z;

            // Clamp to bounds
            if (newY < minY!) newY = minY!;
            if (newY > maxY!) newY = maxY!;
            if (newZ < minZ!) newZ = minZ!;
            if (newZ > maxZ!) newZ = maxZ!;

            // const deltaSnapped = new THREE.Vector3(newX, newY, newZ).sub(object.current.position);
            const deltaSnapped = new THREE.Vector3(newX, newY, newZ).sub(startPos.current);

            const testBox = startColliderBox.current.clone();
            testBox.translate(deltaSnapped);

            const avoidCollisions = activeItem.behaviors?.filter(b => b.type === "avoidCollision");
            let collided = false;

            if (avoidCollisions && avoidCollisions.length > 0) {
                avoidCollisions.forEach(behavior => {
                    const behaviorTargets = expandShelfModelTargets(behavior.rules.targets);
                    testBox.expandByVector(
                        behavior.rules.offset
                            ? new THREE.Vector3(...behavior.rules.offset)
                            : new THREE.Vector3(0, 0, 0)
                    );
                    const overlapId = hasOverlapWithOthers(activeItem.id, testBox);
                    const overlapType = getItemType(overlapId);
                    if (overlapType && behaviorTargets.includes(overlapType)) {
                        collided = true;
                    }
                });
            }

            colliderBoxes.set(activeItem.id, startColliderBox.current.clone().translate(deltaSnapped));
            editItem(activeItem.id, { position: [newX, newY, newZ] }, false);
            // if (!collided) {
            // const updatedBox = colliderBoxes.get(item.id)!.clone();
            // updatedBox.translate(deltaSnapped); // Update collider box position

            //     colliderBoxes.set(activeItem.id, startColliderBox.current.clone().translate(deltaSnapped));
            //     // setLastEdit((prev) => prev + 1);
            //     editItem(activeItem.id, { position: [newX, newY, newZ] }, false);
            // }

            // Check drop zone overlap for highlighting
            const hoveredZone = findOverlappingDropZone();
            setHoveredDropZoneKey?.(hoveredZone);
        };

        const handlePointerUp = (e: PointerEvent) => {
            if (!isDragging.current || !object.current) return;
            if (activePointerId.current !== null && e.pointerId !== activePointerId.current) return;
            isDragging.current = false;
            activePointerId.current = null;
            activePointerIsTouch.current = false;
            document.body.style.cursor = "default";
            const activeItem = itemRef.current;
            const releasePos: [number, number, number] = [
                object.current.position.x,
                object.current.position.y,
                object.current.position.z,
            ];

            setHoveredDropZoneKey?.(null);

            if (controls) (controls as any).enabled = !isObjectEditModeActive;

            if (isObjectEditModeActive && objectEditModeParentId === activeItem.id) {
                setMovingItemId?.(null);
                hasMoved.current = false;
                activePointerId.current = null;
                activePointerIsTouch.current = false;
                return;
            }

            if (hasMoved.current) {
                const hoveredZoneKey = findOverlappingDropZone();
                const fallbackZoneKey = activeItem.movementMode === "zone-locked" ? originalZoneKey.current : null;
                const targetZoneKey = hoveredZoneKey ?? fallbackZoneKey;
                const isFallbackSnapBack = !hoveredZoneKey && !!fallbackZoneKey && targetZoneKey === fallbackZoneKey;

                // Clear old zone occupancy for this item
                const occupiedZoneKeys = [...zoneOccupants.entries()]
                    .filter(([, occupantId]) => occupantId === activeItem.id)
                    .map(([zoneKey]) => zoneKey);
                occupiedZoneKeys.forEach((zoneKey) => zoneOccupants.delete(zoneKey));

                if (targetZoneKey) {
                    // Snap to drop zone
                    const entry = dropZoneBoxes.get(targetZoneKey);

                    if (entry) {
                        const fallbackPosition: [number, number, number] = [
                            object.current.position.x,
                            object.current.position.y,
                            object.current.position.z,
                        ];
                        if (!isDropZoneYCompatibleWithItem(entry, activeItem, fallbackPosition)) {
                            object.current.position.set(...originalPosition.current);
                            editItem(activeItem.id, { position: [...originalPosition.current], targetZoneKey: originalZoneKey.current || undefined }, true, { previousPosition: releasePos });
                            requestAnimationFrame(() => {
                                restoreDragSnapshot(activeItem.id);
                                setLastEdit((prev) => prev + 1);
                            });
                            setMovingItemId?.(null);
                            hasMoved.current = false;
                            return;
                        }

                        const snapPos = computeDropZoneSnapPosition(entry, fallbackPosition);
                        object.current.position.set(snapPos[0], snapPos[1], snapPos[2]);
                        zoneOccupants.set(targetZoneKey, activeItem.id!);
                        editItem(activeItem.id, { position: snapPos, targetZoneKey }, true, { previousPosition: releasePos });
                        // Force a final snap commit on next frame to prevent stale UI/helper anchors
                        // if any in-flight drag updates land after pointer-up.
                        requestAnimationFrame(() => {
                            editItem(activeItem.id, { position: snapPos, targetZoneKey }, true, { previousPosition: snapPos });
                        });
                        if (isFallbackSnapBack) {
                            requestAnimationFrame(() => {
                                restoreDragSnapshot(activeItem.id);
                                setLastEdit((prev) => prev + 1);
                            });
                        }
                        // setLastEdit((prev) => prev + 1);
                    } else if (activeItem.movementMode === "zone-locked") {
                        // Fallback safety: keep logical and visual position aligned.
                        object.current.position.set(...originalPosition.current);
                        editItem(activeItem.id, { position: [...originalPosition.current], targetZoneKey: originalZoneKey.current || undefined }, true, { previousPosition: releasePos });
                        requestAnimationFrame(() => {
                            restoreDragSnapshot(activeItem.id);
                            setLastEdit((prev) => prev + 1);
                        });
                    }
                } else if (activeItem.movementMode === "zone-locked") {
                    // Not over a valid zone: return to original position
                    object.current.position.set(...originalPosition.current);
                    editItem(activeItem.id, { position: [...originalPosition.current], targetZoneKey: originalZoneKey.current || undefined }, true, { previousPosition: releasePos });
                    requestAnimationFrame(() => {
                        restoreDragSnapshot(activeItem.id);
                        setLastEdit((prev) => prev + 1);
                    });
                    // setLastEdit((prev) => prev + 1);
                } else {
                    // Free movement: snap to grid
                    const { snaps } = activeItem;
                    const newX = snapToGrid(object.current.position.x, snaps![0]);
                    const newY = snapToGrid(object.current.position.y, snaps![1]);
                    const newZ = snapToGrid(object.current.position.z, snaps![2] ?? 1);
                    object.current.position.set(newX, newY, newZ);
                    editItem(activeItem.id, { position: [newX, newY, newZ], targetZoneKey: undefined }, true, { previousPosition: releasePos });
                    // setLastEdit((prev) => prev + 1);
                }
            }
            setMovingItemId?.(null);
            hasMoved.current = false;
            activePointerId.current = null;
            activePointerIsTouch.current = false;
        };

        const handlePointerCancel = (e: PointerEvent) => {
            if (activePointerId.current !== null && e.pointerId !== activePointerId.current) return;
            cancelActiveDrag(true);
        };

        dom.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);
        window.addEventListener("pointercancel", handlePointerCancel);

        return () => {
            dom.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerUp);
            window.removeEventListener("pointercancel", handlePointerCancel);
        };
    }, [item.id, lightingPreset, gl, controls, camera, editItem, getItemType, setHoveredDropZoneKey, setMovingItemId, setLastEdit, isObjectEditModeActive, objectEditModeParentId, cancelActiveDrag]);

    const onPointerDown = (e: THREE.Event & { clientX: number; clientY: number; pointerId?: number; pointerType?: string; isPrimary?: boolean }) => {
        if (!object.current || isViewOnly(lightingPreset)) return;
        if (!shouldHandleSingleTouchPointer(e)) return;

        e.stopPropagation();
        const activeItem = itemRef.current;
        if (isObjectEditModeActive && objectEditModeParentId === activeItem.id) {
            return;
        }
        const lockParentId = getObjectEditLockParentId(activeItem.id);
        if (lockParentId || !isItemEditable(activeItem.id)) {
            return;
        }

        originalPosition.current = [
            activeItem.position[0],
            activeItem.position[1],
            activeItem.position[2],
        ];
        originalZoneKey.current = null;
        for (const [zoneKey, occupantId] of zoneOccupants) {
            if (occupantId === activeItem.id) {
                originalZoneKey.current = zoneKey;
                break;
            }
        }
        startPointer.current.set(e.clientX, e.clientY);
        activePointerId.current = typeof e.pointerId === "number" ? e.pointerId : null;
        activePointerIsTouch.current = isTouchPointerEvent(e);

        setMovingItemId?.(activeItem.id);

        const planeNormal = camera.getWorldDirection(new THREE.Vector3());
        plane.current.setFromNormalAndCoplanarPoint(planeNormal, object.current.position);

        const point = getPointOnPlane(e.clientX, e.clientY);
        if (!point) {
            resetDragState();
            return;
        }

        startMouse.current.copy(point);
        startPos.current.copy(object.current.position);
        startColliderBox.current.copy(colliderBoxes.get(activeItem.id)!);
        captureDragSnapshot(activeItem.id);

        isDragging.current = true;
        hasMoved.current = false;
        document.body.style.cursor = "grabbing";

        if (controls) (controls as any).enabled = false;
    };

    return {
        onPointerDown,
        isDragging,
        overlapWith
    };
};
