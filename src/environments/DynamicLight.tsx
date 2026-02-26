import * as THREE from "three"

import Effects, { useWindowLightMask } from "./Effects"
import { Suspense, useEffect } from "react"
import { invalidate, useFrame } from "@react-three/fiber"

import { Environment } from "@react-three/drei"
import { useCustomization } from "../context/CustomizationContext"
import { useGLTF } from "@react-three/drei"
import { useRef } from "react"

const DynamicLight = ({ sceneBox }) => {
    const daylight = {
        spotLight: {
            position: [sceneBox.max.x + 1.5, 2, 2],
            "shadow-radius": 4,
            angle: 0.16,
            penumbra: 0.05,
            intensity: 100,
            distance: 15,
            decay: 2
        },
        spotLight2: {
            position: [sceneBox.max.x, 2, 4],
            penumbra: 1,
            "shadow-radius": 20,
            intensity: 20,
            angle: 10
        },
    }
    const nightlight = {
        spotLight: {
            position: [sceneBox.max.x + 1.5, 2, 2],
            "shadow-radius": 20,
            angle: 0.2,
            penumbra: 1,
            intensity: 150,
            distance: 15,
            decay: 2
        },
        spotLight2: {
            position: [sceneBox.max.x, 2, 4],
            penumbra: 0.5,
            "shadow-radius": 40,
            intensity: 5,
            angle: 10
        },
    }
    const { lightingPreset } = useCustomization();

    const transition = useRef({
        from: daylight,
        to: nightlight,
        progress: 0,
        duration: 2,
        active: false,
        lastTime: 0
    })



    const spot1Ref = useRef<THREE.SpotLight>(null)
    const spot2Ref = useRef<THREE.SpotLight>(null)

    // useEffect(() => {
    //     const targetPosition = [sceneBox.getCenter(new THREE.Vector3()).x, 0, 0]
    //     if (lightingPreset === "daylight") {
    //         if (spot1Ref.current) {
    //             spot1Ref.current.position.set(...daylight.spotLight.position)
    //             spot1Ref.current.angle = daylight.spotLight.angle
    //             spot1Ref.current.penumbra = daylight.spotLight.penumbra
    //             spot1Ref.current.intensity = daylight.spotLight.intensity
    //             spot1Ref.current.distance = daylight.spotLight.distance
    //             spot1Ref.current.decay = daylight.spotLight.decay
    //         }
    //         if (spot2Ref.current) {
    //             spot2Ref.current.position.set(...daylight.spotLight2.position)
    //             spot2Ref.current.angle = daylight.spotLight2.angle
    //             spot2Ref.current.penumbra = daylight.spotLight2.penumbra
    //             spot2Ref.current.intensity = daylight.spotLight2.intensity
    //             spot2Ref.current.distance = daylight.spotLight2.distance
    //             spot2Ref.current.decay = daylight.spotLight2.decay
    //         }
    //     } else if (lightingPreset === "nightlight") {
    //         if (spot1Ref.current) {
    //             spot1Ref.current.position.set(...nightlight.spotLight.position)
    //             spot1Ref.current.angle = nightlight.spotLight.angle
    //             spot1Ref.current.penumbra = nightlight.spotLight.penumbra
    //             spot1Ref.current.intensity = nightlight.spotLight.intensity
    //             spot1Ref.current.distance = nightlight.spotLight.distance
    //             spot1Ref.current.decay = nightlight.spotLight.decay
    //         }
    //         if (spot2Ref.current) {
    //             spot2Ref.current.position.set(...nightlight.spotLight2.position)
    //             spot2Ref.current.angle = nightlight.spotLight2.angle
    //             spot2Ref.current.penumbra = nightlight.spotLight2.penumbra
    //             spot2Ref.current.intensity = nightlight.spotLight2.intensity
    //             spot2Ref.current.distance = nightlight.spotLight2.distance
    //             spot2Ref.current.decay = nightlight.spotLight2.decay
    //         }
    //     }
    // }, [lightingPreset, sceneBox])

    useEffect(() => {
        const targetPosition = [sceneBox.getCenter(new THREE.Vector3()).x, 0, 0]
        if (lightingPreset === "daylight") {
            transition.current = {
                from: nightlight,
                to: daylight,
                progress: 0,
                duration: 1,
                active: true,
                lastTime: performance.now()
            }
        } else if (lightingPreset === "nightlight") {
            transition.current = {
                from: daylight,
                to: nightlight,
                progress: 0,
                duration: 1,
                active: true,
                lastTime: performance.now()
            }
        }
    }, [lightingPreset, sceneBox])
    useFrame(() => {
        const { from, to, progress, duration, active, lastTime } = transition.current
        if (active) {

            const currentTime = performance.now()
            const deltaTime = (currentTime - lastTime) / 1000
            const newProgress = Math.min(progress + deltaTime / duration, 1)

            if (spot1Ref.current && spot2Ref.current) {
                // Interpolate spotLight 1
                spot1Ref.current.position.lerpVectors(new THREE.Vector3(...from.spotLight.position), new THREE.Vector3(...to.spotLight.position), newProgress)
                spot1Ref.current.angle = THREE.MathUtils.lerp(from.spotLight.angle, to.spotLight.angle, newProgress)
                spot1Ref.current.penumbra = THREE.MathUtils.lerp(from.spotLight.penumbra, to.spotLight.penumbra, newProgress)
                spot1Ref.current.intensity = THREE.MathUtils.lerp(from.spotLight.intensity, to.spotLight.intensity, newProgress)
                spot1Ref.current.distance = THREE.MathUtils.lerp(from.spotLight.distance, to.spotLight.distance, newProgress)
                spot1Ref.current.decay = THREE.MathUtils.lerp(from.spotLight.decay, to.spotLight.decay, newProgress)

                // Interpolate spotLight 2
                spot2Ref.current.position.lerpVectors(new THREE.Vector3(...from.spotLight2.position), new THREE.Vector3(...to.spotLight2.position), newProgress)
                spot2Ref.current.angle = THREE.MathUtils.lerp(from.spotLight2.angle, to.spotLight2.angle, newProgress)
                // spot2Ref.current.penumbra = THREE.MathUtils.lerp(from.spotLight2.penumbra, to.spotLight2.penumbra, newProgress)
                spot2Ref.current.intensity = THREE.MathUtils.lerp(from.spotLight2.intensity, to.spotLight2.intensity, newProgress)
            }

            if (newProgress === 1) {
                transition.current.active = false
            } else {
                transition.current.progress = newProgress
                transition.current.lastTime = currentTime
                invalidate()
            }

        }
    })

    const { scene: omino } = useGLTF('/assets/omino.glb')
    useEffect(() => {
        omino.traverse((child) => {
            if (child.isMesh) {
                child.layers.set(11)
                child.material = new THREE.MeshBasicMaterial({
                    color: 0xaaaaaa,
                    side: THREE.DoubleSide
                })
                child.castShadow = false
                child.receiveShadow = false

                child.userData.contributeToAO = false

            }
        })
    }, [omino])

    const windowMask = useWindowLightMask({
        width: 512,
        height: 1024,
        border: 60,
        gap: 50,
    })
    const targetRef = useRef<THREE.Object3D>(null)
    return (<>

        <spotLight
            ref={spot1Ref}
            position={[sceneBox.max.x + 1.5, 2, 2]}
            castShadow
            map={windowMask}
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0001}
            shadow-radius={4}
            target={targetRef?.current ?? undefined}
            angle={0.16}
            penumbra={0.05}
            intensity={100}
            distance={15}
            decay={2}

        />
        <spotLight
            ref={spot2Ref}
            position={[sceneBox.max.x, 2, 4]}
            castShadow
            penumbra={1}
            shadow-mapSize={[1024, 1025]}
            shadow-bias={-0.0001}
            shadow-radius={20}
            target={targetRef?.current ?? undefined}
            intensity={20}
            angle={10}
        />

        <object3D
            ref={targetRef}
            position={[sceneBox.getCenter(new THREE.Vector3()).x, 0, 0]}
        />

        {lightingPreset === "daylight" ? (
            <>
                <Environment files={"/assets/hdr/lebombo_1k.hdr"} background={false} environmentIntensity={0.1} />
                <hemisphereLight
                    args={["#dfe9ff", "#8d7760", .1]}
                />
                <directionalLight
                    position={[-6, 5, -6]}
                    intensity={0.5}
                    color={'#b9d2ff'}
                />
                <directionalLight
                    position={[0, 7, -10]}
                    intensity={0.3}
                    color={'#ffe6cc'}
                />
            </>
        ) : (
            <>
                <hemisphereLight
                    args={["#000055", "#3333cc", 3]}
                />
                <ambientLight intensity={1} color={"#0000aa"} />
                <Suspense fallback={null}>
                    <Environment preset="city" background={false} environmentIntensity={0.1} />
                </Suspense>
            </>
        )}

        {/* <directionalLight
                position={[20, 15, -10]}
                intensity={.2}
            /> */}
        {/* <ambientLight intensity={.3} /> */}


        {/* <ambientLight intensity={0.05} /> */}

        <Effects />

    </>)

}

export default DynamicLight