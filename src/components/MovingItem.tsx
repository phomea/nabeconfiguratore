// MovingObject.tsx

import * as THREE from "three";

import { Billboard, Html, useTexture } from "@react-three/drei";
import { Item, colliderBoxes, computeBoundingBox, hasOverlapWithOthers, useItems } from "../context/ItemsContext";
import React, { Suspense, useEffect, useRef } from "react";
import { RefreshCircle1ClockwiseBulk, SlidersHorizontalSquare2Outlined, Trash3Outlined } from "@lineiconshq/free-icons";
import { ThreeElements, useFrame, useLoader } from "@react-three/fiber";

import { DimensionsHelper } from "./DimensionHelper";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import Lineicons from "@lineiconshq/react-lineicons";
import StillItem from "./StillItem";
import { memo } from "react";
import { useControls } from "../context/ControlsContext";
import { useCustomDraggable } from "../hooks/useCustomDraggable";
import { useCustomization } from "../context/CustomizationContext";
import useDraggable from "../hooks/useDraggable";

type MovingObjectProps = {

  item: Item;
};

type MovingItemProps = ThreeElements['mesh'] & {
  item: Item;
};


const MovingItem = ({
  // model,
  // position = [0, 0, 0],
  // minY = 1,
  // maxY = 100,
  // minZ = 0,
  // maxZ = 100,
  // snaps = [0.025, 0.025, 0.025],
  // enableMovement = true,
  // items = [],
  // parentMoving = false,
  item,
}: MovingItemProps) => {
  const { model, items = [], position = [0, 0, 0] } = item;
  const gltf = useLoader(GLTFLoader, `/assets/models/libreria/${model}.glb`);
  const [hover, setHover] = React.useState(false);

  const ref = useRef<THREE.Mesh>(null!);
  const refPrimitive = useRef<THREE.Mesh>(null!);
  const { modifier } = useControls();
  const { addItem, updateSelectedItems, removeItem, updateItems, editItem, movingItemId } = useItems();


  const { onPointerDown, isDragging, overlapWith } = useCustomDraggable({
    movingObject: ref,
    object: ref, // o refPrimitive se vuoi il pivot esattamente sul modello
    boundingBoxObject: refPrimitive,
    item,

  });




  const clickDownPos = useRef({ x: 0, y: 0 });
  const CLICK_THRESHOLD = 5;

  // mesh segue sempre item.position (quando NON stiamo trascinando con DragControls)
  useEffect(() => {
    if (!ref.current && movingItemId !== item.id) return;

    ref.current.position.set(
      position[0],
      position[1],
      position[2]
    );
    // const box = computeBoundingBox(refPrimitive.current);
    // colliderBoxes.set(item.id, box);
  }, [
    position[0],
    position[1],
    position[2],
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

  //       // let color =
  //       //   item.selected || hover || parentMoving ? "#ffffff" : mapColor;

  //       let color = item.selected ? "#ffffff" : mapColor;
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
  // }, [clonedScene, hover, item.selected, customizationColor, t, overlapWith]);




  let color = "#eeeeee";
  if (item.selected) {
    color = "#ffff00";
  } else if (hover) {
    color = "#ffffff";
  }

  // if (overlapWith.current) {
  //   console.log("Item", item.id, "is overlapping with others", overlapWith.current);
  //   color = "#ff0000";
  // }





  return (
    <group>
      <mesh
        ref={ref}
        onPointerDown={(e) => {
          clickDownPos.current = { x: e.clientX, y: e.clientY };
          onPointerDown(e);

        }}
        onClick={(e) => {
          // if (enableMovement) {
          //   e.stopPropagation();
          // }
          // if (enableMovement === false) return;



          const dx = e.clientX - clickDownPos.current.x;
          const dy = e.clientY - clickDownPos.current.y;
          if (Math.sqrt(dx * dx + dy * dy) >= CLICK_THRESHOLD) return;

          editItem(item.id, { selected: !item.selected });
          item.selected = !item.selected;
          // editItem(item.id, { selected: !item.selected });
          if (modifier === "shift") {
            updateSelectedItems();
          } else {
            updateSelectedItems(item.id);
          }
        }}
        onPointerEnter={() => {
          // if (enableMovement === false) return;
          setHover(true);
          document.body.style.cursor = "cell";
        }}
        onPointerLeave={() => {
          // if (enableMovement === false) return;
          setHover(false);
          document.body.style.cursor = "default";
        }}
      >
        <group
        // rotation={[
        //   item.rotation[0],
        //   item.rotation[1],
        //   item.rotation[2],
        // ]}
        >
          <StillItem
            ref={refPrimitive}
            item={item}
            color={color}
          />

          {/* <primitive object={clonedScene} ref={refPrimitive} /> */}
          {/* {items.map((child, index) => (
            <StillItem
              item={{ ...child, selected: item.selected }}
              position={child.position}
              key={index}
              color={color}
            />
          ))} */}
        </group>
      </mesh>

      {(item.showQuotes || item.selected) && (
        <Suspense fallback={null}>
          <DimensionsHelper
            items={[]}
            targetRef={refPrimitive}
            color="blue"
            gap={0.1}
          />
        </Suspense>
      )}

      {item.selected && (
        <Billboard
          position={[
            item.position[0],
            item.position[1],
            item.position[2] + 0.3,
          ]}
        >
          <group>
            {/* <mesh
              position={[-0.1, 0, 0]}
              renderOrder={999}
              onClick={(e) => e.stopPropagation()}
            >
              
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
            </mesh> */}

            {/* <mesh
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
            </mesh> */}

            <mesh position={[-0.2, 0, 0]} renderOrder={999}>
              <Html distanceFactor={1} transform renderOrder={999}>
                <div className="flex flex-row gap-2">
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(item.id);

                    }}
                    style={{

                      borderRadius: "999px",
                      padding: 4,
                    }}
                    className="aspect-square w-8 items-center justify-center  flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                  >
                    <div
                      style={{
                        color: "black",
                        fontSize: 12,
                        fontWeight: "bold",
                      }}
                    >
                      <Lineicons icon={Trash3Outlined} size={18} />
                    </div>
                  </div>
                  {item.transforms?.length && (

                    <div
                      onClick={(e) => {
                        e.stopPropagation();

                        if (item.transformIndex != undefined) {
                          const nextIndex =
                            item.transformIndex + 1 < item.transforms!.length
                              ? item.transformIndex + 1
                              : 0;
                          editItem(item.id, {
                            transformIndex: nextIndex,
                            rotation: item.transforms![nextIndex].rotation,
                            scale: item.transforms![nextIndex].scale,
                            maxX: item.transforms![nextIndex].maxX,
                            maxY: item.transforms![nextIndex].maxY,
                            maxZ: item.transforms![nextIndex].maxZ,
                            minX: item.transforms![nextIndex].minX,
                            minY: item.transforms![nextIndex].minY,
                            minZ: item.transforms![nextIndex].minZ,
                            snaps: item.transforms![nextIndex].snaps,
                          });

                        }
                      }}
                      style={{

                        borderRadius: "999px",
                        padding: 4,
                      }}
                      className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                    >
                      <div
                        style={{
                          color: "black",
                          fontSize: 12,
                          fontWeight: "bold",
                        }}
                      >
                        <Lineicons icon={RefreshCircle1ClockwiseBulk} size={18} />
                      </div>
                    </div>

                  )}



                  {item.variants?.length && (

                    <div
                      onClick={(e) => {
                        e.stopPropagation();

                        if (item.variant != undefined) {
                          const nextIndex =
                            item.variant + 1 < item.variants!.length
                              ? item.variant + 1
                              : 0;
                          editItem(item.id, {
                            variant: nextIndex,
                            ...item.variants![nextIndex],
                          });

                          console.log({
                            variant: nextIndex,
                            ...item.variants![nextIndex],
                          });
                        }
                      }}
                      style={{

                        borderRadius: "999px",
                        padding: 4,
                      }}
                      className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                    >
                      <div
                        style={{
                          color: "black",
                          fontSize: 12,
                          fontWeight: "bold",
                        }}
                      >
                        <Lineicons icon={RefreshCircle1ClockwiseBulk} size={18} />
                      </div>
                    </div>

                  )}




                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      editItem(item.id, { showQuotes: !item.showQuotes });
                    }}
                    style={{

                      borderRadius: "999px",
                      padding: 4,
                    }}
                    className="aspect-square w-8 items-center justify-center  flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                  >
                    <div
                      style={{
                        color: "black",
                        fontSize: 12,
                        fontWeight: "bold",
                      }}
                    >
                      <Lineicons icon={SlidersHorizontalSquare2Outlined} size={18} />
                    </div>
                  </div>
                </div>
              </Html>
            </mesh>
            {/* <mesh position={[-0.3, 0, 0]} renderOrder={999}>
              <Html distanceFactor={1} transform renderOrder={999}>
                <div
                  onClick={(e) => {
                    e.stopPropagation();

                    if (item.transformIndex != undefined) {
                      const nextIndex =
                        item.transformIndex + 1 < item.transforms!.length
                          ? item.transformIndex + 1
                          : 0;

                      // item.transformIndex = nextIndex;
                      // item.rotation = item.transforms![nextIndex].rotation;
                      // item.scale = item.transforms![nextIndex].scale;
                      // item.maxX = item.transforms![nextIndex].maxX;
                      // item.maxY = item.transforms![nextIndex].maxY;
                      // item.maxZ = item.transforms![nextIndex].maxZ;
                      // item.minX = item.transforms![nextIndex].minX;
                      // item.minY = item.transforms![nextIndex].minY;
                      // item.minZ = item.transforms![nextIndex].minZ;
                      // item.snaps = item.transforms![nextIndex].snaps;
                      // updateItems();
                      editItem(item.id, {
                        transformIndex: nextIndex,
                        rotation: item.transforms![nextIndex].rotation,
                        scale: item.transforms![nextIndex].scale,
                        maxX: item.transforms![nextIndex].maxX,
                        maxY: item.transforms![nextIndex].maxY,
                        maxZ: item.transforms![nextIndex].maxZ,
                        minX: item.transforms![nextIndex].minX,
                        minY: item.transforms![nextIndex].minY,
                        minZ: item.transforms![nextIndex].minZ,
                        snaps: item.transforms![nextIndex].snaps,
                      });

                    }
                  }}
                  style={{

                    borderRadius: "999px",
                    padding: 4,
                  }}
                  className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                >
                  <div
                    style={{
                      color: "black",
                      fontSize: 12,
                      fontWeight: "bold",
                    }}
                  >
                    <Lineicons icon={RefreshCircle1ClockwiseBulk} size={18} />
                  </div>
                </div>
              </Html>
            </mesh> */}
          </group>
        </Billboard>
      )}
    </group>
  );
};



export default memo(MovingItem);
