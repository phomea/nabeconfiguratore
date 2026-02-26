// MovingObject.tsx

import * as THREE from "three";

import { Billboard, DragControls, Html, useTexture } from "@react-three/drei";
import { Item, colliderBoxes, useItems } from "../context/ItemsContext";
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";

import { DimensionLine } from "./DimensionLine";
import { DimensionsHelper } from "./DimensionHelper";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { useControls } from "../context/ControlsContext";
import { useCustomization } from "../context/CustomizationContext";
import { useLoader } from "@react-three/fiber";

// -----------------
// REGISTRO GLOBALE DEI COLLIDER
// -----------------
// const  = new Map<string, THREE.Box3>();


const EPSILON = 0.001;

const computeBoundingBox = (
  object: THREE.Object3D,
  shrinkX = 0.01,
  shrinkY = 0.005,
  shrinkZ = 0.01
) => {
  const box = new THREE.Box3().setFromObject(object);

  const size = new THREE.Vector3();
  box.getSize(size); // size.x, size.y, size.z

  const halfX = size.x / 2;
  const halfY = size.y / 2;
  const halfZ = size.z / 2;

  // non posso stringere più di metà lato, altrimenti invertirei min/max
  const sx = Math.min(shrinkX, halfX);
  const sy = Math.min(shrinkY, halfY);
  const sz = Math.min(shrinkZ, halfZ);

  // restringo verso il centro
  box.min.x += sx;
  box.max.x -= sx;

  box.min.y += sy;
  box.max.y -= sy;

  box.min.z += sz;
  box.max.z -= sz;

  // epsilon uniforme su tutti gli assi, in più
  box.expandByScalar(-EPSILON);

  return box;
};

const hasOverlapWithOthers = (id: string, box: THREE.Box3) => {
  for (const [otherId, otherBox] of colliderBoxes) {
    if (otherId === id) continue;
    if (otherBox.intersectsBox(box)) {
      return true;
    }
  }
  return false;
};

// -----------------
// COMPONENTE
// -----------------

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

const MovingObject = ({ model, position = [0, 0, 0], minY = 1, maxY = 100, snaps = [0.025, 0.025, 0.025], enableMovement = true, items = [], parentMoving = false, item = {} as Item }: MovingObjectProps) => {
  const gltf = useLoader(GLTFLoader, `/assets/models/libreria/${model}.glb`);
  const [hover, setHover] = React.useState(false);
  const ref = useRef<THREE.Mesh>(null!);
  const refPrimitive = useRef<THREE.Mesh>(null!);

  const { addItem, updateSelectedItems, removeItem, updateItems, editItem } = useItems();

  const { setMovingObject, movingObject, color: customizationColor } = useCustomization();
  // const moving = movingObject === item.id;



  const clonedScene = React.useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  const [currentPosition, setCurrentPosition] =
    useState<[number, number, number]>(position);


  const woodTexture = useTexture({
    map: '/assets/textures/Wood_032_basecolor.png',
    normalMap: '/assets/textures/Wood_032_normal.png',
    roughnessMap: '/assets/textures/Wood_032_roughness.png',
    aoMap: '/assets/textures/Wood_032_ambientOcclusion.png',
  })
  const t = woodTexture;

  const repeat = 2;

  t.map.repeat.set(repeat, repeat);
  t.map.wrapS = THREE.RepeatWrapping;
  t.map.wrapT = THREE.RepeatWrapping;

  t.normalMap.repeat.set(repeat, repeat);
  t.normalMap.wrapS = THREE.RepeatWrapping;
  t.normalMap.wrapT = THREE.RepeatWrapping;

  t.roughnessMap.repeat.set(repeat, repeat);
  t.roughnessMap.wrapS = THREE.RepeatWrapping;
  t.roughnessMap.wrapT = THREE.RepeatWrapping;

  t.aoMap.repeat.set(repeat, repeat);
  t.aoMap.wrapS = THREE.RepeatWrapping;
  t.aoMap.wrapT = THREE.RepeatWrapping;


  useEffect(() => {
    if (ref.current) {
      // if (enableMovement) {
      // registra bounding box iniziale

      if (parentMoving) {
        colliderBoxes.delete(item.id);
      } else {
        const box = computeBoundingBox(refPrimitive.current);
        colliderBoxes.set(item.id, box);
      }
      // }
    }
  }, [refPrimitive.current, parentMoving]);

  useEffect(() => {
    // item.position = currentPosition;
    editItem(item.id, { position: currentPosition });

  }, [currentPosition]);
  const [lastValidPosition, setLastValidPosition] =
    useState<[number, number, number] | null>(null);

  const isOverlapping = useRef(false);

  const dragOffset = useRef<THREE.Vector3>(new THREE.Vector3());
  const isDragging = useRef(false);
  const moving = isDragging.current;
  const clickDownPos = useRef({ x: 0, y: 0 });
  const CLICK_THRESHOLD = 5;

  const SNAP_STEP = 0.025;
  const snapToGrid = (value: number, snap: number) => Math.round(value / snap) * snap;

  // inizializza posizione mesh
  useEffect(() => {
    if (ref.current) {
      ref.current.position.set(
        currentPosition[0],
        currentPosition[1],
        currentPosition[2]
      );

      if (enableMovement) {
        // registra bounding box iniziale
        const box = computeBoundingBox(refPrimitive.current);
        colliderBoxes.set(item.id, box);
      }
    }

  }, [position]); // solo mount

  // aggiorna materiali (hover / movimento / collisione)
  React.useEffect(() => {
    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const originalMat = mesh.material as THREE.MeshStandardMaterial;
        const mapColor = customizationColor === "wood" ? "#aaaaaa" : "#eeeeee";
        let color = item.selected || hover || moving || parentMoving ? "#ffffff" : mapColor;
        if (item.selected) {
          color = "#ffff00";
        }
        const mat = new THREE.MeshStandardMaterial({
          // wireframe: true,

          map: customizationColor === "wood" ? t.map : undefined,
          normalMap: t.normalMap,
          normalScale: new THREE.Vector2(2, 2),
          roughnessMap: t.roughnessMap,
          // metalnessMap: t.metalnessMap,
          aoMap: t.aoMap,
          // map: originalMat.map,
          // displacementMap: originalMat.displacementMap,
          // displacementScale: originalMat.displacementScale,
          // normalMap: originalMat.normalMap,
          // roughnessMap: originalMat.roughnessMap,
          // metalnessMap: originalMat.metalnessMap,
          // aoMap: originalMat.aoMap,
          roughness: customizationColor === "wood" ? 5 : 0.8,
          metalness: customizationColor === "wood" ? 0 : 0.1,
          color: new THREE.Color(color)
        });

        // se in collisione, colora di rosso
        if (isOverlapping.current) {
          mat.color = new THREE.Color("#ff0000");
        }

        mesh.material = mat;
      }
    });
  }, [clonedScene, hover, moving, parentMoving, currentPosition, item.selected, customizationColor]);


  const { modifier } = useControls();



  const bbox = ref?.current ? new THREE.Box3().setFromObject(ref.current) : null;


  // useEffect(() => {
  //   if (!bbox) return;

  //   item.behaviors?.forEach(behavior => {
  //     if (behavior.type === "addItem") {
  //       const testBox = new THREE.Box3(
  //         new THREE.Vector3(bbox.max.x + behavior.rules.position[0] - 0.0125, bbox.max.y + behavior.rules.position[1] - 0.0125, bbox.max.z + behavior.rules.position[2] - 0.0125),
  //         new THREE.Vector3(bbox.max.x + behavior.rules.position[0] + 0.0125, bbox.max.y + behavior.rules.position[1] + 0.0125, bbox.max.z + behavior.rules.position[2] + 0.0125)
  //       );
  //       const overlap = hasOverlapWithOthers(item.id, testBox);
  //       console.log("Test addItem behavior", item.id, overlap);
  //     }
  //   })

  // }, [bbox, currentPosition]);

  const processBehavior = (behavior: any) => {
    if (!bbox) return false;
    if (behavior.type === "addItem") {
      const testBox = new THREE.Box3(
        new THREE.Vector3(bbox.max.x + behavior.rules.position[0] - 0.0125, bbox.max.y + behavior.rules.position[1] - 0.0125, bbox.max.z + behavior.rules.position[2] - 0.0125),
        new THREE.Vector3(bbox.max.x + behavior.rules.position[0] + 0.0125, bbox.max.y + behavior.rules.position[1] + 0.0125, bbox.max.z + behavior.rules.position[2] + 0.0125)
      );
      const overlap = hasOverlapWithOthers(item.id, testBox);
      console.log("Test addItem behavior", item.id, overlap);

      return overlap;
    }
  }

  const edgesGeometry = useMemo(() => {
    if (!clonedScene || !clonedScene.children[0]) return null;
    return new THREE.EdgesGeometry(clonedScene.children[0].geometry, 1); // 1 = thresholdAngle
  }, [clonedScene]);


  return (
    <group   >
      <DragControls
        autoTransform={false}



        onDragStart={(matrix) => {
          if (enableMovement === false) return;
          if (modifier === "shift") {
            addItem({
              ...item,
              name: model,
              model,
              position: currentPosition,
              rotation: [0, 0, 0],
              scale: [1, 1, 1],
              minY,
              snaps,
              maxY,
            });
          }

          setMovingObject(ref.current!.uuid);
          document.body.style.cursor = "grabbing";
          isDragging.current = true;

          if (ref.current) {
            const dragPos = matrix;
            const currentPos = ref.current.position;

            dragOffset.current.set(
              currentPos.x - dragPos.x,
              currentPos.y - dragPos.y,
              currentPos.z - dragPos.z
            );
          }
        }}
        onDrag={(matrix) => {
          if (enableMovement === false) return;
          if (ref.current && isDragging.current) {
            const dragPos = new THREE.Vector3().setFromMatrixPosition(
              matrix as THREE.Matrix4
            );

            const realX = dragPos.x + dragOffset.current.x;
            const realY = dragPos.y + dragOffset.current.y;
            const realZ = dragPos.z + dragOffset.current.z;

            const snappedX = snapToGrid(realX, snaps[0]);
            let snappedY = snapToGrid(realY, snaps[1]) > minY ? snapToGrid(realY, snaps[1]) : 0;
            let snappedZ = snapToGrid(realZ, snaps[2]) > item.minZ! ? snapToGrid(realZ, snaps[2]) : 0;
            if (snappedY > maxY) {
              snappedY = maxY;
            }
            if (snappedZ > item.maxZ!) {
              snappedZ = item.maxZ!;
            }
            // salviamo la posizione precedente
            const prevPos = ref.current.position.clone();
            snappedZ = item.minZ ? snappedZ + item.minZ! : snappedZ;

            console.log(realZ)
            // tentativo alla nuova posizione
            // ref.current.position.set(snappedX, snappedY + minY, currentPosition[2]);
            ref.current.position.set(snappedX, snappedY + minY, snappedZ);

            const testBox = computeBoundingBox(refPrimitive.current);
            const overlap = hasOverlapWithOthers(item.id, testBox);

            isOverlapping.current = overlap;

            if (overlap) {
              // se overlap, torniamo indietro e ricordiamo l'ultima posizione valida
              // setLastValidPosition(null);
              // ref.current.position.copy(prevPos);
            } else {
              setLastValidPosition([
                prevPos.x,
                prevPos.y,
                prevPos.z,
              ]);

              // posizione valida, aggiorniamo currentPosition "live"


            }
            setCurrentPosition([
              ref.current.position.x,
              ref.current.position.y,
              currentPosition[2],
            ]);

          }
        }}

        onClick={(e) => {
          if (enableMovement === false) return;
          e.stopPropagation();
          editItem(item.id, { selected: !item.selected });
          // item.selected = !item.selected;
          updateSelectedItems();
        }}


        // onPointerEnter={() => {
        //   if (enableMovement === false) return;
        //   // setHover(true);
        //   document.body.style.cursor = "grab";
        // }}
        onPointerLeave={() => {
          if (enableMovement === false) return;
          // setHover(false);
          document.body.style.cursor = "default";
        }}



        onDragEnd={() => {
          if (enableMovement === false) return;
          document.body.style.cursor = hover ? "grab" : "default";
          isDragging.current = false;

          if (ref.current) {
            if (isOverlapping.current && lastValidPosition != null) {


              // se finiamo in overlap, torniamo all'ultima posizione valida
              ref.current.position.set(
                lastValidPosition[0],
                lastValidPosition[1],
                lastValidPosition[2]
              );
              setCurrentPosition(lastValidPosition);
            } else {
              // posizione finale accettata
              setCurrentPosition([
                ref.current.position.x,
                ref.current.position.y,
                ref.current.position.z, //currentPosition[2],
              ]);
            }

            // registra/aggiorna il bounding box finale nel registro globale
            const finalBox = computeBoundingBox(refPrimitive.current);
            colliderBoxes.set(item.id, finalBox);

            isOverlapping.current = false;
          }
        }}
      >

        <mesh
          ref={ref}
          onPointerDown={(e) => {
            clickDownPos.current = { x: e.clientX, y: e.clientY };
          }}



          onClick={(e) => {
            if (enableMovement) {
              e.stopPropagation();
            }
            if (enableMovement === false) return;
            const dx = e.clientX - clickDownPos.current.x;
            const dy = e.clientY - clickDownPos.current.y;
            if (Math.sqrt(dx * dx + dy * dy) >= CLICK_THRESHOLD) return;
            editItem(item.id, { selected: !item.selected });
            // item.selected = !item.selected;
            if (modifier === "shift") {
              updateSelectedItems();
            } else {
              updateSelectedItems(item.id);
            }
          }}

          onPointerEnter={() => {
            if (enableMovement === false) return;
            // setHover(true);
            document.body.style.cursor = "cell";
          }}
          onPointerLeave={() => {
            if (enableMovement === false) return;
            // setHover(false);
            document.body.style.cursor = "default";
          }}


        >
          <group rotation={[item.rotation[0], item.rotation[1], item.rotation[2]]}>
            {/* <mesh  >
              {edgesGeometry && (
                <lineSegments geometry={edgesGeometry} renderOrder={1}>
                  <lineBasicMaterial color="black" />
                </lineSegments>
              )}
            </mesh> */}

            <primitive object={clonedScene} ref={refPrimitive} />

            {items.map((child, index) => (
              <MovingObject
                key={index}
                model={child.model}
                position={child.position}
                minY={child.minY}
                maxY={child.maxY}
                snaps={child.snaps}
                enableMovement={false}
                parentMoving={isDragging.current}
                item={{ ...child, selected: item.selected }}
              />
            ))}
          </group>
        </mesh >
      </DragControls>


      {item.behaviors?.map((behavior, index) => {

        const result = processBehavior(behavior);
        if (!result) return null;

        return behavior.items?.map((child, childIndex) => (
          <MovingObject
            key={`${index}-${childIndex}`}
            model={child.model}
            position={currentPosition.map((coord, i) => coord + child.position[i]) as [number, number, number]}
            minY={child.minY}
            maxY={child.maxY}
            snaps={child.snaps}
            enableMovement={false}
            parentMoving={isDragging.current}
            item={{ ...child, selected: item.selected }}
          />
        )
        )

      }
      )}



      {item.showQuotes && <Suspense fallback={null}><DimensionsHelper items={[]} targetRef={ref} color="blue" gap={0.1} /></Suspense>}

      {
        enableMovement && item.selected && (
          <Billboard onClick={(e) => {
            e.stopPropagation();
          }} position={[item.position[0], item.position[1], item.position[2] + 0.3]} >


            <group>


              <mesh>
                <DragControls
                  autoTransform={false}
                  onDragStart={(matrix) => {
                    if (enableMovement === false) return;
                    if (modifier === "ctrl") {
                      addItem({
                        ...item,
                        name: model,
                        model,
                        position: currentPosition,
                        rotation: [0, 0, 0],
                        scale: [1, 1, 1],
                        minY,
                        snaps,
                        maxY,
                      });
                    }

                    setMovingObject(item.id);
                    document.body.style.cursor = "grabbing";
                    isDragging.current = true;

                    if (ref.current) {
                      const dragPos = matrix;
                      const currentPos = ref.current.position;

                      dragOffset.current.set(
                        currentPos.x - dragPos.x,
                        currentPos.y - dragPos.y,
                        0
                      );
                    }
                  }}
                  onDrag={(matrix) => {
                    if (enableMovement === false) return;
                    if (ref.current && isDragging.current) {
                      const dragPos = new THREE.Vector3().setFromMatrixPosition(
                        matrix as THREE.Matrix4
                      );

                      const realX = dragPos.x + dragOffset.current.x;
                      const realY = dragPos.y + dragOffset.current.y;


                      const snappedX = snapToGrid(realX, snaps[0]);
                      let snappedY = snapToGrid(realY, snaps[1]) > minY ? snapToGrid(realY, snaps[1]) : 0;


                      if (snappedY > maxY) {
                        snappedY = maxY;
                      }
                      // salviamo la posizione precedente
                      const prevPos = ref.current.position.clone();

                      // tentativo alla nuova posizione
                      ref.current.position.set(snappedX, snappedY + minY, currentPosition[2]);

                      const testBox = computeBoundingBox(refPrimitive.current);
                      const overlap = hasOverlapWithOthers(item.id, testBox);

                      isOverlapping.current = overlap;

                      if (overlap) {
                        // se overlap, torniamo indietro e ricordiamo l'ultima posizione valida
                        // setLastValidPosition(null);
                        // ref.current.position.copy(prevPos);
                      } else {
                        setLastValidPosition([
                          prevPos.x,
                          prevPos.y,
                          prevPos.z,
                        ]);

                        // posizione valida, aggiorniamo currentPosition "live"


                      }

                      setCurrentPosition([
                        ref.current.position.x,
                        ref.current.position.y,
                        currentPosition[2],
                      ]);

                    }
                  }}

                  onDragEnd={() => {
                    if (enableMovement === false) return;
                    document.body.style.cursor = hover ? "grab" : "default";
                    isDragging.current = false;

                    if (ref.current) {
                      if (isOverlapping.current && lastValidPosition != null) {


                        // se finiamo in overlap, torniamo all'ultima posizione valida
                        ref.current.position.set(
                          lastValidPosition[0],
                          lastValidPosition[1],
                          lastValidPosition[2]
                        );
                        setCurrentPosition(lastValidPosition);
                      } else {
                        // posizione finale accettata
                        setCurrentPosition([
                          ref.current.position.x,
                          ref.current.position.y,
                          currentPosition[2],
                        ]);
                      }

                      // registra/aggiorna il bounding box finale nel registro globale
                      const finalBox = computeBoundingBox(refPrimitive.current);
                      colliderBoxes.set(item.id, finalBox);

                      isOverlapping.current = false;
                    }
                  }}
                >
                  <mesh position={[-.1, 0, 0]} renderOrder={999}>
                    <circleGeometry args={[0.04, 32]} />
                    <meshBasicMaterial color="red" depthTest={false} depthWrite={false} transparent />

                    <Html distanceFactor={1} transform renderOrder={999}>
                      <div style={{ background: 'white', borderRadius: '999px', padding: 4 }}>
                        <div style={{ color: 'black', fontSize: 12, fontWeight: 'bold' }}>M</div>
                      </div>
                    </Html>


                  </mesh>
                </DragControls>

                <mesh position={[-.2, 0, 0]} renderOrder={999} onClick={(e) => {
                  e.stopPropagation();
                  removeItem(item.id);
                }}>
                  <circleGeometry args={[0.04, 32]} />
                  <meshBasicMaterial color="green" depthTest={false} depthWrite={false} transparent />
                </mesh>


                <mesh position={[-.2, 0, 0]} renderOrder={999} onClick={(e) => {
                  e.stopPropagation();
                  removeItem(item.id);
                }}>
                  <circleGeometry args={[0.04, 32]} />
                  <meshBasicMaterial color="green" depthTest={false} depthWrite={false} transparent />
                </mesh>

                <mesh position={[-.3, 0, 0]} renderOrder={999}  >
                  <Html distanceFactor={1} transform renderOrder={999}  >
                    <div onClick={(e) => {
                      e.stopPropagation();
                      editItem(item.id, {
                        showQuotes: !item.showQuotes,
                      });

                      // if (item.transformIndex != undefined) {
                      //   //   item.rotation[1] += Math.PI;
                      //   // item.rotation[0] += Math.PI / 2;
                      //   const nextIndex = item.transformIndex + 1 < item.transforms!.length ? item.transformIndex + 1 : 0;

                      //   editItem(item.id, {
                      //     showQuotes: item.showQuotes,
                      //   });
                      //   // editItem(item.id, {
                      //   //   transformIndex: nextIndex,
                      //   //   rotation: item.transforms![nextIndex].rotation,
                      //   //   scale: item.transforms![nextIndex].scale,
                      //   //   maxX: item.transforms![nextIndex].maxX,
                      //   //   maxY: item.transforms![nextIndex].maxY,
                      //   //   maxZ: item.transforms![nextIndex].maxZ,
                      //   //   minX: item.transforms![nextIndex].minX,
                      //   //   minY: item.transforms![nextIndex].minY,
                      //   //   minZ: item.transforms![nextIndex].minZ,
                      //   //   snaps: item.transforms![nextIndex].snaps,
                      //   // });
                      //   // updateItems();
                      // }

                      // item.showQuotes = !item.showQuotes;
                    }} style={{ background: 'white', borderRadius: '999px', padding: 4 }} className="aspect-square">
                      <div style={{ color: 'black', fontSize: 12, fontWeight: 'bold' }}>M</div>
                    </div>
                  </Html>



                  {/* <circleGeometry args={[0.04, 32]} />
                  <meshBasicMaterial color="green" depthTest={false} depthWrite={false} transparent /> */}
                </mesh>
                {item.transforms && item.transforms.length > 0 && (


                  <mesh position={[-.3, 0, 0]} renderOrder={999}  >
                    <Html distanceFactor={1} transform renderOrder={999}  >
                      <div onClick={(e) => {
                        e.stopPropagation();

                        if (item.transformIndex != undefined) {
                          //   item.rotation[1] += Math.PI;
                          // item.rotation[0] += Math.PI / 2;
                          const nextIndex = item.transformIndex + 1 < item.transforms!.length ? item.transformIndex + 1 : 0;

                          editItem(item.id, {
                            showQuotes: item.showQuotes,
                          });
                          // editItem(item.id, {
                          //   transformIndex: nextIndex,
                          //   rotation: item.transforms![nextIndex].rotation,
                          //   scale: item.transforms![nextIndex].scale,
                          //   maxX: item.transforms![nextIndex].maxX,
                          //   maxY: item.transforms![nextIndex].maxY,
                          //   maxZ: item.transforms![nextIndex].maxZ,
                          //   minX: item.transforms![nextIndex].minX,
                          //   minY: item.transforms![nextIndex].minY,
                          //   minZ: item.transforms![nextIndex].minZ,
                          //   snaps: item.transforms![nextIndex].snaps,
                          // });
                          // updateItems();
                        }

                        // item.showQuotes = !item.showQuotes;
                      }} style={{ background: 'white', borderRadius: '999px', padding: 4 }} className="aspect-square">
                        <div style={{ color: 'black', fontSize: 12, fontWeight: 'bold' }}>M</div>
                      </div>
                    </Html>



                    {/* <circleGeometry args={[0.04, 32]} />
                  <meshBasicMaterial color="green" depthTest={false} depthWrite={false} transparent /> */}
                  </mesh>
                )}


              </mesh>
            </group>

          </Billboard>
        )}


      {/* 
      {bbox && item.behaviors?.map((behavior, index) => {
        if (behavior.type === "addItem") {
          return (<>
            <Suspense key={index} fallback={null}>
              <DimensionLine
                start={[bbox.max.x, bbox.max.y, bbox.max.z]}
                end={[bbox.max.x + behavior.rules.position[0], bbox.max.y + behavior.rules.position[1], bbox.max.z + behavior.rules.position[2]]}
                color={"blue"}
                label={"BOH"}
              />
            </Suspense>
            <mesh position={[bbox.max.x + behavior.rules.position[0], bbox.max.y + behavior.rules.position[1], bbox.max.z + behavior.rules.position[2]]}>
              <boxGeometry args={[0.025, 0.025, 0.025]} />
              <meshBasicMaterial color="red" />
            </mesh>
          </>
          )
        }
      }
      )} */}

    </group>
  );
};

export default MovingObject;
