import * as THREE from "three";

import { Billboard, Edges, Html } from "@react-three/drei";
import { COLORS, UI } from "../config/config";
import { Pencil1Outlined, RefreshCircle1ClockwiseBulk, SlidersHorizontalSquare2Outlined, Trash3Outlined } from "@lineiconshq/free-icons";
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ThreeElements, useLoader } from "@react-three/fiber";
import { colliderBoxes, dropZoneBoxes, isDropZoneYCompatibleWithItem, isZoneOccupied, zoneOccupants, useItems } from "../context/ItemsContext";

import { DimensionsHelper } from "./DimensionHelper";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { Item } from "../types/Item";
import Lineicons from "@lineiconshq/react-lineicons";
import { MODEL_BASE_PATH } from "../config/assets";
import StillItem from "./StillItem";
import { memo } from "react";
import { useCameraContext } from "../context/CameraContext";
import { useCustomDraggable } from "../hooks/useCustomDraggable";
import {
  isTouchInteractionSuppressed,
  isTouchPointerEvent,
  shouldHandleSingleTouchPointer,
  startSingleTouchHold,
} from "../utils/touchInteraction";

type MovingItemProps = ThreeElements['mesh'] & {
  item: Item;
};


type ItemStates = "default" | "hover" | "selected" | "error" | "changing" | "deleting";

const FLOATING_ICON_BUTTON_SIZE = 88;
const FLOATING_ICON_SIZE = 48;

const floatingIconButtonStyle: React.CSSProperties = {
  width: FLOATING_ICON_BUTTON_SIZE,
  height: FLOATING_ICON_BUTTON_SIZE,
  borderRadius: "999px",
  padding: 16,
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  touchAction: "manipulation",
  WebkitTapHighlightColor: "transparent",
};

const floatingIconGlyphStyle: React.CSSProperties = {
  color: "black",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  lineHeight: 0,
};

const MovingItem = ({ item }: MovingItemProps) => {
  const { model, position = [0, 0, 0] } = item;
  // const gltf = useLoader(GLTFLoader, `${MODEL_BASE_PATH}/${model}.glb`);
  const [hover, setHover] = React.useState(false);

  const embed = window.$_GET['embed'] === 'true'
  const [itemState, setItemState] = React.useState<ItemStates>("default");
  const { isCameraOrbiting } = useCameraContext();

  const ref = useRef<THREE.Mesh>(null!);

  const refPrimitive = useRef<THREE.Mesh>(null!);
  const {
    updateSelectedItems,
    selectOnlyItem,
    selectedItems,
    removeItem,
    editItem,
    items,
    movingItemId,
    lastEdit,
    getObjectEditLockParentId,
    getCascadeDescendantIds,
    enterObjectEditMode,
    isObjectEditModeActive,
    isItemEditable,
    objectEditModeParentId,
    snapItemToZone,
    hoveredDropZoneKey,
  } = useItems();

  const { onPointerDown } = useCustomDraggable({
    movingObject: ref,
    object: ref,
    boundingBoxObject: refPrimitive,
    item,
  });

  const clickDownPos = useRef({ x: 0, y: 0 });
  const pointerDownWasTouch = useRef(false);
  const pointerDownCanInteract = useRef(true);
  const touchHoldCancel = useRef<(() => void) | null>(null);
  const lockingParentId = useMemo(
    () => getObjectEditLockParentId(item.id ?? null),
    [getObjectEditLockParentId, item.id, lastEdit, movingItemId, isObjectEditModeActive]
  );
  const isDirectEditLocked = !isItemEditable(item.id ?? null);
  const isObjectEditRoot = !!item.id && item.type === "object" && !!item.objectEditMode?.enabled;
  const canShowObjectEditHelper = useMemo(() => {
    if (isObjectEditModeActive) return false;
    if (!isObjectEditRoot) return false;
    return true;
  }, [isObjectEditModeActive, isObjectEditRoot]);
  const interactionProxy = useMemo(() => {
    if (!isObjectEditRoot || isObjectEditModeActive || !item.id) return null;
    const scopedIds = [item.id, ...getCascadeDescendantIds(item.id)];
    // if (scopedIds.length <= 1) return null;

    const union = new THREE.Box3();
    let hasBox = false;
    scopedIds.forEach((scopedId) => {
      const box = colliderBoxes.get(scopedId);
      if (!box) return;
      if (!hasBox) {
        union.copy(box);
        hasBox = true;
        return;
      }
      union.union(box);
    });
    if (!hasBox) return null;

    union.expandByScalar(0.01);
    const center = union.getCenter(new THREE.Vector3());
    const size = union.getSize(new THREE.Vector3());

    return {
      position: [center.x, center.y, center.z] as [number, number, number],
      size: [Math.max(size.x, 0.01), Math.max(size.y, 0.01), Math.max(size.z, 0.01)] as [number, number, number],
    };
  }, [isObjectEditRoot, isObjectEditModeActive, item.id, getCascadeDescendantIds, lastEdit]);
  const objectEditScopeIds = useMemo(() => {
    if (!isObjectEditModeActive || !objectEditModeParentId) return null;
    const scopeIds = new Set<string>([objectEditModeParentId]);
    getCascadeDescendantIds(objectEditModeParentId).forEach((id) => scopeIds.add(id));
    return scopeIds;
  }, [isObjectEditModeActive, objectEditModeParentId, getCascadeDescendantIds, lastEdit]);
  const isOutOfObjectEditScope = useMemo(() => {
    if (!isObjectEditModeActive || !objectEditScopeIds || !item.id) return false;
    return !objectEditScopeIds.has(item.id);
  }, [isObjectEditModeActive, objectEditScopeIds, item.id]);
  const movingScopeIds = useMemo(() => {
    if (!movingItemId) return null;
    const scopeIds = new Set<string>([movingItemId]);
    getCascadeDescendantIds(movingItemId).forEach((id) => scopeIds.add(id));
    return scopeIds;
  }, [movingItemId, getCascadeDescendantIds, lastEdit]);
  const isOutOfMovingScope = useMemo(() => {
    if (!movingItemId || !movingScopeIds || !item.id) return false;
    return !movingScopeIds.has(item.id);
  }, [movingItemId, movingScopeIds, item.id]);
  const objectEditOpacity = isOutOfObjectEditScope ? 0.25 : 1;
  const movingOpacity = isOutOfMovingScope ? 0.55 : 1;
  const sceneDisplayOpacity = Math.min(objectEditOpacity, movingOpacity);

  const startItemPointerInteraction = (pointerEvent) => {
    if (isDirectEditLocked) {
      pointerEvent.stopPropagation();
      if (lockingParentId) {
        selectOnlyItem(lockingParentId);
      }
      return;
    }

    selectOnlyItem(item.id);
    onPointerDown(pointerEvent);
  };

  const handlePointerDown = (e) => {
    touchHoldCancel.current?.();
    touchHoldCancel.current = null;

    const wasTouch = isTouchPointerEvent(e);
    const canInteract = shouldHandleSingleTouchPointer(e);

    pointerDownWasTouch.current = wasTouch;
    pointerDownCanInteract.current = !wasTouch || canInteract;
    clickDownPos.current = { x: e.clientX, y: e.clientY };

    if (wasTouch) {
      if (!canInteract) return;

      if (isObjectEditModeActive && !isOutOfObjectEditScope) {
        startItemPointerInteraction(e);
        return;
      }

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
        startItemPointerInteraction(holdEvent);
      });
      return;
    }
    startItemPointerInteraction(e);
  };

  const handleDoubleClick = (e) => {
    if (pointerDownWasTouch.current || isTouchInteractionSuppressed()) return;
    if (!item.id) return;
    enterObjectEditMode(item.id);
  }

  const handleClick = (e) => {
    const wasTouch = pointerDownWasTouch.current || isTouchPointerEvent(e);
    touchHoldCancel.current?.();
    touchHoldCancel.current = null;
    if (wasTouch && !pointerDownCanInteract.current) return;
    if (wasTouch) return;

    const dx = e.clientX - clickDownPos.current.x;
    const dy = e.clientY - clickDownPos.current.y;
    if (Math.sqrt(dx * dx + dy * dy) >= UI.clickThreshold) return;

    if (selectedItems.length === 1) {
      const selectedItem = items.find((sceneItem) => sceneItem.id === selectedItems[0]);
      if (selectedItem?.id && selectedItem.zoneType && e.ray) {
        let targetZoneKey: string | null = null;
        let targetZoneDistance = Number.POSITIVE_INFINITY;

        for (const [zoneKey, entry] of dropZoneBoxes) {
          if (entry.parentId === selectedItem.id) continue;
          if (!entry.zone.acceptTypes.includes(selectedItem.zoneType)) continue;
          if (!isDropZoneYCompatibleWithItem(entry, selectedItem)) continue;
          if (isZoneOccupied(entry, [selectedItem.id], items, zoneKey, selectedItem.zoneType)) continue;
          // Skip the zone the item already occupies (avoid deselecting on click)
          if (zoneOccupants.get(zoneKey) === selectedItem.id) continue;

          const hit = e.ray.intersectBox(entry.box.clone().expandByScalar(0.005), new THREE.Vector3());
          if (!hit) continue;
          const distance = hit.distanceTo(e.ray.origin);
          if (distance < targetZoneDistance) {
            targetZoneDistance = distance;
            targetZoneKey = zoneKey;
          }
        }

        if (targetZoneKey) {
          e.stopPropagation();
          snapItemToZone(selectedItem.id, targetZoneKey);
          return;
        }
      }
    }

    if (isDirectEditLocked) {
      e.stopPropagation();
      if (lockingParentId) {
        selectOnlyItem(lockingParentId);
      }
      return;
    }

    // editItem(item.id, { selected: !item.selected });
    // updateSelectedItems();
  };

  const handleObjectActionClick = (e, action: () => void) => {
    e.stopPropagation();
    action();
  };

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
    if (isCameraOrbiting) return false;
    if (embed) return false;
    if (isDirectEditLocked) return false;
    if (item.menuVisibility === "always") return !movingItemId && (selectedItems.length == 0 || selectedItems.includes(item.id));
    if (item.menuVisibility === "never") return false;
    if (movingItemId) return false;
    if (item.menuVisibility === "hovered") return item.selected || itemState === "hover";
    // Default to "selected"
    return item.selected;

  }, [embed, isCameraOrbiting, isDirectEditLocked, item.selected, item.id, item.menuVisibility, selectedItems, movingItemId, itemState]);

  const box = colliderBoxes.get(item.id);
  const hasBBoxCenter = !!box;
  const isMovingThisItem = movingItemId === item.id;
  const isOverValidDropZone = isMovingThisItem && !!hoveredDropZoneKey;
  const isZoneLockedWithoutValidDropZone =
    isMovingThisItem && item.movementMode === "zone-locked" && !hoveredDropZoneKey;
  const selectionBoxColor = isOverValidDropZone
    ? COLORS.dropZone.hovered
    : isZoneLockedWithoutValidDropZone
      ? COLORS.itemState.error
      : COLORS.itemState.changing;
  const showSelectionBox = !isCameraOrbiting && (item.selected || isMovingThisItem);
  const selectedBBox = useMemo(() => {
    if (!box) return null;

    const expanded = box.clone().expandByScalar(0.002);
    const center = expanded.getCenter(new THREE.Vector3());
    const size = expanded.getSize(new THREE.Vector3());

    return {
      position: [center.x, center.y, center.z] as [number, number, number],
      size: [
        Math.max(size.x, 0.001),
        Math.max(size.y, 0.001),
        Math.max(size.z, 0.001),
      ] as [number, number, number],
    };
  }, [box, item.position[0], item.position[1], item.position[2], lastEdit]);
  const centerOfBBox = useMemo(() => {
    if (box) {
      const center = new THREE.Vector3();
      box.getCenter(center);
      return [center.x, center.y, center.z];
    }
    return [0, 0, 0];

  }, [box, item.position[0], item.position[1], item.position[2], lastEdit]);
  const objectEditHelperPosition = useMemo(() => {
    if (hasBBoxCenter) {
      return [
        centerOfBBox[0],
        centerOfBBox[1],
        centerOfBBox[2] * 2 + UI.controlsZOffset + 0.02,
      ] as [number, number, number];
    }

    return [
      position[0] + 0.4,
      position[1] + 0.2,
      position[2] + UI.controlsZOffset + 0.02,
    ] as [number, number, number];
  }, [centerOfBBox, hasBBoxCenter, position[0], position[1], position[2]]);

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
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}

      >
        <group>
          <StillItem
            ref={refPrimitive}
            item={item}
            color={color}
            displayOpacity={sceneDisplayOpacity}
          />
        </group>
      </mesh>

      {interactionProxy && (
        <mesh
          position={interactionProxy.position}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
          onPointerEnter={() => {
            setItemState("hover");
            document.body.style.cursor = "cell";
          }}
          onPointerLeave={() => {
            setItemState("default");
            document.body.style.cursor = "default";
          }}
        >
          <boxGeometry args={interactionProxy.size} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />

        </mesh>
      )}

      {showSelectionBox && selectedBBox && (
        <mesh
          position={selectedBBox.position}
          raycast={() => null}
          userData={{ excludeFromBounds: true }}
          renderOrder={200}
        >
          <boxGeometry args={selectedBBox.size} />
          <meshBasicMaterial
            color={selectionBoxColor}
            transparent
            opacity={0.15 * sceneDisplayOpacity}
            depthWrite={false}
          />
          <Edges
            color={selectionBoxColor}
            threshold={10}
            linewidth={1.5}
            renderOrder={201}
          />
        </mesh>
      )}

      {!isCameraOrbiting && (item.showQuotes || item.selected) && (
        <Suspense fallback={null}>
          <DimensionsHelper
            items={[]}
            targetRef={refPrimitive}
            color="blue"
            gap={0}
          />
        </Suspense>
      )}

      {!isCameraOrbiting && item.variants?.length && !item.variantLocked && hasBBoxCenter && !isDirectEditLocked && (
        <Billboard
          position={[
            centerOfBBox[0],
            centerOfBBox[1],
            centerOfBBox[2] * 2 + UI.controlsZOffset,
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
                        onClick={(e) => handleObjectActionClick(e, () => {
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
                        })}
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

      {!isCameraOrbiting && canShowObjectEditHelper && (
        <Billboard
          position={objectEditHelperPosition}
        >
          <group>
            <mesh position={[0, 0, 0]} renderOrder={999}>
              <Html center distanceFactor={1.5} renderOrder={999} style={{ pointerEvents: "auto" }}>
                <div
                  onPointerEnter={() => setItemState("changing")}
                  onPointerLeave={() => setItemState("default")}
                  onClick={(e) => handleObjectActionClick(e, () => {
                    if (!item.id) return;
                    enterObjectEditMode(item.id);
                  })}
                  style={floatingIconButtonStyle}
                  className="cursor-pointer bg-white/70 hover:bg-white opacity-80 hover:opacity-100"
                >
                  <div style={floatingIconGlyphStyle}>
                    <Lineicons icon={Pencil1Outlined} size={FLOATING_ICON_SIZE} />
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
                      onClick={(e) => handleObjectActionClick(e, () => {
                        removeItem(item.id);
                      })}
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


                        onClick={(e) => handleObjectActionClick(e, () => {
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
                        })}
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
                        onClick={(e) => handleObjectActionClick(e, () => {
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
                        })}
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
                      onClick={(e) => handleObjectActionClick(e, () => {
                        editItem(item.id, { showQuotes: !item.showQuotes });
                      })}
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
