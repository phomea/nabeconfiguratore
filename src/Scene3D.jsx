import * as THREE from 'three'

import { AccumulativeShadows, ArcballControls, Box, ContactShadows, Environment, FirstPersonControls, Grid, MapControls, OrbitControls, Plane, RandomizedLight, Sphere, Stage, Torus, useGLTF } from '@react-three/drei'
import { EffectComposer, N8AO, Outline } from '@react-three/postprocessing'
import { Suspense, useEffect, useRef, useState } from 'react'
import { bumpMap, max, roughness } from 'three/tsl'
import { colliderBoxes, helpersBoxes, useItems } from './context/ItemsContext'
import { useFrame, useLoader } from '@react-three/fiber'

import Asta from './models/libreria/pezzi/Asta'
import { BlendFunction } from "postprocessing";
import Daylight from './environments/Daylight'
import { DimensionsHelper } from './components/DimensionHelper'
import { DraggableBox } from './components/DraggableBox'
import DynamicLight from './environments/DynamicLight'
import Effects from './environments/Effects'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import ItemProp from './components/ItemProp'
import ItemPropGroup from './components/ItemPropGroup'
import Libreria from './models/libreria/Libreria'
import Libri from './models/libreria/Libri'
import Mensola from './models/libreria/pezzi/Mensola'
import MovingItem from './components/MovingItem'
import MovingObject from './components/MovingObject'
import Nightlight from './environments/Nightlight'
import NoEnvironment from './environments/NoEnvironment'
import Piante from './models/libreria/Piante'
import RoomStandard from './environments/RoomStandard'
import StillItem from './components/StillItem'
import StudioLight from './environments/StudioLight'
import useCamera from './hooks/useCamera'
import { useCameraContext } from './context/CameraContext'
import { useCustomization } from './context/CustomizationContext'
import { useTexture } from "@react-three/drei";
import { useThree } from '@react-three/fiber'

function RotatingBox() {
    const meshRef = useRef()

    useFrame((state, delta) => {
        meshRef.current.rotation.x += delta
        meshRef.current.rotation.y += delta * 0.5
    })

    return (
        <Box ref={meshRef} args={[1, 1, 1]} position={[-2, 0, 0]}>
            <meshStandardMaterial color="orange" />

        </Box>
    )
}

function BouncingSphere() {
    const meshRef = useRef()

    useFrame((state) => {
        meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.5
    })

    return (
        <Sphere ref={meshRef} args={[0.5, 32, 32]} position={[0, 0, 0]}>
            <meshStandardMaterial color="hotpink" />
        </Sphere>
    )
}

function SpinningTorus() {
    const meshRef = useRef()

    useFrame((state, delta) => {
        meshRef.current.rotation.x += delta * 0.5
        meshRef.current.rotation.z += delta * 0.8
    })

    return (
        <Torus ref={meshRef} args={[0.6, 0.2, 16, 32]} position={[2, 0, 0]}>
            <meshStandardMaterial color="cyan" />
        </Torus>
    )
}

export default function Scene3D() {
    const { cameraType, toggleCamera, Camera } = useCameraContext();

    const { scene, camera } = useThree()

    useEffect(() => {
        scene.traverse((obj) => {
            obj.layers.enable(0)
            obj.layers.disable(1) // così siamo sicuri che non finisce nel layer 1
        })
        camera.layers.enable(0)
        camera.layers.enable(1) // la camera deve vedere entrambi i layer

        camera.layers.enable(10) // abilitiamo anche il layer 10, per vedere gli helper
    }, [scene, camera])











    const { lightingPreset, movingObject } = useCustomization();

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
        if (movingItemId) return;
        if (lightingPreset !== "none") return; // se siamo in modalità senza illuminazione, non blocchiamo il target
        const center = bboxScene.current.getCenter(new THREE.Vector3());
        if (!center) return
        const controls = controlsRef.current
        if (!controls) return

        const t = controls.target
        const c = controls.object.position

        // const newx = t.x - bboxScene.current.getCenter(new THREE.Vector3()).x
        // const newy = t.y - bboxScene.current.getCenter(new THREE.Vector3()).y


        let newZ = Math.round(c.z);
        if (Math.round(fixedCamera.current.z) > newZ) {
            newZ = Math.round((c.z + 0.01) * 100) / 100
        } else if (Math.round(fixedCamera.current.z) < newZ) {
            newZ = Math.round((c.z - 0.01) * 100) / 100
        }
        c.set(c.x, c.y, newZ)
        // consenti il pan solo lungo X
        // t.set(c.x / 3 * 2, c.y / 2, t.z)
        t.set(c.x, c.y / 2, t.z)

        console.log(newZ)
        // console.log(fixedCamera.current, fixedCamera.current.sub(new THREE.Vector3()).z, boxSize);
        // t.set(center.x, center.y, fixedTarget.z)

        controls.update()
    })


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

            {!movingItemId && <DimensionsHelper items={items} targetRef={sceneObjectsGroupRef} color="black" gap={0.2} />}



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

                enableZoom={cameraType === "perspective" && lightingPreset !== "none"}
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
