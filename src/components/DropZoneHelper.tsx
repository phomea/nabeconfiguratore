import * as THREE from "three";

import React, { useLayoutEffect, useRef } from "react";
import {
  dropZoneBoxes,
  isDropZoneYCompatibleWithItem,
  isZoneOccupied,
  useItems,
} from "../context/ItemsContext";

import { COLORS } from "../config/config";
import { DropZone } from "../types/Item";
import { Edges } from "@react-three/drei";
import {
  isTouchPointerEvent,
  shouldHandleSingleTouchPointer,
  startSingleTouchHold,
} from "../utils/touchInteraction";

type DropZoneHelperProps = {
  zone: DropZone;
  parentId: string;
  parentPosition: [number, number, number];
  parentBBoxSize: [number, number, number];
  zoneKey: string;
};

const DropZoneHelper: React.FC<DropZoneHelperProps> = ({
  zone,
  parentId,
  parentPosition,
  parentBBoxSize,
  zoneKey,
}) => {
  const {
    movingItemId,
    items,
    selectedItems,
    hoveredDropZoneKey,
    setHoveredDropZoneKey,
    snapItemToZone,
    objectEditModeParentId,
    lastEdit,
  } = useItems();
  const pointerDownWasTouch = useRef(false);
  const pointerDownCanInteract = useRef(true);
  const touchHoldCancel = useRef<(() => void) | null>(null);

  const hasSize = parentBBoxSize[0] > 0 && parentBBoxSize[1] > 0 && parentBBoxSize[2] > 0;

  // Register/unregister bounding box in the global map (needed for auto-placement on click)
  // lastEdit is included so that if dropZoneBoxes is cleared (e.g. by safety migration),
  // every DropZoneHelper re-registers on the next state change instead of staying deleted.
  useLayoutEffect(() => {
    if (!hasSize) return;
    if (objectEditModeParentId && objectEditModeParentId !== parentId) return;

    const worldPos = new THREE.Vector3(
      parentPosition[0] + zone.offset[0],
      parentPosition[1] + zone.offset[1],
      parentPosition[2] + zone.offset[2]
    );

    const scaledSize = new THREE.Vector3(
      zone.scale?.[0] || parentBBoxSize[0],
      zone.scale?.[1] || parentBBoxSize[1],
      zone.scale?.[2] || parentBBoxSize[2]
    );

    const box = new THREE.Box3(
      worldPos.clone(),
      worldPos.clone().add(scaledSize)
    );

    dropZoneBoxes.set(zoneKey, {
      box,
      zone,
      parentId,
      parentPosition,
    });

    return () => {
      dropZoneBoxes.delete(zoneKey);
    };
  }, [parentPosition[0], parentPosition[1], parentPosition[2], parentBBoxSize[0], parentBBoxSize[1], parentBBoxSize[2], zoneKey, hasSize, lastEdit, objectEditModeParentId]);

  // Determine visibility
  const movingItem = movingItemId
    ? items.find((i) => i.id === movingItemId)
    : null;
  const selectedMovableItems = !movingItemId
    ? items.filter((i) => selectedItems.includes(i.id) && !!i.zoneType)
    : [];
  const selectedItem = selectedMovableItems.length === 1 ? selectedMovableItems[0] : null;
  const activeItem = movingItem ?? selectedItem;
  const activeItemId = activeItem?.id ?? null;
  const isCompatible =
    activeItem?.zoneType &&
    zone.acceptTypes.includes(activeItem.zoneType);

  // Check if zone is occupied (shared logic via isZoneOccupied)
  const isOccupied = React.useMemo(() => {
    if (!hasSize) return false;
    const entry = dropZoneBoxes.get(zoneKey);
    if (!entry) return false;

    // Keep helper visibility aligned with drag selection logic.
    const excludeIds = activeItemId ? [activeItemId] : [];
    return isZoneOccupied(entry, excludeIds, items, zoneKey, activeItem?.zoneType);
  }, [zoneKey, activeItemId, activeItem?.zoneType, movingItemId, lastEdit, hasSize, items]);

  const isPlacementCompatible = React.useMemo(() => {
    if (!hasSize || !activeItem) return true;
    const entry = dropZoneBoxes.get(zoneKey);
    if (!entry) return false;
    return isDropZoneYCompatibleWithItem(entry, activeItem);
  }, [zoneKey, activeItem, lastEdit, hasSize]);


  const isHovered = hoveredDropZoneKey === zoneKey;
  const showVisual = !!activeItem && !!isCompatible && isPlacementCompatible && !isOccupied && hasSize;


  if (!showVisual) return null;

  const entry = dropZoneBoxes.get(zoneKey);
  if (!entry) return null;

  const size = entry.box.getSize(new THREE.Vector3())
  //.add(new THREE.Vector3(-0.1, -0.1, -0.01)); // Add small padding to prevent z-fighting
  const center = entry.box.getCenter(new THREE.Vector3());

  return (
    <group>
      <mesh

        position={[center.x - parentPosition[0], center.y - parentPosition[1], center.z - parentPosition[2]]}
        visible={activeItemId !== parentId}
        onPointerDown={(e) => {
          touchHoldCancel.current?.();
          touchHoldCancel.current = null;
          const wasTouch = isTouchPointerEvent(e);
          const canInteract = shouldHandleSingleTouchPointer(e);
          pointerDownWasTouch.current = wasTouch;
          pointerDownCanInteract.current = !wasTouch || canInteract;
          if (wasTouch) {
            if (!canInteract) return;
            touchHoldCancel.current = startSingleTouchHold(e, () => {
              touchHoldCancel.current = null;
              if (!activeItemId) return;
              if (movingItemId) return;
              snapItemToZone(activeItemId, zoneKey);
            });
            return;
          }
          // Prevent parent mesh drag/selection handlers from swallowing dropzone clicks.
          e.stopPropagation();
        }}
        onPointerUp={(e) => {
          touchHoldCancel.current?.();
          touchHoldCancel.current = null;
          if (pointerDownWasTouch.current && !pointerDownCanInteract.current) return;
          if (pointerDownWasTouch.current) return;
          e.stopPropagation();
        }}
        onPointerEnter={(e) => {
          e.stopPropagation();
          setHoveredDropZoneKey?.(zoneKey);
        }}
        onPointerLeave={(e) => {
          e.stopPropagation();
          if (hoveredDropZoneKey === zoneKey) {
            setHoveredDropZoneKey?.(null);
          }
        }}
        onClick={(e) => {
          touchHoldCancel.current?.();
          touchHoldCancel.current = null;
          if (pointerDownWasTouch.current && !pointerDownCanInteract.current) return;
          if (pointerDownWasTouch.current) return;
          e.stopPropagation();
          if (!activeItemId) return;
          if (movingItemId) return;
          snapItemToZone(activeItemId, zoneKey);
        }}
      >
        <boxGeometry args={size.toArray() as [number, number, number]} />
        <meshBasicMaterial
          color={isHovered ? COLORS.dropZone.hovered : COLORS.dropZone.available}
          opacity={isHovered ? COLORS.dropZoneOpacity.hovered : COLORS.dropZoneOpacity.available}
          transparent
          depthWrite={false}

        />
        <Edges
          color={isHovered ? COLORS.dropZone.hoveredEdge : COLORS.dropZone.availableEdge}
          linewidth={isHovered ? 2 : 1}
          threshold={10}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

DropZoneHelper.displayName = "DropZoneHelper";

export default DropZoneHelper;
