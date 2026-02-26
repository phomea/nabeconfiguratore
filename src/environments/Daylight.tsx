import * as THREE from 'three'

import { Bloom, EffectComposer, GodRays, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ContactShadows, Environment, Plane, useGLTF, useTexture } from '@react-three/drei'
import Effects, { useWindowLightMask } from './Effects'
import { Suspense, memo, useEffect, useRef } from 'react'

import { IEnvironmentProps } from '../types/IEnvironment'

const Daylight = ({ bBox }: IEnvironmentProps) => {


    // useEffect(() => {
    //     omino.traverse((child) => {
    //         if (child.isMesh) {
    //             child.layers.set(11)
    //             child.material = new THREE.MeshBasicMaterial({
    //                 color: 0xaaaaaa,
    //                 side: THREE.DoubleSide
    //             })
    //             child.castShadow = false
    //             child.receiveShadow = false

    //             child.userData.contributeToAO = false

    //         }
    //     })
    // }, [omino])

    const sceneBox = bBox;
    const windowMask = useWindowLightMask({
        width: 512,
        height: 1024,
        border: 60,
        gap: 50,
    })
    const targetRef = useRef<THREE.Object3D>(null)
    return (
        <>
            <spotLight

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
            {/* <directionalLight
                position={[20, 15, -10]}
                intensity={.2}
            /> */}
            {/* <ambientLight intensity={.3} /> */}

            <hemisphereLight
                args={["#dfe9ff", "#ffe6cc", .1]}
            />
            {/* <ambientLight intensity={0.05} /> */}
            <Environment preset="apartment" background={false} environmentIntensity={0.1} />
            <Effects />



            {/* <Libri position={[0, 0, 0]} scale={1} /> */}
        </>
    )
}

export default memo(Daylight);



