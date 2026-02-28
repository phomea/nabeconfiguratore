// useCustomDraggable.ts
import * as THREE from "three";

import { colliderBoxes, computeBoundingBox, dropZoneBoxes, hasOverlapWithOthers, helpersBoxes, zoneOccupants, useItems } from "../context/ItemsContext";
import { useEffect, useRef } from "react";

import { Item } from "../types/Item";
import { useCustomization } from "../context/CustomizationContext";
import { useState } from "react";
import { useThree } from "@react-three/fiber";

const snapToGrid = (value: number, snap: number) =>
    Math.round(value / snap) * snap;


type UseCustomDraggableProps = {
    movingObject: React.RefObject<THREE.Mesh>;
    object: React.RefObject<THREE.Mesh>;
    boundingBoxObject: React.RefObject<THREE.Mesh>;
    item: Item;
};

export const useCustomDraggable = ({ movingObject, object, boundingBoxObject, item }: UseCustomDraggableProps) => {
    const { camera, gl, scene, controls } = useThree();
    const { editItem, setLastEdit, setMovingItemId, getItemType, selectedItems, items, setHoveredDropZoneKey } = useItems();
    const { lightingPreset } = useCustomization();
    const isDragging = useRef(false);
    const overlapWith = useRef(null);

    const hasMoved = useRef(false);
    const startMouse = useRef(new THREE.Vector3());
    const startPos = useRef(new THREE.Vector3());
    const originalPosition = useRef<[number, number, number]>([0, 0, 0]);
    const plane = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)); // piano XY
    const raycaster = useRef(new THREE.Raycaster());



    // converte coordinate schermo in punto sul piano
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

    // Find which drop zone (if any) overlaps with the item's current collider box
    const findOverlappingDropZone = (): string | null => {
        if (!item.zoneType) return null;
        const itemBox = colliderBoxes.get(item.id);
        if (!itemBox) return null;

        for (const [zoneKey, entry] of dropZoneBoxes) {
            if (entry.parentId === item.id) continue;
            if (!entry.zone.acceptTypes.includes(item.zoneType)) continue;

            // Check if zone is occupied by a compatible item (matching zoneType)
            // Expand zone box slightly to handle thin zones (e.g. z-scale 0.001)
            const expandedOccBox = entry.box.clone().expandByScalar(0.02);
            let occupied = false;
            for (const [colliderId, colliderBox] of colliderBoxes) {
                if (colliderId === item.id) continue;
                if (colliderId === entry.parentId) continue;
                if (colliderBox.intersectsBox(expandedOccBox)) {
                    const occupyingItem = items.find(i => i.id === colliderId);
                    if (occupyingItem?.zoneType && entry.zone.acceptTypes.includes(occupyingItem.zoneType)) {
                        occupied = true;
                        break;
                    }
                }
            }
            // Also check via zoneOccupants: use occupant's collider box against expanded zone
            if (!occupied) {
                for (const [, occupantId] of zoneOccupants) {
                    if (occupantId === item.id) continue;
                    if (occupantId === entry.parentId) continue;
                    const occupantBox = colliderBoxes.get(occupantId);
                    if (!occupantBox) continue;
                    if (occupantBox.intersectsBox(expandedOccBox)) {
                        const occupyingItem = items.find(i => i.id === occupantId);
                        if (occupyingItem?.zoneType && entry.zone.acceptTypes.includes(occupyingItem.zoneType)) {
                            occupied = true;
                            break;
                        }
                    }
                }
            }

            if (occupied) continue;

            const expandedZone = entry.box.clone().expandByScalar(0.05);
            if (itemBox.intersectsBox(expandedZone)) {
                return zoneKey;
            }
        }
        return null;
    };

    useEffect(() => {
        const dom = gl.domElement;
        if (!object.current || ["daylight", "nightlight"].includes(lightingPreset)) return;

        const handlePointerMove = (e: PointerEvent) => {
            if (!isDragging.current || !object.current) return;

            const currentPoint = getPointOnPlane(e.clientX, e.clientY);
            if (!currentPoint) return;

            hasMoved.current = true;
            const { snaps, minY, maxY, minZ, maxZ } = item;

            const delta = currentPoint.clone().sub(startMouse.current);

            let newX = startPos.current.x + delta.x;
            let newY = startPos.current.y + delta.y;
            let newZ = startPos.current.z + delta.z;

            // clamp
            if (newY < minY!) newY = minY!;
            if (newY > maxY!) newY = maxY!;
            if (newZ < minZ!) newZ = minZ!;
            if (newZ > maxZ!) newZ = maxZ!;

            const deltaSnapped = new THREE.Vector3(newX, newY, newZ).sub(object.current.position);

            const testBox = colliderBoxes.get(item.id)!.clone();

            testBox.translate(deltaSnapped);
            const avoidCollisions = item.behaviors?.filter(b => b.type === "avoidCollision");
            let collided = false;

            if (avoidCollisions && avoidCollisions!.length > 0) {

                avoidCollisions?.forEach(behavior => {
                    testBox.expandByVector(behavior.rules.offset ? new THREE.Vector3(...behavior.rules.offset) : new THREE.Vector3(0, 0, 0));
                    const overlapId = hasOverlapWithOthers(item.id, testBox);
                    const overlapType = getItemType(overlapId);
                    const overlap = avoidCollisions?.find(behavior => behavior.rules.targets.includes(overlapType!));
                    if (overlap) {
                        collided = true;
                    }
                });


            }
            if (collided) {
                // Don't move

            } else {
                const testBox = colliderBoxes.get(item.id)!.clone();
                testBox.translate(deltaSnapped);
                colliderBoxes.set(item.id, testBox);
                setLastEdit((prev) => prev + 1);
                editItem(item.id, { position: [newX, newY, newZ] });
            }

            // Check drop zone overlap for highlighting
            const hoveredZone = findOverlappingDropZone();
            setHoveredDropZoneKey?.(hoveredZone);

        };

        const handlePointerUp = (e: PointerEvent) => {
            if (!isDragging.current || !object.current) return;
            isDragging.current = false;
            document.body.style.cursor = "default";

            setMovingItemId?.(null);
            setHoveredDropZoneKey?.(null);

            // Riabilita OrbitControls
            if (controls) (controls as any).enabled = true;

            // Aggiorna la posizione solo se c'è stato un vero drag, non un semplice click
            if (hasMoved.current) {
                // Check if we're over a compatible drop zone
                const hoveredZoneKey = findOverlappingDropZone();

                // Clear old zone occupancy for this item
                for (const [zk, occupantId] of zoneOccupants) {
                    if (occupantId === item.id) { zoneOccupants.delete(zk); break; }
                }

                if (hoveredZoneKey) {
                    // Snap to drop zone
                    const entry = dropZoneBoxes.get(hoveredZoneKey);
                    if (entry) {
                        const snapPos: [number, number, number] = [
                            entry.box.min.x,
                            entry.box.min.y,
                            entry.box.min.z,
                        ];
                        object.current.position.set(snapPos[0], snapPos[1], snapPos[2]);
                        zoneOccupants.set(hoveredZoneKey, item.id!);
                        editItem(item.id, { position: snapPos });
                        setLastEdit((prev) => prev + 1);
                    }
                } else if (item.movementMode === "zone-locked") {
                    // Not over a valid zone and zone-locked: return to original position
                    object.current.position.set(
                        originalPosition.current[0],
                        originalPosition.current[1],
                        originalPosition.current[2]
                    );
                    editItem(item.id, { position: [...originalPosition.current] });
                    setLastEdit((prev) => prev + 1);
                } else {
                    // Free movement: snap to grid and stay
                    const { snaps } = item;
                    const newX = snapToGrid(object.current.position.x, snaps![0]);
                    const newY = snapToGrid(object.current.position.y, snaps![1]);
                    const newZ = snapToGrid(object.current.position.z, snaps![2] ?? 1);
                    object.current.position.set(newX, newY, newZ);
                    editItem(item.id, { position: [newX, newY, newZ] });
                    setLastEdit((prev) => prev + 1);
                }
            }
            hasMoved.current = false;
        };

        dom.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);

        return () => {
            dom.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerUp);

        };



    }, [item.id, colliderBoxes, items]);

    const onPointerDown = (e: THREE.Event & { clientX: number; clientY: number }) => {
        if (!object.current || ["daylight", "nightlight"].includes(lightingPreset)) return;

        // Prevent event from reaching objects behind this one
        e.stopPropagation();

        // Save original position for zone-locked return
        originalPosition.current = [
            item.position[0],
            item.position[1],
            item.position[2],
        ];

        setMovingItemId?.(item.id);

        // Piano perpendicolare alla camera che passa per l'oggetto (come DragControls)
        const planeNormal = camera.getWorldDirection(new THREE.Vector3());
        plane.current.setFromNormalAndCoplanarPoint(planeNormal, object.current.position);

        const point = getPointOnPlane(e.clientX, e.clientY);
        if (!point) return;

        startMouse.current.copy(point);
        startPos.current.copy(object.current.position);

        isDragging.current = true;
        hasMoved.current = false;
        document.body.style.cursor = "grabbing";


        // Disabilita OrbitControls durante il drag
        if (controls) (controls as any).enabled = false;
    };

    return {
        onPointerDown,
        isDragging,
        overlapWith
    };
};
