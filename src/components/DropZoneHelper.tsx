import * as THREE from "three";

import React, { useEffect, useRef } from "react";
import {
  colliderBoxes,
  dropZoneBoxes,
  zoneOccupants,
  useItems,
} from "../context/ItemsContext";

import { DropZone } from "../types/Item";
import { Edges } from "@react-three/drei";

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
  const { movingItemId, items, hoveredDropZoneKey, lastEdit } = useItems();
  const ref = useRef<THREE.Mesh>(null!);

  const hasSize = parentBBoxSize[0] > 0 && parentBBoxSize[1] > 0 && parentBBoxSize[2] > 0;

  // ALWAYS register/unregister bounding box in the global map,
  // regardless of visibility — needed for auto-placement on click
  useEffect(() => {
    if (!hasSize) return;

    const worldPos = new THREE.Vector3(
      parentPosition[0] + zone.offset[0],
      parentPosition[1] + zone.offset[1],
      parentPosition[2] + zone.offset[2]
    );
    const size = new THREE.Vector3(
      parentBBoxSize[0],
      parentBBoxSize[1],
      parentBBoxSize[2]
    );

    const scale = zone.scale ? new THREE.Vector3(...zone.scale) : new THREE.Vector3(parentBBoxSize[0], parentBBoxSize[1], parentBBoxSize[2]);

    const scaledSize = scale ? new THREE.Vector3(
      scale.x != 0 ? scale.x : parentBBoxSize[0],
      scale.y != 0 ? scale.y : parentBBoxSize[1],
      scale.z != 0 ? scale.z : parentBBoxSize[2]
    ) : size;
    const box = new THREE.Box3(
      worldPos.clone(),
      worldPos
        .clone()
        .add(scaledSize)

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
  }, [parentPosition[0], parentPosition[1], parentPosition[2], parentBBoxSize[0], parentBBoxSize[1], parentBBoxSize[2], zoneKey, hasSize]);

  // Determine visibility for visual rendering
  const movingItem = movingItemId
    ? items.find((i) => i.id === movingItemId)
    : null;
  const isCompatible =
    movingItem?.zoneType &&
    zone.acceptTypes.includes(movingItem.zoneType);

  // Check if zone is occupied
  const isOccupied = React.useMemo(() => {
    if (!hasSize) return false;
    const entry = dropZoneBoxes.get(zoneKey);
    if (!entry) return false;

    // Expand zone box slightly to handle thin zones (e.g. z-scale 0.001)
    const expandedBox = entry.box.clone().expandByScalar(0.02);

    for (const [colliderId, colliderBox] of colliderBoxes) {
      if (colliderId === parentId) continue;
      if (colliderId === movingItemId) continue;
      if (colliderBox.intersectsBox(expandedBox)) {
        // Only count as occupied if the intersecting item has a zoneType
        // matching this zone's acceptTypes (e.g. a mensola doesn't occupy an "expansion" zone)
        const occupyingItem = items.find(i => i.id === colliderId);
        if (occupyingItem?.zoneType && zone.acceptTypes.includes(occupyingItem.zoneType)) {
          return true;
        }
      }
    }
    // Also check via zoneOccupants: use occupant's collider box against expanded zone
    for (const [, occupantId] of zoneOccupants) {
      if (occupantId === movingItemId) continue;
      if (occupantId === parentId) continue;
      const occupantBox = colliderBoxes.get(occupantId);
      if (!occupantBox) continue;
      if (occupantBox.intersectsBox(expandedBox)) {
        const occupyingItem = items.find(i => i.id === occupantId);
        if (occupyingItem?.zoneType && zone.acceptTypes.includes(occupyingItem.zoneType)) {
          return true;
        }
      }
    }
    return false;
  }, [zoneKey, parentId, movingItemId, lastEdit, hasSize]);

  const isHovered = hoveredDropZoneKey === zoneKey;
  const showVisual = !!isCompatible && !isOccupied && hasSize;

  if (!showVisual) return null;



  const dropZoneBoxesEntry = dropZoneBoxes.get(zoneKey);
  if (!dropZoneBoxesEntry) return null;

  const size = dropZoneBoxesEntry.box.getSize(new THREE.Vector3());
  const center = dropZoneBoxesEntry.box.getCenter(new THREE.Vector3());

  return (
    <group>
      <mesh
        ref={ref}
        position={[center.x - parentPosition[0], center.y - parentPosition[1], center.z - parentPosition[2]]}
        raycast={() => null}
        visible={movingItemId !== parentId}
      >
        <boxGeometry args={size.toArray() as [number, number, number]} />
        <meshBasicMaterial
          color={isHovered ? "#00ff00" : "#00aaff"}
          opacity={isHovered ? 0.35 : 0.15}
          transparent
          depthWrite={false}
        />
        <Edges
          color={isHovered ? "#00ff00" : "#0088ff"}
          linewidth={isHovered ? 2 : 1}
          threshold={10}
        />
      </mesh>
    </group>
  );
};

DropZoneHelper.displayName = "DropZoneHelper";

export default DropZoneHelper;
