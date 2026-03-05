import * as THREE from 'three'

import { Box, OrbitControls, Sphere, Torus } from '@react-three/drei'
import { Suspense, useEffect, useRef, useState } from 'react'
import { colliderBoxes, useItems } from './context/ItemsContext'

import { DimensionLine } from './components/DimensionLine'
import { DimensionsHelper } from './components/DimensionHelper'
import DynamicLight from './environments/DynamicLight'
import MovingItem from './components/MovingItem'
import NoEnvironment from './environments/NoEnvironment'
import RoomStandard from './environments/RoomStandard'
import StudioLight from './environments/StudioLight'
import { useCameraContext } from './context/CameraContext'
import { useCustomization } from './context/CustomizationContext'
import { useFrame } from '@react-three/fiber'
import { useThree } from '@react-three/fiber'

export default function Scene3D() {
    const { cameraType, Camera } = useCameraContext();

    const { scene, camera, raycaster } = useThree()

    useEffect(() => {
        scene.traverse((obj) => {
            obj.layers.enable(0)
            obj.layers.disable(1) // così siamo sicuri che non finisce nel layer 1
        })
        camera.layers.enable(0)
        camera.layers.enable(1) // la camera deve vedere entrambi i layer

        camera.layers.enable(10) // abilitiamo anche il layer 10, per vedere gli helper
    }, [scene, camera])
    const { lightingPreset } = useCustomization();
    const { items, lastEdit, movingItemId } = useItems();
    const sceneObjectsGroupRef = useRef();
    const bboxScene = useRef(new THREE.Box3());
    const excludeLayerMask = new THREE.Layers()
    excludeLayerMask.set(10) // layer 10 è quello degli helper, che vogliamo escludere dai calcoli dei bounds

    function computeSceneBounds(root) {
        const box = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0))
        const tempBox = new THREE.Box3()

        root.traverse((obj) => {
            // salta gli oggetti marcati come helper
            if (obj.userData?.excludeFromBounds || obj.userData?.isHelper || obj.layers.test(excludeLayerMask)) return

            // considera solo Mesh (o anche InstancedMesh, Line, ecc. se ti servono)
            if (obj.isMesh) {
                obj.geometry.computeBoundingBox()
                tempBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld)
                box.union(tempBox)
            }
        })

        return box
    }


    useEffect(() => {
        if (window.$_GET['roomWidth'] && window.$_GET['roomHeight'] && window.$_GET['roomDepth']) {

            const box = new THREE.Box3(new THREE.Vector3(-window.$_GET['roomWidth'] / 2, 0, -window.$_GET['roomDepth'] / 2), new THREE.Vector3(window.$_GET['roomWidth'] / 2, window.$_GET['roomHeight'], window.$_GET['roomDepth'] / 2));
            bboxScene.current.copy(box);
            return;
        }
        if (sceneObjectsGroupRef.current) {

            const group = sceneObjectsGroupRef.current;
            const bbox = computeSceneBounds(group)

            bboxScene.current.copy(new THREE.Box3(bbox.min.clone().sub(new THREE.Vector3(1, 0, 0)), bbox.max.clone().add(new THREE.Vector3(1, 1, 2))));
            // const bbox = new THREE.Box3().setFromObject(group);
            // bboxScene.current.copy(bbox);
        }
    }, [items, lastEdit]);


    const controlsRef = useRef(null)

    const boxSize = bboxScene?.current.getSize(new THREE.Vector3());

    const fixedTarget = new THREE.Vector3(0, 0, 0)    // esempio: altezza 1, Z 0

    const fixedCamera = useRef(new THREE.Vector3(-1, 1, Math.max(boxSize?.x, boxSize?.y, boxSize?.z, 3)))    // posizione “base” della camera


    const [maxDistance, setMaxDistance] = useState(6)

    // const fixedCamera = new THREE.Vector3(-1, 1, Math.max(boxSize?.x, boxSize?.y, boxSize?.z, 3))    // posizione “base” della camera



    useEffect(() => {
        if (movingItemId) return;
        fixedCamera.current = new THREE.Vector3(-1, 1, Math.max(boxSize?.x, boxSize?.y, boxSize?.z, 3));
    }, [boxSize?.x, boxSize?.y, boxSize?.z, items, movingItemId]);

    useFrame(() => {
        return;


        if (movingItemId) return;
        if (lightingPreset !== "none") return; // se siamo in modalità senza illuminazione, non blocchiamo il target
        const center = bboxScene.current.getCenter(new THREE.Vector3());
        if (!center) return
        const controls = controlsRef.current
        if (!controls) return


        const targetZ = fixedCamera.current.z;
        const epsilon = 0.0001;

        const t = controls.target
        const c = controls.object.position

        // const newx = t.x - bboxScene.current.getCenter(new THREE.Vector3()).x
        // const newy = t.y - bboxScene.current.getCenter(new THREE.Vector3()).y


        // let newZ = Math.round(c.z) * 100 / 100;
        // if (Math.round(fixedCamera.current.z) * 100 / 100 > newZ) {
        //     newZ = Math.round((c.z + 0.01) * 100) / 100
        // } else if (Math.round(fixedCamera.current.z) * 100 / 100 < newZ) {
        //     newZ = Math.round((c.z - 0.01) * 100) / 100
        // }
        // c.set(c.x, c.y, newZ)
        // // c.set(c.x, c.y, c.z)
        // // consenti il pan solo lungo X
        // // t.set(c.x / 3 * 2, c.y / 2, t.z)
        // t.set(c.x, c.y, t.z)

        // console.log(newZ, fixedCamera.current.z)
        // console.log(fixedCamera.current, fixedCamera.current.sub(new THREE.Vector3()).z, boxSize);
        // t.set(center.x, center.y, fixedTarget.z)

        const dz = targetZ - c.z;
        if (Math.abs(dz) < epsilon) {
            c.z = targetZ;
        } else {
            // interpolazione dolce verso targetZ
            const lerpFactor = 0.1; // 0.05–0.2 a seconda di quanto "veloce" lo vuoi
            c.z = c.z + dz * lerpFactor;
        }

        t.set(c.x, c.y, t.z);

        controls.update()
    })



    const [quoteLines, setQuoteLines] = useState([]);


    useEffect(() => {
        console.log(sceneObjectsGroupRef.current);

        const intersectionsFound = [];
        const boxesToTheGround = [];

        if (!sceneObjectsGroupRef.current) return;
        colliderBoxes.forEach((fromBox, fromKey) => {
            console.log(sceneObjectsGroupRef.current.children)
            if (!fromBox) return;
            const from = fromBox.getCenter(new THREE.Vector3()).setY(fromBox.min.y) // punto di partenza del raycast (metà altezza del box)

            raycaster.set(from, new THREE.Vector3(0, -1, 0));



            let checkFloor = true;
            colliderBoxes.forEach((box, key) => {
                if (fromBox.intersectsBox(box)) return; // se il box interseca il box di partenza, lo saltiamo (es. mensole dentro un armadio)


                if (!box || key === fromKey) return;
                const intersectsBox = raycaster.ray.intersectBox(box, new THREE.Vector3());

                const distance = intersectsBox ? intersectsBox.distanceTo(from) : null;
                if (intersectsBox) {
                    checkFloor = false;
                }
                if (distance !== null && distance > 0.2) {
                    // intersectionsFound.push({ boxKey: key, intersectsBox, distance });
                    // intersectionsFound.push({ from, to: intersectsBox, distance });
                }

            });


            const testBox = new THREE.Box3(new THREE.Vector3(from.x - 10, -0.1, from.z - 10), new THREE.Vector3(from.x + 10, 0, from.z + 10));


            if (checkFloor) {
                console.log(from, new THREE.Vector3(from.x, 0, from.z));
                raycaster.set(from, new THREE.Vector3(0, -1, 0));
                const intersectsTestBox = raycaster.ray.intersectBox(testBox, new THREE.Vector3());
                const distance = intersectsTestBox ? intersectsTestBox.distanceTo(from) : null;
                console.log(intersectsTestBox);

                if (distance !== null && distance > 0.05) {
                    boxesToTheGround.push(fromBox);
                    intersectionsFound.push({ from, to: intersectsTestBox, distance });
                }
            }

            // from.setX(fromBox.max.x).setY(fromBox.min.y);

            raycaster.set(from.clone().setX(fromBox.max.x - 0.01), new THREE.Vector3(1, 0, 0));
            colliderBoxes.forEach((box, key) => {
                if (!box || key === fromKey) return;
                const intersectsBox = raycaster.ray.intersectBox(box, new THREE.Vector3());

                const distance = intersectsBox ? intersectsBox.distanceTo(from.clone().setX(fromBox.max.x)) : null;
                if (intersectsBox) {
                    checkFloor = false;
                }
                if (distance !== null && distance > 0.05) {

                    // intersectionsFound.push({ boxKey: key, intersectsBox, distance });

                    intersectionsFound.push({ from: from.clone().setX(fromBox.max.x), to: intersectsBox, distance });
                }

            });





            // const intersects = raycaster.intersectObjects(sceneObjectsGroupRef.current.children, true);
            // if (intersects.length > 0) {
            //     const intersect = intersects[0];
            //     console.log("Intersezione con box:", box);
            //     console.log("Intersezione trovata con oggetto:", intersect.object);

            //     intersect.object.material.color.set('red'); // evidenzia l'oggetto intersectato cambiandone il colore
            // }


            // if (intersects.length > 0) {
            //     console.log("Intersezione con box:", box)
            // }
        });

        setQuoteLines([
            ...intersectionsFound,

        ]
        );

    }, [items, sceneObjectsGroupRef]);

    const accumulatorRef = useRef(0);


    return (
        <>
            <Camera />
            {lightingPreset === 'none' && <NoEnvironment />}


            {lightingPreset === 'studio' && <StudioLight bBox={bboxScene.current} />}
            {["daylight", "nightlight"].includes(lightingPreset) && <DynamicLight sceneBox={bboxScene.current} preset={lightingPreset} />}
            {/* {lightingPreset === 'daylight' && <Daylight bBox={bboxScene.current} />}
            {lightingPreset === 'nightlight' && <Nightlight bBox={bboxScene.current} />} */}



            <group visible={lightingPreset !== 'none'}><RoomStandard bBox={bboxScene.current} /></group>


            <Suspense fallback={null}>


                <group ref={sceneObjectsGroupRef}>
                    {items.map((item, index) => lightingPreset == "none" ? (
                        // <MovingObject key={index} model={item.model} position={item.position} minY={item.minY} snaps={item.snaps} maxY={item.maxY} items={item.items} item={item} />
                        <MovingItem key={index} model={item.model} position={item.position} minY={item.minY} snaps={item.snaps} maxY={item.maxY} items={item.items} item={item} />
                    ) : (
                        <MovingItem key={index} model={item.model} position={item.position} minY={item.minY} snaps={item.snaps} maxY={item.maxY} items={item.items} item={item} />
                    ))}
                </group>
            </Suspense>

            {/* {Array.from(dropZoneBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.box.max.x - box.box.min.x, box.box.max.y - box.box.min.y, box.box.max.z - box.box.min.z]} position={[box.box.min.x + (box.box.max.x - box.box.min.x) / 2, box.box.min.y + (box.box.max.y - box.box.min.y) / 2, box.box.min.z + (box.box.max.z - box.box.min.z) / 2]}>
                    <meshBasicMaterial color="green" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(helpersBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" opacity={1} />
                </Box>
            ))} */}
            {/*  

            
            {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}



            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {!movingItemId && <DimensionsHelper labelSize={0.05} items={items} targetRef={sceneObjectsGroupRef} color="black" gap={0.2} />}



            {/* {items.map((parent, index) => parent.items && parent.items.length > 0 ?
                parent.items.map((item, index) => (
                    <MovingObject enableMovement={false} key={index} model={item.model} position={[parent.position[0] + item.position[0], parent.position[1] + item.position[1], parent.position[2] + item.position[2]]} minY={item.minY} snaps={item.snaps} maxY={item.maxY} />
                )) : null)} */}

            {/* <Mensola position={[0, 0, 0]} scale={1} /> */}
            {/* <MovingObject model="spalliera" position={[0, 0, 0]} />
            <MovingObject model="spalliera" position={[1, 0, 0]} />
            <MovingObject model="spalliera-base" position={[1, 0, 0]} />
            <MovingObject model="spalliera-base" position={[2, 0, 0]} />
            <MovingObject model="raccordo60" position={[5, 0, 0]} />
            <MovingObject model="mensola60" position={[.025, .025, .025]} />
            <MovingObject model="mensola60" position={[.025, .112, .025]} /> */}

            {/* <DraggableBox position={[2, 0.5, 0]} /> */}


            {quoteLines.map((line, index) => (
                <DimensionLine key={index} start={line.from} end={line.to} color="red" label={`${Math.round(line.distance * 100)} cm`} labelSize={0.05} />
            ))}
            <OrbitControls
                ref={controlsRef}
                // enabled={!movingObject}
                makeDefault
                enableDamping
                dampingFactor={1}
                zoomSpeed={0.5}
                rotateSpeed={0.8}
                enableRotate={cameraType === "perspective"}
                // enablePan={false}
                minPolarAngle={Math.PI / 4}
                maxPolarAngle={Math.PI / 2}
                minAzimuthAngle={-Math.PI / 6}
                maxAzimuthAngle={Math.PI / 6}
                maxDistance={6}
                minDistance={1.5}
                minZoom={100}
                target={[2, 0, 0]}

                // enableZoom={cameraType === "perspective" && lightingPreset !== "none"}
                mouseButtons={
                    cameraType === "perspective" && lightingPreset !== "none"
                        ? {
                            LEFT: THREE.MOUSE.ROTATE,
                            MIDDLE: THREE.MOUSE.DOLLY,
                            RIGHT: THREE.MOUSE.PAN,
                        }
                        : {
                            // quando rotate è off, il sinistro fa PAN
                            LEFT: THREE.MOUSE.PAN,
                            MIDDLE: THREE.MOUSE.DOLLY,
                            RIGHT: THREE.MOUSE.PAN,
                        }
                }

            />



        </>
    )
}
