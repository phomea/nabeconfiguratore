// MovingObject.tsx

import * as THREE from "three";

import { Billboard, Html, useTexture } from "@react-three/drei";
import { Item, colliderBoxes, computeBoundingBox, hasOverlapWithOthers, useItems } from "../context/ItemsContext";
import React, { Suspense, useEffect, useRef } from "react";

import { DimensionsHelper } from "./DimensionHelper";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { MODEL_BASE_PATH } from "../config/assets";
import StillItem from "./StillItem";
import { useControls } from "../context/ControlsContext";
import { useCustomDraggable } from "../hooks/useCustomDraggable";
import { useCustomization } from "../context/CustomizationContext";
import useDraggable from "../hooks/useDraggable";
import { useLoader } from "@react-three/fiber";
import {
  isTouchPointerEvent,
  shouldHandleSingleTouchPointer,
  startSingleTouchHold,
} from "../utils/touchInteraction";

type MovingObjectProps = {
  model: string;
  position?: [number, number, number];
  minY?: number;
  maxY?: number;
  minZ?: number;
  maxZ?: number;
  snaps?: [number, number, number];
  enableMovement?: boolean;
  items?: Item[];
  parentMoving?: boolean;
  item: Item;
};

const MovingObject = ({
  model,
  position = [0, 0, 0],
  minY = 1,
  maxY = 100,
  minZ = 0,
  maxZ = 100,
  snaps = [0.025, 0.025, 0.025],
  enableMovement = true,
  items = [],
  parentMoving = false,
  item,
}: MovingObjectProps) => {
  const gltf = useLoader(GLTFLoader, `${MODEL_BASE_PATH}/${model}.glb`);
  const [hover, setHover] = React.useState(false);

  const ref = useRef<THREE.Mesh>(null!);
  const refPrimitive = useRef<THREE.Mesh>(null!);

  const clonedScene = React.useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  const { color: customizationColor } = useCustomization();
  const { modifier } = useControls();
  const { addItem, updateSelectedItems, removeItem, updateItems } = useItems();


  const { onPointerDown, isDragging, overlapWith } = useCustomDraggable({
    object: ref, // o refPrimitive se vuoi il pivot esattamente sul modello
    item,

  });



  // const { Controls } = useDraggable({
  //   object: ref,
  //   item: {
  //     ...item,
  //     minY,
  //     maxY,
  //     minZ,
  //     maxZ,
  //     snaps,
  //   },
  // });

  // const woodTexture = useTexture({
  //   map: "/assets/textures/Wood_032_basecolor.png",
  //   normalMap: "/assets/textures/Wood_032_normal.png",
  //   roughnessMap: "/assets/textures/Wood_032_roughness.png",
  //   aoMap: "/assets/textures/Wood_032_ambientOcclusion.png",
  // });

  // const t = woodTexture;
  // const repeat = 2;

  // t.map.repeat.set(repeat, repeat);
  // t.map.wrapS = THREE.RepeatWrapping;
  // t.map.wrapT = THREE.RepeatWrapping;

  // t.normalMap.repeat.set(repeat, repeat);
  // t.normalMap.wrapS = THREE.RepeatWrapping;
  // t.normalMap.wrapT = THREE.RepeatWrapping;

  // t.roughnessMap.repeat.set(repeat, repeat);
  // t.roughnessMap.wrapS = THREE.RepeatWrapping;
  // t.roughnessMap.wrapT = THREE.RepeatWrapping;

  // t.aoMap.repeat.set(repeat, repeat);
  // t.aoMap.wrapS = THREE.RepeatWrapping;
  // t.aoMap.wrapT = THREE.RepeatWrapping;

  const isOverlapping = useRef(false);
  const clickDownPos = useRef({ x: 0, y: 0 });
  const pointerDownWasTouch = useRef(false);
  const pointerDownCanInteract = useRef(true);
  const touchHoldCancel = useRef<(() => void) | null>(null);
  const CLICK_THRESHOLD = 5;

  // mesh segue sempre item.position (quando NON stiamo trascinando con DragControls)
  useEffect(() => {
    if (!ref.current) return;

    ref.current.position.set(
      item.position[0],
      item.position[1],
      item.position[2]
    );

    if (enableMovement) {
      const box = computeBoundingBox(refPrimitive.current);
      colliderBoxes.set(item.id, box);
      isOverlapping.current = hasOverlapWithOthers(item.id, box);
    }
  }, [
    item.position[0],
    item.position[1],
    item.position[2],
    enableMovement,
    item.id,
  ]);

  // materiali (hover / selezione / collisione)
  // React.useEffect(() => {
  //   clonedScene.traverse((child) => {
  //     if ((child as THREE.Mesh).isMesh) {
  //       const mesh = child as THREE.Mesh;
  //       mesh.castShadow = true;
  //       mesh.receiveShadow = true;

  //       const mapColor =
  //         customizationColor === "wood" ? "#aaaaaa" : "#eeeeee";

  //       let color =
  //         item.selected || hover || parentMoving ? "#ffffff" : mapColor;

  //       if (item.selected) {
  //         color = "#ffff00";
  //       }

  //       const mat = new THREE.MeshStandardMaterial({
  //         map: customizationColor === "wood" ? t.map : undefined,
  //         normalMap: t.normalMap,
  //         normalScale: new THREE.Vector2(2, 2),
  //         roughnessMap: t.roughnessMap,
  //         aoMap: t.aoMap,
  //         roughness: customizationColor === "wood" ? 5 : 0.8,
  //         metalness: customizationColor === "wood" ? 0 : 0.1,
  //         color: new THREE.Color(color),
  //       });

  //       if (overlapWith.current) {
  //         mat.color = new THREE.Color("#ff0000");
  //       }

  //       mesh.material = mat;
  //     }
  //   });
  // }, [clonedScene, hover, parentMoving, item.selected, customizationColor, t, overlapWith]);



  // const processBehavior = (behavior: any) => {
  //   if (!bbox) return false;
  //   if (behavior.type === "addItem") {
  //     const testBox = new THREE.Box3(
  //       new THREE.Vector3(bbox.max.x + behavior.rules.position[0] - 0.0125, bbox.max.y + behavior.rules.position[1] - 0.0125, bbox.max.z + behavior.rules.position[2] - 0.0125),
  //       new THREE.Vector3(bbox.max.x + behavior.rules.position[0] + 0.0125, bbox.max.y + behavior.rules.position[1] + 0.0125, bbox.max.z + behavior.rules.position[2] + 0.0125)
  //     );
  //     const overlap = hasOverlapWithOthers(item.id, testBox);
  //     console.log("Test addItem behavior", item.id, overlap);

  //     return overlap;
  //   }
  // }

  return (
    <group>
      <mesh
        ref={ref}
        onPointerDown={(e) => {
          touchHoldCancel.current?.();
          touchHoldCancel.current = null;
          const wasTouch = isTouchPointerEvent(e);
          const canInteract = shouldHandleSingleTouchPointer(e);
          pointerDownWasTouch.current = wasTouch;
          pointerDownCanInteract.current = !wasTouch || canInteract;
          clickDownPos.current = { x: e.clientX, y: e.clientY };
          if (wasTouch) {
            if (!canInteract) return;
            const holdEvent = {
              clientX: e.clientX,
              clientY: e.clientY,
              pointerId: e.pointerId,
              pointerType: e.pointerType,
              isPrimary: e.isPrimary,
              stopPropagation: () => e.stopPropagation(),
            };

            touchHoldCancel.current = startSingleTouchHold(e, () => {
              touchHoldCancel.current = null;
              item.selected = !item.selected;
              if (modifier === "shift") {
                updateSelectedItems();
              } else {
                updateSelectedItems(item.id);
              }
              onPointerDown(holdEvent);
            });
            return;
          }
          onPointerDown(e);

        }}
        onClick={(e) => {
          const wasTouch = pointerDownWasTouch.current || isTouchPointerEvent(e);
          touchHoldCancel.current?.();
          touchHoldCancel.current = null;
          if (wasTouch && !pointerDownCanInteract.current) return;
          if (wasTouch) return;

          if (enableMovement) {
            e.stopPropagation();
          }
          if (enableMovement === false) return;

          const dx = e.clientX - clickDownPos.current.x;
          const dy = e.clientY - clickDownPos.current.y;
          if (Math.sqrt(dx * dx + dy * dy) >= CLICK_THRESHOLD) return;

          item.selected = !item.selected;
          // editItem(item.id, { selected: !item.selected });
          if (modifier === "shift") {
            updateSelectedItems();
          } else {
            updateSelectedItems(item.id);
          }
        }}
        onPointerEnter={() => {
          if (enableMovement === false) return;
          setHover(true);
          document.body.style.cursor = "cell";
        }}
        onPointerLeave={() => {
          if (enableMovement === false) return;
          setHover(false);
          document.body.style.cursor = "default";
        }}
      >
        <group
          rotation={[
            item.rotation[0],
            item.rotation[1],
            item.rotation[2],
          ]}
        >
          <primitive object={clonedScene} ref={refPrimitive} />
          {items.map((child, index) => (
            <StillItem
              item={{ ...child, selected: item.selected }}
              position={child.position}
              key={index} />
          ))}
        </group>
      </mesh>

      {item.showQuotes && item.selected && (
        <Suspense fallback={null}>
          <DimensionsHelper
            items={[]}
            targetRef={ref}
            color="blue"
            gap={0.1}
          />
        </Suspense>
      )}

      {enableMovement && item.selected && (
        <Billboard
          position={[
            item.position[0],
            item.position[1],
            item.position[2] + 0.3,
          ]}
        >
          <group>
            <mesh
              position={[-0.1, 0, 0]}
              renderOrder={999}
              onClick={(e) => e.stopPropagation()}
            >
              {/* <Controls /> */}
              <Html distanceFactor={1} transform renderOrder={999}>
                <div
                  style={{
                    background: "white",
                    borderRadius: "999px",
                    padding: 4,
                  }}
                >
                  <div
                    style={{
                      color: "black",
                      fontSize: 12,
                      fontWeight: "bold",
                    }}
                  >
                    M
                  </div>
                </div>
              </Html>
            </mesh>

            <mesh
              position={[-0.2, 0, 0]}
              renderOrder={999}
              onClick={(e) => {
                e.stopPropagation();
                removeItem(item.id);
              }}
            >
              <circleGeometry args={[0.04, 32]} />
              <meshBasicMaterial
                color="green"
                depthTest={false}
                depthWrite={false}
                transparent
              />
            </mesh>

            <mesh position={[-0.3, 0, 0]} renderOrder={999}>
              <Html distanceFactor={1} transform renderOrder={999}>
                <div
                  onClick={(e) => {
                    e.stopPropagation();

                    if (item.transformIndex != undefined) {
                      const nextIndex =
                        item.transformIndex + 1 < item.transforms!.length
                          ? item.transformIndex + 1
                          : 0;

                      item.transformIndex = nextIndex;
                      item.rotation = item.transforms![nextIndex].rotation;
                      item.scale = item.transforms![nextIndex].scale;
                      item.maxX = item.transforms![nextIndex].maxX;
                      item.maxY = item.transforms![nextIndex].maxY;
                      item.maxZ = item.transforms![nextIndex].maxZ;
                      item.minX = item.transforms![nextIndex].minX;
                      item.minY = item.transforms![nextIndex].minY;
                      item.minZ = item.transforms![nextIndex].minZ;
                      item.snaps = item.transforms![nextIndex].snaps;
                      updateItems();
                    }
                  }}
                  style={{
                    background: "white",
                    borderRadius: "999px",
                    padding: 4,
                  }}
                  className="aspect-square"
                >
                  <div
                    style={{
                      color: "black",
                      fontSize: 12,
                      fontWeight: "bold",
                    }}
                  >
                    M
                  </div>
                </div>
              </Html>
            </mesh>
          </group>
        </Billboard>
      )}
    </group>
  );
};

export default MovingObject;
