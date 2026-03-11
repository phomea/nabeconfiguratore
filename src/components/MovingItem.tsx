import * as THREE from "three";

import { Billboard, Html } from "@react-three/drei";
import { COLORS, UI } from "../config/config";
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { RefreshCircle1ClockwiseBulk, SlidersHorizontalSquare2Outlined, Trash3Outlined } from "@lineiconshq/free-icons";
import { ThreeElements, useLoader } from "@react-three/fiber";
import { colliderBoxes, useItems } from "../context/ItemsContext";

import { DimensionsHelper } from "./DimensionHelper";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { Item } from "../types/Item";
import Lineicons from "@lineiconshq/react-lineicons";
import { MODEL_BASE_PATH } from "../config/assets";
import StillItem from "./StillItem";
import { memo } from "react";
import { useControls } from "../context/ControlsContext";
import { useCustomDraggable } from "../hooks/useCustomDraggable";

type MovingItemProps = ThreeElements['mesh'] & {
  item: Item;
};


type ItemStates = "default" | "hover" | "selected" | "error" | "changing" | "deleting";

const MovingItem = ({ item }: MovingItemProps) => {
  const { model, position = [0, 0, 0] } = item;
  const gltf = useLoader(GLTFLoader, `${MODEL_BASE_PATH}/${model}.glb`);
  const [hover, setHover] = React.useState(false);


  const [itemState, setItemState] = React.useState<ItemStates>("default");

  const ref = useRef<THREE.Mesh>(null!);
  const refPrimitive = useRef<THREE.Mesh>(null!);
  const { modifier } = useControls();
  const { updateSelectedItems, selectedItems, removeItem, editItem, movingItemId, lastEdit } = useItems();

  const { onPointerDown } = useCustomDraggable({
    movingObject: ref,
    object: ref,
    boundingBoxObject: refPrimitive,
    item,
  });

  const clickDownPos = useRef({ x: 0, y: 0 });

  // Sync mesh position with item state before children effects run (bbox init correctness).
  useLayoutEffect(() => {
    if (!ref.current) return;
    ref.current.position.set(position[0], position[1], position[2]);
  }, [position[0], position[1], position[2], item.id]);

  let color: string = COLORS.default;
  if (item.selected) {
    color = COLORS.selected;
  } else if (hover) {
    color = COLORS.hover;
  }

  switch (itemState) {
    case "error":
      color = COLORS.itemState.error;
      break;
    case "selected":
      color = COLORS.itemState.selected;
      break;
    case "hover":
      color = COLORS.itemState.hover;
      break;
    case "changing":
      color = COLORS.itemState.changing;
      break;
    case "deleting":
      color = COLORS.itemState.deleting;
      break;
    default:
      break;
  }

  color = movingItemId === item.id ? COLORS.itemState.changing : color;



  // const showMenu = useMemo(() => !movingItemId && (selectedItems.length == 0 || selectedItems.includes(item.id)) && (item.selected || (item.variants && !item.variantLocked)), [item.selected, item.variants, item.variantLocked, selectedItems, movingItemId]);
  const showMenu = useMemo(() => {
    if (item.menuVisibility === "always") return !movingItemId && (selectedItems.length == 0 || selectedItems.includes(item.id));
    if (item.menuVisibility === "never") return false;
    if (movingItemId) return false;
    if (item.menuVisibility === "hovered") return item.selected || itemState === "hover";
    // Default to "selected"
    return item.selected;

  }, [item.selected, item.variants, item.id, item.variantLocked, selectedItems, movingItemId, itemState]);

  const box = colliderBoxes.get(item.id);
  const centerOfBBox = useMemo(() => {
    if (box) {
      const center = new THREE.Vector3();
      box.getCenter(center);
      return [center.x, center.y, center.z];
    }
    return [0, 0, 0];

  }, [box, item.position[0], item.position[1], item.position[2], lastEdit]);
  return (
    <group
      onPointerEnter={() => {

        setItemState("hover");
        document.body.style.cursor = "cell";
      }}
      onPointerLeave={() => {

        setItemState("default");
        document.body.style.cursor = "default";
      }}
    >
      <mesh
        ref={ref}
        onPointerDown={(e) => {
          clickDownPos.current = { x: e.clientX, y: e.clientY };
          onPointerDown(e);
        }}
        onClick={(e) => {
          const dx = e.clientX - clickDownPos.current.x;
          const dy = e.clientY - clickDownPos.current.y;
          if (Math.sqrt(dx * dx + dy * dy) >= UI.clickThreshold) return;

          editItem(item.id, { selected: !item.selected });
          updateSelectedItems();
          // updateSelectedItems();
          // if (modifier === "shift") {
          //   updateSelectedItems();
          // } else {
          //   updateSelectedItems(item.id);
          // }
        }}

      >
        <group>
          <StillItem
            ref={refPrimitive}
            item={item}
            color={color}
          />
        </group>
      </mesh>

      {(item.showQuotes || item.selected) && (
        <Suspense fallback={null}>
          <DimensionsHelper
            items={[]}
            targetRef={refPrimitive}
            color="blue"
            gap={0}
          />
        </Suspense>
      )}

      {item.variants?.length && !item.variantLocked && (
        <Billboard
          position={[
            centerOfBBox ? centerOfBBox[0] : item.position[0],
            centerOfBBox ? centerOfBBox[1] : item.position[1],
            centerOfBBox ? centerOfBBox[2] * 2 + UI.controlsZOffset : item.position[2] + UI.controlsZOffset,
          ]}



        >
          <group>
            <mesh position={[0, 0, 0]} renderOrder={999}

            >
              <Html distanceFactor={2} transform renderOrder={999}
              >
                <div>


                  <div className="flex flex-row">



                    {/* Variant toggle button */}
                    {item.variants?.length && !item.variantLocked && (
                      <div
                        onPointerEnter={() => {
                          setItemState("changing")
                        }}
                        onPointerLeave={() => {
                          setItemState("default")
                        }}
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
                          }
                        }}
                        style={{ borderRadius: "999px", padding: 4 }}
                        className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white opacity-80 hover:opacity-100"
                      >
                        <div style={{ color: "black", fontSize: 12, fontWeight: "bold" }}>
                          <Lineicons icon={RefreshCircle1ClockwiseBulk} size={18} />
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              </Html>
            </mesh>
          </group>
        </Billboard>
      )}



      {showMenu && (
        <Billboard
          position={[
            item.position[0],
            item.position[1],
            item.position[2] + UI.controlsZOffset,
          ]}


        >
          <group>
            <mesh position={[-0.2, 0, 0]} renderOrder={999}

            >
              <Html distanceFactor={1} transform renderOrder={999}


              >
                <div>

                  <span className="bg-brand text-white p-2 rounded shadow">{item.name}</span>
                  <div className="flex flex-row gap-2 mt-2">
                    {/* Delete button */}
                    <div

                      onPointerEnter={() => {
                        setItemState("deleting")
                      }}
                      onPointerLeave={() => {
                        setItemState("default")
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeItem(item.id);
                      }}
                      style={{ borderRadius: "999px", padding: 4 }}
                      className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                    >
                      <div style={{ color: "black", fontSize: 12, fontWeight: "bold" }}>
                        <Lineicons icon={Trash3Outlined} size={18} />
                      </div>
                    </div>

                    {/* Transform toggle button */}
                    {item.transforms?.length && (
                      <div


                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.transformIndex != undefined) {
                            const nextIndex =
                              item.transformIndex + 1 < item.transforms!.length
                                ? item.transformIndex + 1
                                : 0;
                            const nextTransform = item.transforms![nextIndex];
                            editItem(item.id, {
                              transformIndex: nextIndex,
                              rotation: nextTransform.rotation,
                              scale: nextTransform.scale,
                              maxX: nextTransform.maxX,
                              maxY: nextTransform.maxY,
                              maxZ: nextTransform.maxZ,
                              minX: nextTransform.minX,
                              minY: nextTransform.minY,
                              minZ: nextTransform.minZ,
                              snaps: nextTransform.snaps,
                            });
                          }
                        }}
                        style={{ borderRadius: "999px", padding: 4 }}
                        className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                      >
                        <div style={{ color: "black", fontSize: 12, fontWeight: "bold" }}>
                          <Lineicons icon={RefreshCircle1ClockwiseBulk} size={18} />
                        </div>
                      </div>
                    )}

                    {/* Variant toggle button */}
                    {item.variants?.length && !item.variantLocked && (
                      <div
                        onPointerEnter={() => {
                          setItemState("changing")
                        }}
                        onPointerLeave={() => {
                          setItemState("default")
                        }}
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
                          }
                        }}
                        style={{ borderRadius: "999px", padding: 4 }}
                        className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                      >
                        <div style={{ color: "black", fontSize: 12, fontWeight: "bold" }}>
                          <Lineicons icon={RefreshCircle1ClockwiseBulk} size={18} />
                        </div>
                      </div>
                    )}

                    {/* Quotes toggle button */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        editItem(item.id, { showQuotes: !item.showQuotes });
                      }}
                      style={{ borderRadius: "999px", padding: 4 }}
                      className="aspect-square w-8 items-center justify-center flex cursor-pointer hover:scale-110 bg-white/70 hover:bg-white"
                    >
                      <div style={{ color: "black", fontSize: 12, fontWeight: "bold" }}>
                        <Lineicons icon={SlidersHorizontalSquare2Outlined} size={18} />
                      </div>
                    </div>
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

export default memo(MovingItem);
