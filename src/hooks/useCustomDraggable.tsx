// useCustomDraggable.ts
import * as THREE from "three";

import { colliderBoxes, computeBoundingBox, hasOverlapWithOthers, helpersBoxes, useItems } from "../context/ItemsContext";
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
    const { editItem, setLastEdit, setMovingItemId, getItemType, selectedItems, items } = useItems();
    const { lightingPreset } = useCustomization();
    const isDragging = useRef(false);
    const overlapWith = useRef(null);

    const hasMoved = useRef(false);
    const startMouse = useRef(new THREE.Vector3());
    const startPos = useRef(new THREE.Vector3());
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

            // snap
            // newX = snapToGrid(newX, snaps![0]);
            // newY = snapToGrid(newY, snaps![1]);
            // newZ = snapToGrid(newZ, snaps![2] ?? 1);

            // clamp
            if (newY < minY!) newY = minY!;
            if (newY > maxY!) newY = maxY!;
            if (newZ < minZ!) newZ = minZ!;
            if (newZ > maxZ!) newZ = maxZ!;

            const deltaSnapped = new THREE.Vector3(newX, newY, newZ).sub(object.current.position);

            // const findItemById = (id: string, list: Item[]): Item | undefined => {
            //     for (const it of list) {
            //         if (it.id === id) return it;
            //         if (it.helpers) {
            //             const found = findItemById(id, it.helpers);
            //             if (found) return found;
            //         }
            //     }
            //     return undefined;
            // };

            // const snapsToHelpers = item.behaviors?.filter(b => b.type === "snapToHelper");
            // if (snapsToHelpers!.length > 0) {
            //     snapsToHelpers?.forEach(behavior => {
            //         const helperId = behavior.rules.targets[0];
            //         const helperItems = [];
            //         helpersBoxes.forEach((box, id) => {
            //             if (id === helperId) helperItems.push(box);
            //         });
            //         const helperBox = helperItems[0];
            //         console.log("Snap to helper check for item", item.id, "helper", helperId, "helperBox", helperBox);
            //         if (helperBox) {
            //             const snapOffset = new THREE.Vector3(...behavior.rules.offset!);
            //             const snapPosition = helperBox.getCenter(new THREE.Vector3()).add(snapOffset);
            //             newX = snapPosition.x;
            //             newY = snapPosition.y;
            //             newZ = snapPosition.z;
            //         }
            //     });
            // }

            // const oldPosition = object.current.position.clone();
            // object.current.position.set(newX, newY, newZ);
            // const testBox = computeBoundingBox(object.current);
            const testBox = colliderBoxes.get(item.id)!.clone();

            testBox.translate(deltaSnapped);
            const avoidCollisions = item.behaviors?.filter(b => b.type === "avoidCollision");
            let collided = false;

            if (avoidCollisions!.length > 0) {

                avoidCollisions?.forEach(behavior => {
                    // const testBox = computeBoundingBox(object.current);
                    // colliderBoxes.set(item.id, testBox);
                    console.log(behavior.rules.offset);
                    testBox.expandByVector(behavior.rules.offset ? new THREE.Vector3(...behavior.rules.offset) : new THREE.Vector3(0, 0, 0));
                    const overlapId = hasOverlapWithOthers(item.id, testBox);
                    const overlapType = getItemType(overlapId);
                    const overlap = avoidCollisions?.find(behavior => behavior.rules.targets.includes(overlapType!));
                    if (overlap) {
                        collided = true;
                    }
                    console.log("Overlap check for item", item.id, "overlap:", overlap, overlapType);
                });


            }
            if (collided) {

                // object.current.position.copy(oldPosition);


            } else {
                const testBox = colliderBoxes.get(item.id)!.clone();
                testBox.translate(deltaSnapped);
                colliderBoxes.set(item.id, testBox);
                setLastEdit((prev) => prev + 1);
                editItem(item.id, { position: [newX, newY, newZ] });

                // console.log(selectedItems, "selected items during move");
                // selectedItems.forEach(id => {
                //     if (id === item.id) return;
                //     const selectedItem = items.find(i => i.id === id);
                //     if (!selectedItem) return;

                //     editItem(id, {
                //         position: selectedItem.position!.map((coord, index) => coord + deltaSnapped.getComponent(index)) as [number, number, number]
                //     });
                // });
                // object.current.position.set(newX, newY, newZ);

            }
            // overlapWith.current = overlap;
            // editItem(item.id, { selected: true });


        };

        const handlePointerUp = (e: PointerEvent) => {
            if (!isDragging.current || !object.current) return;
            isDragging.current = false;
            document.body.style.cursor = "default";
            const { snaps, minY, maxY, minZ, maxZ } = item;
            const newX = snapToGrid(object.current.position.x, snaps![0]);
            const newY = snapToGrid(object.current.position.y, snaps![1]);
            const newZ = snapToGrid(object.current.position.z, snaps![2] ?? 1);
            object.current.position.set(newX, newY, newZ);
            setMovingItemId?.(null);

            // Riabilita OrbitControls
            if (controls) (controls as any).enabled = true;

            // Aggiorna la posizione solo se c'è stato un vero drag, non un semplice click
            if (hasMoved.current) {
                const p = object.current.position;
                editItem(item.id, { position: [p.x, p.y, p.z] });
                setLastEdit((prev) => prev + 1);
            }
            hasMoved.current = false;
        };

        dom.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);

        // object.current.addEventListener("pointerdown", onPointerDown);

        return () => {
            dom.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerUp);

        };



    }, [item.id, colliderBoxes, items]);

    const onPointerDown = (e: THREE.Event & { clientX: number; clientY: number }) => {
        if (!object.current || ["daylight", "nightlight"].includes(lightingPreset)) return;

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
