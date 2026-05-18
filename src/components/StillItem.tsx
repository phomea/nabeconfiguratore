// StillItem.tsx

import * as THREE from "three";

import { Billboard, Line, Text, useTexture } from "@react-three/drei";
import { COLLISION, COLORS, MATERIALS, UI } from "../config/config";
import { Item, ItemMeta, ItemMetaValue } from "../types/Item";
import { MODEL_BASE_PATH, WOOD_TEXTURES } from "../config/assets";
import React, { useEffect, useRef } from "react";
import { ThreeElements, useFrame, useLoader, useThree } from "@react-three/fiber";
import { colliderBoxes, computeBoundingBox, hasOverlapWithOthers, helpersBoxes, useItems } from "../context/ItemsContext";

import { DimensionLine } from "./DimensionLine";
import DropZoneHelper from "./DropZoneHelper";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import HelperItem from "./HelperItem";
import InfoOverlay from "./InfoOverlay";
import { expandShelfModelTargets } from "../utils/shelfModels";
import { isViewOnly } from "../config/lighting";
import { memo } from "react";
import { useCustomization } from "../context/CustomizationContext";

const WOOD_BOX_UV_METERS_PER_TILE = .5;
const WOOD_BOX_UV_SCALE = 1 / WOOD_BOX_UV_METERS_PER_TILE;

type AxisIndex = 0 | 1 | 2;

const AXES: AxisIndex[] = [0, 1, 2];

const getAxisValue = (vector: THREE.Vector3, axis: AxisIndex) => vector.getComponent(axis);

const chooseUvAxes = (normal: THREE.Vector3, meshSize: THREE.Vector3): [AxisIndex, AxisIndex] => {
  const absNormal = AXES.map((axis) => Math.abs(getAxisValue(normal, axis)));
  const normalAxis = absNormal[0] >= absNormal[1] && absNormal[0] >= absNormal[2]
    ? 0
    : absNormal[1] >= absNormal[2]
      ? 1
      : 2;
  const planeAxes = AXES.filter((axis) => axis !== normalAxis);
  const [firstAxis, secondAxis] = planeAxes as [AxisIndex, AxisIndex];

  return getAxisValue(meshSize, firstAxis) >= getAxisValue(meshSize, secondAxis)
    ? [firstAxis, secondAxis]
    : [secondAxis, firstAxis];
};

// The GLBs carry internal mesh transforms, so UVs must be projected in model space
// after those transforms are applied instead of from raw exported vertex positions.
const ensureBoxUv = (mesh: THREE.Mesh, rootUvOrigin: THREE.Vector3) => {
  const geometry = mesh.geometry;
  if (geometry.userData.viewerBoxUv || !geometry.attributes.position) {
    return geometry;
  }

  const boxGeometry = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const position = boxGeometry.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(position.count * 2);
  const uv2 = new Float32Array(position.count * 2);
  const meshMatrix = mesh.matrixWorld.clone();

  boxGeometry.computeBoundingBox();
  const localBox = boxGeometry.boundingBox;
  const transformedBox = localBox
    ? localBox.clone().applyMatrix4(meshMatrix)
    : new THREE.Box3().setFromBufferAttribute(position).applyMatrix4(meshMatrix);
  const meshSize = transformedBox.getSize(new THREE.Vector3());

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();

  const writeUv = (index: number, point: THREE.Vector3, uAxis: AxisIndex, vAxis: AxisIndex) => {
    const u = (getAxisValue(point, uAxis) - getAxisValue(rootUvOrigin, uAxis)) * WOOD_BOX_UV_SCALE;
    const v = (getAxisValue(point, vAxis) - getAxisValue(rootUvOrigin, vAxis)) * WOOD_BOX_UV_SCALE;

    uv[index * 2] = u;
    uv[index * 2 + 1] = v;
    uv2[index * 2] = u;
    uv2[index * 2 + 1] = v;
  };

  for (let index = 0; index < position.count; index += 3) {
    a.fromBufferAttribute(position, index).applyMatrix4(meshMatrix);
    b.fromBufferAttribute(position, index + 1).applyMatrix4(meshMatrix);
    c.fromBufferAttribute(position, index + 2).applyMatrix4(meshMatrix);
    normal.copy(ab.subVectors(b, a)).cross(ac.subVectors(c, a)).normalize();

    const [uAxis, vAxis] = chooseUvAxes(normal, meshSize);

    writeUv(index, a, uAxis, vAxis);
    writeUv(index + 1, b, uAxis, vAxis);
    writeUv(index + 2, c, uAxis, vAxis);
  }

  boxGeometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  boxGeometry.setAttribute("uv2", new THREE.BufferAttribute(uv2, 2));
  boxGeometry.userData.viewerBoxUv = true;

  return boxGeometry;
};

// Utility: recursive item search by ID (traverses helpers)
const findItemById = (id: string, list: Item[]): Item | undefined => {
  for (const it of list) {
    if (it.id === id) return it;
    if (it.items) {
      const found = findItemById(id, it.items as Item[]);
      if (found) return found;
    }
    if (it.helpers) {
      const found = findItemById(id, it.helpers as Item[]);
      if (found) return found;
    }
  }
  return undefined;
};

type StillItemProps = ThreeElements['mesh'] & {
  item: Item;
  origin?: [number, number, number];
  color?: string;
  emissiveColor?: string;
  emissiveIntensity?: number;
  createColliderBox?: boolean;
  displayOpacity?: number;
};

const StillItem = React.forwardRef<THREE.Mesh, StillItemProps>(({ createColliderBox = true, item, origin = [0, 0, 0], color: colorProp = "#ffffff", emissiveColor = "#000000", emissiveIntensity = 0, displayOpacity = 1, ...meshProps }, forwardedRef) => {
  const { model, position = [0, 0, 0], rotation = [0, 0, 0] } = item;


  const { lastEdit, items, movingItemId, editItem } = useItems();


  const isOverlapping = useRef<string | null>(null);



  const [errors, setErrors] = React.useState<any[]>([]);
  const [parentBBoxSize, setParentBBoxSize] = React.useState<[number, number, number]>([0, 0, 0]);
  const clampedOpacity = Math.max(0, Math.min(1, displayOpacity));

  const isHelper = item.model === "mount-point";

  useEffect(() => {
    if (!ref.current) return;
    const box = computeBoundingBox(ref.current, 0, 0, 0);
    if (isHelper) {
      helpersBoxes.set(item.id, box);
    } else {
      if (createColliderBox) {
        colliderBoxes.set(item.id, computeBoundingBox(ref.current));
      }

      // Compute bounding box size for drop zones
      if (item.dropZones?.length) {
        const size = new THREE.Vector3();
        box.getSize(size);
        setParentBBoxSize([size.x, size.y, size.z]);
      }
    }
  }, [lastEdit]);

  let color = colorProp;

  if (isOverlapping.current || errors.length > 0) {
    color = COLORS.error;
  }

  const isObject = item.type === "object";

  const modelUrl = model?.startsWith("http") ? model : `${MODEL_BASE_PATH}/${model}.glb`;

  const gltf = isHelper || isObject ? null : useLoader(GLTFLoader, modelUrl);
  const ref = useRef<THREE.Mesh>(null!);
  const refPrimitive = useRef<THREE.Mesh>(null!);

  const setMeshRef = React.useCallback((node: THREE.Mesh | null) => {
    if (node) {
      ref.current = node;
    }

    if (typeof forwardedRef === "function") {
      forwardedRef(node);
      return;
    }

    if (forwardedRef) {
      forwardedRef.current = node;
    }
  }, [forwardedRef]);

  const clonedScene = React.useMemo(() => gltf?.scene.clone(true), [gltf?.scene]);

  const { color: customizationColor, lightingPreset } = useCustomization();
  const invalidate = useThree((state) => state.invalidate);

  const woodTexture = useTexture(WOOD_TEXTURES);

  // Set texture wrapping once (not on every render)
  React.useEffect(() => {
    const textures = [woodTexture.map, woodTexture.normalMap, woodTexture.roughnessMap, woodTexture.aoMap];
    woodTexture.map.colorSpace = THREE.SRGBColorSpace;
    textures.forEach(tex => {
      tex.repeat.set(1, 3);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
    });
  }, [woodTexture]);

  // materiali (hover / selezione / collisione)
  // NOTE: removed `lastEdit` from deps — it was causing ALL items to recreate
  // materials on every pointer move during drag. `color` already changes when
  // errors state changes (which is driven by behavior processing on lastEdit).
  React.useEffect(() => {
    if (!clonedScene) return;

    clonedScene.updateWorldMatrix(true, true);
    const rootUvBox = new THREE.Box3().setFromObject(clonedScene);
    const rootUvOrigin = rootUvBox.min;

    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.geometry = ensureBoxUv(mesh, rootUvOrigin);
        const isWood = customizationColor === "wood";
        const liftWhiteFinish = !isWood && (color === COLORS.default || color === COLORS.hover);
        const mat = new THREE.MeshStandardMaterial({
          map: isWood ? woodTexture.map : undefined,
          normalMap: isWood ? woodTexture.normalMap : undefined,
          normalScale: new THREE.Vector2(MATERIALS.wood.normalScale, MATERIALS.wood.normalScale),
          aoMap: isWood ? woodTexture.aoMap : undefined,
          aoMapIntensity: isWood ? MATERIALS.wood.aoMapIntensity : MATERIALS.white.aoMapIntensity,
          roughness: isWood ? MATERIALS.wood.roughness : MATERIALS.white.roughness,
          metalness: isWood ? MATERIALS.wood.metalness : MATERIALS.white.metalness,
          envMapIntensity: isWood ? 1 : MATERIALS.white.envMapIntensity,
          color: color,
          emissive: liftWhiteFinish ? MATERIALS.white.emissive : emissiveColor,
          emissiveIntensity: liftWhiteFinish ? MATERIALS.white.emissiveIntensity : emissiveIntensity,
          transparent: clampedOpacity < 1,
          opacity: clampedOpacity,
          depthWrite: clampedOpacity >= 1,
        });

        mesh.material = mat;
      }
    });
    invalidate();
  }, [clonedScene, customizationColor, woodTexture, color, emissiveColor, emissiveIntensity, clampedOpacity, invalidate]);


  const processBehavior = (behavior: any, boxesToCollide, returnObject = false, scale: number[] = [0, 0, 0]) => {
    if (!ref?.current) return null;
    const behaviorTargets = expandShelfModelTargets(behavior.rules.targets);
    // if (behavior.type === "addItem") {
    // Usa la world position del mesh (= origine locale in world-space),
    // coerente con come il debug box è posizionato nel JSX.
    const worldPos = new THREE.Vector3();
    ref.current.getWorldPosition(worldPos);

    const offset = new THREE.Vector3(
      behavior.rules.offset?.[0] ?? 0,
      behavior.rules.offset?.[1] ?? 0,
      behavior.rules.offset?.[2] ?? 0
    );

    const halfSize = COLLISION.behaviorHalfSize;
    const start = new THREE.Vector3(worldPos.x + behavior.rules.position[0] - halfSize, worldPos.y + behavior.rules.position[1] - halfSize, worldPos.z + behavior.rules.position[2] - halfSize).add(offset);
    const end = new THREE.Vector3(worldPos.x + behavior.rules.position[0] + halfSize, worldPos.y + behavior.rules.position[1] + halfSize, worldPos.z + behavior.rules.position[2] + halfSize).add(offset);

    const testBox = new THREE.Box3(
      start,
      end
    );
    testBox.expandByVector(new THREE.Vector3(scale[0], scale[1], scale[2]));

    const overlaps = hasOverlapWithOthers(item.id, testBox, boxesToCollide, true) as string[] | null;
    if (!overlaps || overlaps.length === 0) {
      return null;
    }


    for (const overlapId of overlaps) {
      const objCollided = findItemById(overlapId, items);
      const collidedModel = objCollided?.model;
      if (objCollided && typeof collidedModel === "string" && behaviorTargets.includes(collidedModel)) {
        return returnObject ? objCollided : overlapId;
      }
    }

    return null;
  }

  useEffect(() => {
    return () => {
      if (!item.id) return;
      if (isHelper) {
        helpersBoxes.delete(item.id);
        return;
      }
      if (createColliderBox) {
        colliderBoxes.delete(item.id);
      }
    };
  }, [createColliderBox, isHelper, item.id]);

  const [processedBehaviors, setProcessedBehaviors] = React.useState<any[]>([]);
  const distanceLines = React.useMemo<Array<{
    start: [number, number, number];
    end: [number, number, number];
    offset: [number, number, number];
    label: string;
  }>>(() => {
    const showDistanceBehaviors = item.behaviors?.filter(b => b.type === "showDistances") ?? [];
    if ((movingItemId !== item.id && !item.selected) || showDistanceBehaviors.length === 0) {
      return [];
    }

    const newDistanceLines: Array<{
      start: [number, number, number];
      end: [number, number, number];
      offset: [number, number, number];
      label: string;
    }> = [];

    for (const behavior of showDistanceBehaviors) {
      const targetModels = expandShelfModelTargets(behavior.rules.targets);
      const axis = behavior.rules.axis ?? "y";
      const axisIndex = axis === "x" ? 0 : axis === "y" ? 1 : 2;
      const lineOffset = behavior.rules.offset ?? [0, 0, 0];

      type BoxEntry = { item: Item; box: THREE.Box3 };
      const allWithBoxes: BoxEntry[] = items
        .filter(i => targetModels.includes(i.model!))
        .map(i => ({ item: i, box: colliderBoxes.get(i.id!) }))
        .filter((entry): entry is BoxEntry => entry.box != null);

      const thisEntry = allWithBoxes.find(e => e.item.id === item.id);
      const others = allWithBoxes.filter(e => e.item.id !== item.id);

      const columns: BoxEntry[][] = [];
      for (const entry of others) {
        let added = false;
        for (const col of columns) {
          const rep = col[0];
          let overlaps = true;
          for (let a = 0; a < 3; a++) {
            if (a === axisIndex) continue;
            if (entry.box.min.getComponent(a) >= rep.box.max.getComponent(a) ||
              entry.box.max.getComponent(a) <= rep.box.min.getComponent(a)) {
              overlaps = false;
              break;
            }
          }
          if (overlaps) { col.push(entry); added = true; break; }
        }
        if (!added) columns.push([entry]);
      }

      if (thisEntry && columns.length > 0) {
        const thisCenter = thisEntry.box.getCenter(new THREE.Vector3());
        let bestCol = columns[0];
        let bestDist = Infinity;
        for (const col of columns) {
          const repCenter = col[0].box.getCenter(new THREE.Vector3());
          let dist = 0;
          for (let a = 0; a < 3; a++) {
            if (a === axisIndex) continue;
            dist += Math.abs(thisCenter.getComponent(a) - repCenter.getComponent(a));
          }
          if (dist < bestDist) { bestDist = dist; bestCol = col; }
        }
        bestCol.push(thisEntry);
      } else if (thisEntry) {
        columns.push([thisEntry]);
      }

      for (const col of columns) {
        if (col.length < 2) continue;

        col.sort((a, b) => {
          const cA = (a.box.min.getComponent(axisIndex) + a.box.max.getComponent(axisIndex)) * 0.5;
          const cB = (b.box.min.getComponent(axisIndex) + b.box.max.getComponent(axisIndex)) * 0.5;
          return cA - cB;
        });

        for (let idx = 0; idx < col.length - 1; idx++) {
          const curr = col[idx];
          const next = col[idx + 1];

          const gapStart = curr.box.max.getComponent(axisIndex);
          const gapEnd = next.box.min.getComponent(axisIndex);
          const gap = gapEnd - gapStart;

          const currCenter = curr.box.getCenter(new THREE.Vector3());
          const nextCenter = next.box.getCenter(new THREE.Vector3());

          const startPt: [number, number, number] = [0, 0, 0];
          const endPt: [number, number, number] = [0, 0, 0];

          for (let a = 0; a < 3; a++) {
            if (a === axisIndex) {
              startPt[a] = gapStart - position[a];
              endPt[a] = gapEnd - position[a];
            } else {
              const avg = (currCenter.getComponent(a) + nextCenter.getComponent(a)) * 0.5;
              startPt[a] = avg - position[a];
              endPt[a] = avg - position[a];
            }
          }

          const distanceCm = Math.abs(gap * 100);
          newDistanceLines.push({
            start: startPt,
            end: endPt,
            offset: lineOffset as [number, number, number],
            label: `${distanceCm.toFixed(1)} cm`,
          });
        }
      }
    }

    return newDistanceLines;
  }, [item.id, item.selected, item.behaviors, items, movingItemId, position[0], position[1], position[2], lastEdit]);

  useEffect(() => {
    if (!item.behaviors) return;
    const results: any[] = [];
    const e = [];
    const addMetaSelfUpdates: Record<string, ItemMetaValue> = {};
    const addMetaChildUpdates = new Map<number, Record<string, ItemMetaValue>>();

    const behaviorsToProcess = item.behaviors.filter(b => b.type !== "initialPosition" || (b.type === "initialPosition" && !b.passed));
    const initialPositionBehaviors = item.behaviors.find(b => b.type === "initialPosition" && !b.passed);

    if (initialPositionBehaviors && initialPositionBehaviors!.type === "initialPosition" && !initialPositionBehaviors!.passed) {

      const target = initialPositionBehaviors.rules.targets[0];
      const objTarget = items.find(i => i.model === target);
      const newBehaviors = item.behaviors?.map((b) => b.type === "initialPosition" ? { ...b, passed: true } : b);
      if (objTarget) {
        editItem(item.id, {
          behaviors: newBehaviors,
          position: [objTarget.position[0] + initialPositionBehaviors.rules.offset[0], objTarget.position[1] + initialPositionBehaviors.rules.offset[1], objTarget.position[2] + initialPositionBehaviors.rules.offset[2]],
        });

      } else {
        editItem(item.id, {
          behaviors: newBehaviors
        });
        console.warn("Initial position target not found for item", item.id, "target model:", target);
      }
    }

    behaviorsToProcess.forEach((behavior, index) => {
      if (behavior.type === "addItem") {
        const result = processBehavior(behavior, helpersBoxes);
        results[index] = result;
      }

      if (behavior.type === "checkCollision") {
        const result = processBehavior(behavior, colliderBoxes);
        results[index] = !result;
        if (!result) {
          e.push(behavior);
        }
      }
      if (behavior.type === "checkHelper") {
        // console.log("Processing checkCollision for item", item.id, "behavior", behavior);
        const result = processBehavior(behavior, helpersBoxes, false, behavior.rules.scale ?? [0, 0, 0]);
        results[index] = !result;
        if (!result) {
          e.push(behavior);
        }
      }


      if (behavior.type === "addMeta") {
        const result = processBehavior(behavior, colliderBoxes);
        results[index] = result;
        const metaKey = behavior.rules.key;
        const nextValue = result ? behavior.rules.onSuccess : behavior.rules.onFail;

        if (typeof metaKey === "string" && metaKey.length > 0 && nextValue !== undefined) {
          if (typeof behavior.rules.index === "number") {
            const existingChildUpdates = addMetaChildUpdates.get(behavior.rules.index) ?? {};
            existingChildUpdates[metaKey] = nextValue as ItemMetaValue;
            addMetaChildUpdates.set(behavior.rules.index, existingChildUpdates);
          } else {
            addMetaSelfUpdates[metaKey] = nextValue as ItemMetaValue;
          }
        }
      }


      if (behavior.type === "moveItem") {
        const result = processBehavior(behavior, colliderBoxes);
        editItem(item.id, {
          position: [item.position[0] + (result ? behavior.rules.offset[0] : 0), item.position[1] + (result ? behavior.rules.offset[1] : 0), item.position[2] + (result ? behavior.rules.offset[2] : 0)],
        });


        results[index] = !result;
        if (!result) {
          e.push(behavior);
        }
      }
    });

    let selfMetaChanged = false;
    let mergedSelfMeta: ItemMeta | undefined = item.meta;
    const selfMetaEntries = Object.entries(addMetaSelfUpdates);
    if (selfMetaEntries.length > 0) {
      const nextMeta = { ...(item.meta ?? {}) } as ItemMeta;
      for (const [metaKey, metaValue] of selfMetaEntries) {
        if (Object.is(nextMeta[metaKey], metaValue)) continue;
        nextMeta[metaKey] = metaValue;
        selfMetaChanged = true;
      }
      if (selfMetaChanged) {
        mergedSelfMeta = nextMeta;
      }
    }

    let childMetaChanged = false;
    let updatedGroupItems = item.items;
    if (addMetaChildUpdates.size > 0 && item.items?.length) {
      updatedGroupItems = item.items.map((child, childIndex) => {
        const childMetaUpdates = addMetaChildUpdates.get(childIndex);
        if (!childMetaUpdates) return child;

        const nextChildMeta = { ...(child.meta ?? {}) } as ItemMeta;
        let didChildChange = false;

        for (const [metaKey, metaValue] of Object.entries(childMetaUpdates)) {
          if (Object.is(nextChildMeta[metaKey], metaValue)) continue;
          nextChildMeta[metaKey] = metaValue;
          didChildChange = true;
        }

        if (!didChildChange) return child;
        childMetaChanged = true;

        return {
          ...child,
          meta: nextChildMeta
        };
      });
    }

    if (selfMetaChanged || childMetaChanged) {
      editItem(item.id, {
        ...(selfMetaChanged ? { meta: mergedSelfMeta } : {}),
        ...(childMetaChanged ? { items: updatedGroupItems } : {})
      }, false);
    }

    setErrors(e);
    setProcessedBehaviors(results);


  }, [lastEdit]);


  // snapToHelper: skip only when THIS item is being dragged
  const lastSnapKeyRef = useRef<string | null>(null);
  useFrame(() => {
    if (!item.behaviors || movingItemId === item.id || isViewOnly(lightingPreset)) return;
    for (const behavior of item.behaviors) {
      if (behavior.type !== "snapToHelper") continue;
      const result = processBehavior(behavior, helpersBoxes, true, behavior.rules.scale ?? [0, 0, 0]);
      if (result && result.id) {
        const box = helpersBoxes.get(result.id);
        if (box && (item.position[0] !== box.min.x || item.position[1] !== box.min.y || item.position[2] !== box.min.z)) {
          const snapKey = `${result.id}:${box.min.x},${box.min.y},${box.min.z}`;
          if (lastSnapKeyRef.current !== snapKey) {
            lastSnapKeyRef.current = snapKey;
            editItem(item.id, {
              position: [box.min.x, box.min.y, box.min.z]
            });
          }
        }
      }
    }
  });

  return (
    <>
      <group visible={meshProps.visible}>
        <mesh
          name={item.name}

          {...meshProps}
          ref={setMeshRef}
        >
          <group

            rotation={[
              rotation[0],
              rotation[1],
              rotation[2],
            ]}
            ref={refPrimitive}
          >
            {item.model === "mount-point" ? (
              <mesh>
                <boxGeometry args={[0.025, 0.025, 0.025]} />
                <meshBasicMaterial color={COLORS.mountPoint} transparent={clampedOpacity < 1} opacity={clampedOpacity} depthWrite={clampedOpacity >= 1} />

              </mesh>) : (item.items?.length > 0 ? null : (

                <primitive object={clonedScene} />



              ))
            }

            {item.type == "object" && (item.items ?? []).map((child, index) => (
              <StillItem
                key={index}
                item={{ ...child, selected: item.selected }}
                position={child.position}
                color={color}
                origin={item.position}
                createColliderBox={false}
                visible={movingItemId ? true : child.meta?.visible !== false}
                displayOpacity={displayOpacity}
              />
            ))}

          </group>

        </mesh>
        {item.type != "object" && (item.items ?? []).map((child, index) => (
          <StillItem
            key={index}
            item={{ ...child, selected: item.selected }}
            position={child.position}
            color={color}
            origin={item.position}
            visible={movingItemId ? true : child.meta?.visible !== false}
            displayOpacity={displayOpacity}
          />
        ))}

        {(item.helpers ?? []).map((child, index) => (
          <HelperItem
            key={index}
            item={{ ...child, selected: item.selected }}
            position={child.position}
            color={color}
            origin={item.position}
          />
        ))}

        {(item.dropZones ?? []).map((zone, index) => (
          <DropZoneHelper
            key={`dz-${index}`}
            zone={zone}
            parentId={item.id}
            parentPosition={item.position as [number, number, number]}
            parentBBoxSize={parentBBoxSize}
            zoneKey={`${item.id}-dz-${zone.direction}`}
          />
        ))}

        {/* Distance measurement lines (showDistances behavior) */}
        {distanceLines.map((dl, i) => (
          <DimensionLine
            key={`dist-${i}`}
            start={dl.start}
            end={dl.end}
            offset={dl.offset}
            label={dl.label}
            color="blue"
            labelSize={UI.dimensionLabelSize}
          />
        ))}

        {item.behaviors?.filter(behavior => !["initialPosition", "showDistances"].includes(behavior.type)).map((behavior, index) => {
          if (!behavior.rules.position) return null;

          // const result = processBehavior(behavior);
          const result = processedBehaviors[index];


          const child = behavior.items?.[0]; // Per ora assumiamo un solo child, da estendere se necessario
          const behaviorChildRuntimeId = child
            ? `${item.id ?? "item"}-bh-${index}-${child.id ?? child.model ?? "child"}`
            : null;


          return (
            <>
              {result && child ? (
                <>
                  {/* <mesh>
                    {lightingPreset == "none" && (() => {
                      const box = new THREE.Box3(
                        new THREE.Vector3(-0.025, -0.025, -0.025),
                        new THREE.Vector3(0.025, 0.025, 0.025)
                      );
                      box.translate(new THREE.Vector3((behavior.rules.offset?.[0] ?? 0) + behavior.rules.position[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position[1], (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position[2]));
                      const lineWidth = 2;

                      const center = box.getCenter(new THREE.Vector3());
                      const color = "yellow"

                      const points = [(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position[0] - 0.03, (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position[1] + 0.03, (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position[2]];
                      const midPoint = new THREE.Vector3(points[0], points[1], points[2]).add(new THREE.Vector3(0.03, -0.03, 0.03)).multiplyScalar(0.5);


                      return (
                        // <InfoOverlay text={behavior.content?.connectedInfo} target={[center.x, center.y, center.z]} open>
                        <>
                          <Line points={[box.max.x, box.min.y, box.max.z, box.max.x, box.max.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.min.x, box.min.y, box.max.z, box.max.x, box.min.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.max.x, box.min.y, box.max.z, box.max.x, box.max.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.max.x, box.max.y, box.max.z, box.min.x, box.max.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.min.x, box.max.y, box.max.z, box.min.x, box.min.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.min.x, box.min.y, box.min.z, box.max.x, box.min.y, box.min.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.max.x, box.min.y, box.min.z, box.max.x, box.max.y, box.min.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.max.x, box.max.y, box.min.z, box.min.x, box.max.y, box.min.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.min.x, box.max.y, box.min.z, box.min.x, box.min.y, box.min.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.min.x, box.min.y, box.min.z, box.min.x, box.min.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.max.x, box.min.y, box.min.z, box.max.x, box.min.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.max.x, box.max.y, box.min.z, box.max.x, box.max.y, box.max.z]} color={color} lineWidth={lineWidth} />
                          <Line points={[box.min.x, box.max.y, box.min.z, box.min.x, box.max.y, box.max.z]} color={color} lineWidth={lineWidth} />


                          <mesh position={[(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position[1], (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position[2]]} key={index}>
                            <boxGeometry args={[0.05, 0.05, 0.05]} />
                            <meshBasicMaterial color={color} transparent={true} opacity={0.5} />
                          </mesh>
                        </>
                        // </InfoOverlay>
                      )
                    })()}



                  </mesh> */}


                  {behavior.content?.connectedInfo ? (
                    <InfoOverlay text={behavior.content?.connectedInfo} target={[child.position[0], child.position[1], child.position[2]]}>
                      <StillItem
                        item={{ ...child, id: behaviorChildRuntimeId ?? child.id, selected: item.selected }}
                        position={child.position}
                        color={color}
                        displayOpacity={displayOpacity}
                      // {...(lightingPreset === "none" ? { emissiveColor: "#ffff00", emissiveIntensity: 0.5 } : {})}

                      />
                    </InfoOverlay>

                  ) : (
                    <StillItem
                      item={{ ...child, id: behaviorChildRuntimeId ?? child.id, selected: item.selected }}
                      position={child.position}
                      color={color}
                      displayOpacity={displayOpacity}
                      {...(lightingPreset === "none" ? { emissiveColor: "#ffff00", emissiveIntensity: 0.5 } : {})}

                    />
                  )}

                </>
              ) : (

                <>
                  {(item.selected || movingItemId) && (
                    <mesh layers={[10]}>
                      <Billboard position={[(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position?.[0] - 0.03, (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position?.[1] + 0.03, (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position?.[2]]} >
                        <Text
                          // position={midPoint.toArray()}
                          fontSize={0.03}
                          color={"#000000"}
                          anchorX="center"
                          anchorY="middle"
                          outlineColor="white"
                          outlineWidth={0.01}

                        >
                          <meshBasicMaterial color={color} depthTest={false} />
                          {behavior.label}
                        </Text>
                      </Billboard>

                      <Line layers={[10]} dashed={true} points={[[behavior.rules.offset?.[0] ?? 0, behavior.rules.offset?.[1] ?? 0, behavior.rules.offset?.[2] ?? 0], [(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position?.[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position?.[1], (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position?.[2]]]} color={"black"} lineWidth={2} opacity={0.2} />
                      <mesh layers={[10]} position={[(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position?.[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position?.[1], (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position?.[2]]} key={index}>
                        <sphereGeometry args={[0.01, 32, 32]} />
                        <meshBasicMaterial color={COLORS.behaviorDebug} transparent={true} opacity={1} />
                      </mesh>
                    </mesh>
                  )}

                </>)}

            </>
          )


        }
        )}


      </group>

    </>
  );
});

StillItem.displayName = "StillItem";

export default memo(StillItem);
