// StillItem.tsx

import * as THREE from "three";

import { Billboard, Edges, Html, Line, Text, useTexture } from "@react-three/drei";
import Lineicons, { Link2AngularRightBulkRounded } from "@lineiconshq/react-lineicons";
import { Link2AngularRightBulk, PlusSolid } from "@lineiconshq/free-icons";
import React, { Suspense, useEffect, useRef } from "react";
import { ThreeElements, useFrame, useLoader, useThree } from "@react-three/fiber";
import { colliderBoxes, computeBoundingBox, hasOverlapWithOthers, helpersBoxes, useItems } from "../context/ItemsContext";

import { DimensionLine } from "./DimensionLine";
import { DimensionsHelper } from "./DimensionHelper";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import DropZoneHelper from "./DropZoneHelper";
import HelperItem from "./HelperItem";
import InfoOverlay from "./InfoOverlay";
import { Item } from "../types/Item";
import ItemProp from "./ItemProp";
import ItemPropGroup from "./ItemPropGroup";
import { memo } from "react";
import { useCustomization } from "../context/CustomizationContext";

// Utility: recursive item search by ID (traverses helpers)
const findItemById = (id: string, list: Item[]): Item | undefined => {
  for (const it of list) {
    if (it.id === id) return it;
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
};

const StillItem = React.forwardRef<THREE.Mesh, StillItemProps>(({ createColliderBox = true, item, origin = [0, 0, 0], color: colorProp = "#ffffff", emissiveColor = "#000000", emissiveIntensity = 0, ...meshProps }, forwardedRef) => {
  const { model, position = [0, 0, 0], rotation = [0, 0, 0] } = item;


  const { lastEdit, items, movingItemId, editItem, groupItems } = useItems();


  const isOverlapping = useRef<string | null>(null);



  const [errors, setErrors] = React.useState<any[]>([]);
  const [parentBBoxSize, setParentBBoxSize] = React.useState<[number, number, number]>([0, 0, 0]);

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
    color = "#ff0000"; // Red color for overlapping items
  }

  const gltf = isHelper ? null : useLoader(GLTFLoader, `/assets/models/libreria/${model}.glb`);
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

  const woodTexture = useTexture({
    map: "/assets/textures/Wood_032_basecolor.png",
    normalMap: "/assets/textures/Wood_032_normal.png",
    roughnessMap: "/assets/textures/Wood_032_roughness.png",
    aoMap: "/assets/textures/Wood_032_ambientOcclusion.png",
  });

  // Set texture wrapping once (not on every render)
  React.useEffect(() => {
    const textures = [woodTexture.map, woodTexture.normalMap, woodTexture.roughnessMap, woodTexture.aoMap];
    textures.forEach(tex => {
      tex.repeat.set(1, 1);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    });
  }, [woodTexture]);

  // materiali (hover / selezione / collisione)
  // NOTE: removed `lastEdit` from deps — it was causing ALL items to recreate
  // materials on every pointer move during drag. `color` already changes when
  // errors state changes (which is driven by behavior processing on lastEdit).
  React.useEffect(() => {
    clonedScene?.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const mat = new THREE.MeshStandardMaterial({
          map: customizationColor === "wood" ? woodTexture.map : undefined,
          normalMap: woodTexture.normalMap,
          normalScale: new THREE.Vector2(4, 4),
          roughnessMap: woodTexture.roughnessMap,
          aoMap: woodTexture.aoMap,
          roughness: customizationColor === "wood" ? 3 : 2,
          metalness: customizationColor === "wood" ? 0 : 0.1,
          color: color,
          emissive: emissiveColor,
          emissiveIntensity: emissiveIntensity,
        });

        mesh.material = mat;
      }
    });
  }, [clonedScene, customizationColor, woodTexture, color, emissiveColor, emissiveIntensity]);


  const processBehavior = (behavior: any, boxesToCollide, returnObject = false, scale: number[] = [0, 0, 0]) => {
    if (!ref?.current) return null;
    // if (behavior.type === "addItem") {
    // Usa la world position del mesh (= origine locale in world-space),
    // coerente con come il debug box è posizionato nel JSX.
    const worldPos = new THREE.Vector3();
    ref.current.getWorldPosition(worldPos);

    const offset = new THREE.Vector3(behavior.rules.offset ? behavior.rules.offset[0] : 0, behavior.rules.offset ? behavior.rules.offset[1] : 0, behavior.rules.offset ? behavior.rules.offset[2] : 0);

    const halfSize = 0.0125;
    const start = new THREE.Vector3(worldPos.x + behavior.rules.position[0] - halfSize, worldPos.y + behavior.rules.position[1] - halfSize, worldPos.z + behavior.rules.position[2] - halfSize).add(offset);
    const end = new THREE.Vector3(worldPos.x + behavior.rules.position[0] + halfSize, worldPos.y + behavior.rules.position[1] + halfSize, worldPos.z + behavior.rules.position[2] + halfSize).add(offset);

    const testBox = new THREE.Box3(
      start,
      end
    );
    testBox.expandByVector(new THREE.Vector3(scale[0], scale[1], scale[2]));
    // const testBox = new THREE.Box3(
    //   new THREE.Vector3(bbox.min.x + behavior.rules.position[0] - 0.0125, bbox.max.y + behavior.rules.position[1] - 0.0125, bbox.max.z + behavior.rules.position[2] - 0.0125),
    //   new THREE.Vector3(bbox.min.x + behavior.rules.position[0] + 0.0125, bbox.max.y + behavior.rules.position[1] + 0.0125, bbox.max.z + behavior.rules.position[2] + 0.0125)
    // );




    // DEBUG: stampa testBox e tutte le helpersBoxes per confronto coordinate
    // console.log("processBehavior DEBUG", {
    //   itemId: item.id,
    //   testBox: { min: { x: testBox.min.x, y: testBox.min.y, z: testBox.min.z }, max: { x: testBox.max.x, y: testBox.max.y, z: testBox.max.z } },
    //   helpersBoxesEntries: Array.from(boxesToCollide.entries()).map(([id, b]) => ({
    //     id,
    //     min: { x: b.min.x, y: b.min.y, z: b.min.z },
    //     max: { x: b.max.x, y: b.max.y, z: b.max.z },
    //     intersects: b.intersectsBox(testBox),
    //   })),
    // });

    const overlap = hasOverlapWithOthers(item.id, testBox, boxesToCollide);
    if (!overlap) {
      return null;
    }


    const objCollided = findItemById(overlap, items);
    if (objCollided && behavior.rules.targets?.includes(objCollided.model)) {
      return returnObject ? objCollided : overlap;
    } else {
      return null;
    }
    // console.log("Test addItem behavior", item.id, overlap);

    // }
  }

  useEffect(() => {
    return () => {
      // colliderBoxes.delete(item.id);
      helpersBoxes.delete(item.id);
    }
  }, []);

  const [processedBehaviors, setProcessedBehaviors] = React.useState<any[]>([]);
  const [distanceLines, setDistanceLines] = React.useState<Array<{
    start: [number, number, number];
    end: [number, number, number];
    offset: [number, number, number];
    label: string;
  }>>([]);

  useEffect(() => {
    if (!item.behaviors) return;
    const results = [];
    const e = [];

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
        results.push(result);
      }

      if (behavior.type === "checkCollision") {
        const result = processBehavior(behavior, colliderBoxes);
        results.push(!result);
        if (!result) {
          e.push(behavior);
        }
      }
      if (behavior.type === "checkHelper") {
        // console.log("Processing checkCollision for item", item.id, "behavior", behavior);
        const result = processBehavior(behavior, helpersBoxes, false, behavior.rules.scale ?? [0, 0, 0]);
        results.push(!result);
        if (!result) {
          e.push(behavior);
        }
      }


      // if (movingItemId !== item.id) {
      //   if (behavior.type === "snapToHelper") {
      //     const result = processBehavior(behavior, helpersBoxes, true);
      //     if (result && result.id) {
      //       const box = helpersBoxes.get(result!.id);
      //       console.log("Snap to helper result for item", item.id, "behavior", behavior, "result", box);
      //       if (item.position[0] !== box?.min.x || item.position[1] !== box?.min.y || item.position[2] !== box?.min.z) {
      //         editItem(item.id, {
      //           position: [box?.min.x, box?.min.y, box?.min.z]
      //         });
      //       }
      //     }

      //   }
      // }

      if (behavior.type === "hideGroupItem") {
        const result = processBehavior(behavior, colliderBoxes);
        editItem(item.id, {
          items: item.items?.map((item, index) => index == behavior.rules.index ? {
            ...item,
            hideFromCart: !!result
          } : item)
        }, false);
      }


      if (behavior.type === "moveItem") {
        const result = processBehavior(behavior, colliderBoxes);
        editItem(item.id, {
          position: [item.position[0] + (result ? behavior.rules.offset[0] : 0), item.position[1] + (result ? behavior.rules.offset[1] : 0), item.position[2] + (result ? behavior.rules.offset[2] : 0)],
        });


        results.push(!result);
        if (!result) {
          e.push(behavior);
        }
      }
    });

    setErrors(e);
    setProcessedBehaviors(results);

    // --- showDistances: compute distance lines between target items ---
    const showDistanceBehaviors = item.behaviors?.filter(b => b.type === "showDistances") ?? [];
    const newDistanceLines: typeof distanceLines = [];

    if ((movingItemId === item.id || item.selected) && showDistanceBehaviors.length > 0) {
      for (const behavior of showDistanceBehaviors) {
        const axis = behavior.rules.axis ?? "y";
        const axisIndex = axis === "x" ? 0 : axis === "y" ? 1 : 2;
        const lineOffset = behavior.rules.offset ?? [0, 0, 0];

        // Find all scene items matching the target model types
        const targetItems = items.filter(i =>
          behavior.rules.targets.includes(i.model!)
        );

        // Get collider boxes, skip items without one
        type BoxEntry = { item: Item; box: THREE.Box3 };
        const allWithBoxes: BoxEntry[] = targetItems
          .map(i => ({ item: i, box: colliderBoxes.get(i.id!) }))
          .filter((entry): entry is BoxEntry => entry.box != null);

        // --- Column grouping ---
        // Separate dragged item from others (its box moves during drag)
        const thisEntry = allWithBoxes.find(e => e.item.id === item.id);
        const others = allWithBoxes.filter(e => e.item.id !== item.id);

        // Group NON-dragged items into columns (overlap on non-measurement axes)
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

        // Assign dragged item to nearest column (by center distance on non-measurement axes)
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

        // Process ALL columns (show distances everywhere, not just the dragged item's column)
        for (const col of columns) {
          if (col.length < 2) continue;

          // Sort by center on measurement axis
          col.sort((a, b) => {
            const cA = (a.box.min.getComponent(axisIndex) + a.box.max.getComponent(axisIndex)) * 0.5;
            const cB = (b.box.min.getComponent(axisIndex) + b.box.max.getComponent(axisIndex)) * 0.5;
            return cA - cB;
          });

          // Compute pairwise distances between consecutive items
          for (let idx = 0; idx < col.length - 1; idx++) {
            const curr = col[idx];
            const next = col[idx + 1];

            const gapStart = curr.box.max.getComponent(axisIndex);
            const gapEnd = next.box.min.getComponent(axisIndex);
            const gap = gapEnd - gapStart;

            // Average center on the other two axes for line placement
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
    }

    setDistanceLines(newDistanceLines);
  }, [lastEdit]);


  // snapToHelper: skip only when THIS item is being dragged
  useFrame(() => {
    if (!item.behaviors || movingItemId === item.id || ["daylight", "nightlight"].includes(lightingPreset)) return;
    for (const behavior of item.behaviors) {
      if (behavior.type !== "snapToHelper") continue;
      const result = processBehavior(behavior, helpersBoxes, true, behavior.rules.scale ?? [0, 0, 0]);
      if (result && result.id) {
        const box = helpersBoxes.get(result.id);
        if (box && (item.position[0] !== box.min.x || item.position[1] !== box.min.y || item.position[2] !== box.min.z)) {
          editItem(item.id, {
            position: [box.min.x, box.min.y, box.min.z]
          });
        }
      }
    }
  });

  const adjustedPosition = React.useMemo(() => {
    const scale = item.scale || [1, 1, 1];
    return [
      position[0] * (1 / scale[0]),
      position[1] * (1 / scale[1]),
      position[2] * (1 / scale[2]),
    ];
  }, [position, item.scale]);

  return (
    <>
      <group>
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
                <meshBasicMaterial color="blue" />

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
              />
            ))}

          </group>

        </mesh>
        {/* {new Array(Math.floor(Math.random() * 10 + 1)).fill(0).map((_, i) => (
          <ItemProp id={item.id + "-prop-" + i} item={item} color={color} origin={origin} boundingBox={{
            min: [0.05, 0.01, 0.05],
            max: [0.6, 0.01, 0.27]
          }} />
        ))} */}
        {/* <ItemProp id={item.id} item={item} color={color} origin={origin} boundingBox={{
          min: [0.05, 0.01, 0.05],
          max: [0.6, 0.01, 0.27]
        }} /> */}
        {item.type != "object" && (item.items ?? []).map((child, index) => (
          <StillItem
            key={index}
            item={{ ...child, selected: item.selected }}
            position={child.position}
            color={color}
            origin={item.position}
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
            labelSize={0.025}
          />
        ))}

        {/* {item.showQuotes && item.selected && (
          <Suspense fallback={null}>
            <DimensionsHelper
              items={[]}
              targetRef={ref}
              color="blue"
              gap={0.1}
            />
          </Suspense>
        )} */}

        {item.behaviors?.filter(behavior => !["initialPosition", "showDistances"].includes(behavior.type)).map((behavior, index) => {
          if (!behavior.rules.position) return null;

          // const result = processBehavior(behavior);
          const result = processedBehaviors[index];


          const child = behavior.items?.[0]; // Per ora assumiamo un solo child, da estendere se necessario


          return (
            <>
              {/* 
              <mesh>
                <Line dashed={true} points={[[behavior.rules.offset?.[0] ?? 0, behavior.rules.offset?.[1] ?? 0, behavior.rules.offset?.[2] ?? 0], [(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position[1], (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position[2]]]} color={"#555555"} lineWidth={2} />
                <mesh position={[(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position[1], (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position[2]]} key={index}>
                  <boxGeometry args={[0.025, 0.025, 0.025]} />
                  <meshBasicMaterial color={result ? "green" : "red"} wireframe />
                </mesh>
              </mesh> */}

              {result && child ? (
                <>
                  <mesh

                  // onPointerMove={(e) => {
                  //   e.stopPropagation();
                  //   document.body.style.cursor = "pointer";
                  // }}
                  // onPointerOut={(e) => {
                  //   e.stopPropagation();
                  //   document.body.style.cursor = "default";
                  // }}
                  // onPointerDown={(e) => {
                  //   e.stopPropagation();

                  // }}
                  // onClick={(e) => {
                  //   e.stopPropagation();
                  //   // alert("Click handler")
                  // }}
                  >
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



                  </mesh>


                  {behavior.content?.connectedInfo ? (
                    <InfoOverlay text={behavior.content?.connectedInfo} target={[child.position[0], child.position[1], child.position[2]]} open={lightingPreset === "none"}>
                      <StillItem
                        item={{ ...child, selected: item.selected }}
                        position={child.position}
                        color={color}
                        {...(lightingPreset === "none" ? { emissiveColor: "#ffff00", emissiveIntensity: 0.5 } : {})}

                      />
                    </InfoOverlay>

                  ) : (
                    <StillItem
                      item={{ ...child, selected: item.selected }}
                      position={child.position}
                      color={color}
                      {...(lightingPreset === "none" ? { emissiveColor: "#ffff00", emissiveIntensity: 0.5 } : {})}

                    />
                  )}

                </>
              ) : (

                <>
                  {(item.selected || movingItemId) && (
                    <mesh layers={[10]}>
                      {/* <DimensionLine label={"60"} start={[behavior.rules.offset?.[0] ?? 0, (behavior.rules.offset?.[1] ?? 0) + 0.01 * (index + 1), behavior.rules.offset?.[2] ?? 0]} end={[(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position?.[1] + 0.01 * (index + 1), (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position[2]]} /> */}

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
                        <meshBasicMaterial color={"yellow"} transparent={true} opacity={1} />
                        {/* <Html distanceFactor={1} position={[0, 0, 0]} className="-translate-x-1/2 -translate-y-1/2">
                          <div className="border-red-900 border p-1 select-none pointer-events-none aspect-square rounded-full bg-white flex items-center justify-center">
                            <Lineicons size={22} icon={Link2AngularRightBulk} className="text-black" />
                          </div>
                        </Html> */}

                      </mesh>
                    </mesh>
                  )}

                  {/* <mesh position={[(behavior.rules.offset?.[0] ?? 0) + behavior.rules.position[0], (behavior.rules.offset?.[1] ?? 0) + behavior.rules.position[1], (behavior.rules.offset?.[2] ?? 0) + behavior.rules.position[2]]} key={index}>
                  <sphereGeometry args={[0.02, 32, 32]} />
                  <meshBasicMaterial color={"red"} transparent={true} opacity={0.2} />
                </mesh> */}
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
