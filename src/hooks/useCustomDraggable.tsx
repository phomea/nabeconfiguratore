import * as THREE from "three";

import { colliderBoxes, dropZoneBoxes, hasOverlapWithOthers, isZoneOccupied, useItems, zoneOccupants } from "../context/ItemsContext";
import { useEffect, useRef } from "react";

import { DROP_ZONE } from "../config/config";
import { Item } from "../types/Item";
import { isViewOnly } from "../config/lighting";
import { useCustomization } from "../context/CustomizationContext";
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
    const { camera, gl, controls } = useThree();
    const { editItem, setLastEdit, setMovingItemId, getItemType, items, setHoveredDropZoneKey } = useItems();
    const { lightingPreset } = useCustomization();
    const isDragging = useRef(false);
    const overlapWith = useRef(null);

    const hasMoved = useRef(false);
    const startMouse = useRef(new THREE.Vector3());
    const startPos = useRef(new THREE.Vector3());
    const startColliderBox = useRef(new THREE.Box3());
    const originalPosition = useRef<[number, number, number]>([0, 0, 0]);
    const plane = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0));
    const raycaster = useRef(new THREE.Raycaster());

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
        if (!item.zoneType) return null;
        const itemBox = colliderBoxes.get(item.id);
        if (!itemBox) return null;

        const excludeIds = [item.id];

        for (const [zoneKey, entry] of dropZoneBoxes) {
            if (entry.parentId === item.id) continue;
            if (!entry.zone.acceptTypes.includes(item.zoneType)) continue;

            if (isZoneOccupied(entry, excludeIds, items)) continue;

            const expandedZone = entry.box.clone().expandByScalar(DROP_ZONE.hoverExpand);
            if (itemBox.intersectsBox(expandedZone)) {
                return zoneKey;
            }
        }
        return null;
    };

    useEffect(() => {
        const dom = gl.domElement;
        if (!object.current || isViewOnly(lightingPreset)) return;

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

            // Clamp to bounds
            if (newY < minY!) newY = minY!;
            if (newY > maxY!) newY = maxY!;
            if (newZ < minZ!) newZ = minZ!;
            if (newZ > maxZ!) newZ = maxZ!;

            // const deltaSnapped = new THREE.Vector3(newX, newY, newZ).sub(object.current.position);
            const deltaSnapped = new THREE.Vector3(newX, newY, newZ).sub(startPos.current);

            const testBox = startColliderBox.current.clone();
            testBox.translate(deltaSnapped);

            const avoidCollisions = item.behaviors?.filter(b => b.type === "avoidCollision");
            let collided = false;

            if (avoidCollisions && avoidCollisions.length > 0) {
                avoidCollisions.forEach(behavior => {
                    testBox.expandByVector(
                        behavior.rules.offset
                            ? new THREE.Vector3(...behavior.rules.offset)
                            : new THREE.Vector3(0, 0, 0)
                    );
                    const overlapId = hasOverlapWithOthers(item.id, testBox);
                    const overlapType = getItemType(overlapId);
                    if (avoidCollisions.find(b => b.rules.targets.includes(overlapType!))) {
                        collided = true;
                    }
                });
            }

            if (!collided) {
                // const updatedBox = colliderBoxes.get(item.id)!.clone();
                // updatedBox.translate(deltaSnapped); // Update collider box position

                colliderBoxes.set(item.id, startColliderBox.current.clone().translate(deltaSnapped));
                // setLastEdit((prev) => prev + 1);
                editItem(item.id, { position: [newX, newY, newZ] }, false);
            }

            // Check drop zone overlap for highlighting
            const hoveredZone = findOverlappingDropZone();
            setHoveredDropZoneKey?.(hoveredZone);
        };

        const handlePointerUp = () => {
            if (!isDragging.current || !object.current) return;
            isDragging.current = false;
            document.body.style.cursor = "default";

            setMovingItemId?.(null);
            setHoveredDropZoneKey?.(null);

            if (controls) (controls as any).enabled = true;

            if (hasMoved.current) {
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
                            !entry.zone.snapToZone || (entry.zone.snapToZone && entry.zone.snapToZone[0]) ? entry.box.min.x : object.current.position.x,
                            !entry.zone.snapToZone || (entry.zone.snapToZone && entry.zone.snapToZone[1]) ? entry.box.min.y : object.current.position.y,
                            !entry.zone.snapToZone || (entry.zone.snapToZone && entry.zone.snapToZone[2]) ? entry.box.min.z : object.current.position.z,
                        ];
                        console.log(!entry.zone.snapToZone || (entry.zone.snapToZone && entry.zone.snapToZone[1]))
                        object.current.position.set(snapPos[0], snapPos[1], snapPos[2]);
                        zoneOccupants.set(hoveredZoneKey, item.id!);
                        editItem(item.id, { position: snapPos });
                        // setLastEdit((prev) => prev + 1);
                    }
                } else if (item.movementMode === "zone-locked") {
                    // Not over a valid zone: return to original position
                    object.current.position.set(...originalPosition.current);
                    editItem(item.id, { position: [...originalPosition.current] });
                    // setLastEdit((prev) => prev + 1);
                } else {
                    // Free movement: snap to grid
                    const { snaps } = item;
                    const newX = snapToGrid(object.current.position.x, snaps![0]);
                    const newY = snapToGrid(object.current.position.y, snaps![1]);
                    const newZ = snapToGrid(object.current.position.z, snaps![2] ?? 1);
                    object.current.position.set(newX, newY, newZ);
                    editItem(item.id, { position: [newX, newY, newZ] });
                    // setLastEdit((prev) => prev + 1);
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
    }, [item.id]);

    const onPointerDown = (e: THREE.Event & { clientX: number; clientY: number }) => {
        if (!object.current || isViewOnly(lightingPreset)) return;

        e.stopPropagation();

        originalPosition.current = [
            item.position[0],
            item.position[1],
            item.position[2],
        ];

        setMovingItemId?.(item.id);

        const planeNormal = camera.getWorldDirection(new THREE.Vector3());
        plane.current.setFromNormalAndCoplanarPoint(planeNormal, object.current.position);

        const point = getPointOnPlane(e.clientX, e.clientY);
        if (!point) return;

        startMouse.current.copy(point);
        startPos.current.copy(object.current.position);
        startColliderBox.current.copy(colliderBoxes.get(item.id)!);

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
