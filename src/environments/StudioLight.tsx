import * as THREE from 'three'

import { Bloom, EffectComposer, GodRays, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ContactShadows, Environment, Plane, useGLTF, useTexture } from '@react-three/drei'
import Effects, { useWindowLightMask } from './Effects'
import { Suspense, memo, useEffect, useRef } from 'react'

import { IEnvironmentProps } from '../types/IEnvironment'
import { useItems } from '../context/ItemsContext'

const StudioLight = ({ bBox }: IEnvironmentProps) => {
    const sceneBox = bBox;
    const { lastEdit } = useItems();
    const targetRef = useRef<THREE.Object3D>(null)
    return (
        <>

            <ambientLight intensity={0.06} />
            <hemisphereLight args={['#ffffff', '#d1c7bb', 0.28]} />
            <rectAreaLight
                color="#fff3df"
                // intensity={5.2}
                intensity={2}
                width={3.8}
                height={2.4}
                position={[-3.4, 3.1, 3.2]}
                rotation={[-0.78, -0.5, -0.18]}
            />
            <directionalLight
                castShadow
                color="#fff4e4"
                position={[3.2, 4.4, 3.2]}
                intensity={2.25}
                shadow-mapSize={[2048, 2048]}
                shadow-camera-near={0.6}
                shadow-camera-far={10}
                shadow-camera-left={-3.2}
                shadow-camera-right={3.2}
                shadow-camera-top={3}
                shadow-camera-bottom={-3}
                shadow-bias={-0.00025}
                shadow-normalBias={-0.00000001}
                shadow-radius={2}

            />
            <spotLight
                color="#ffffff"
                position={[-3.6, 2.4, -3.2]}
                intensity={0.45}
                angle={0.68}
                penumbra={1}
                distance={8}
            />

            {/* <directionalLight

                position={[sceneBox.max.x + 1.5, 2, 2]}
                castShadow

                shadow-mapSize={[2048, 2048]}
                shadow-bias={0.0001}
                shadow-radius={4}
                target={targetRef?.current ?? undefined}
                angle={0.16}
                penumbra={0.05}
                intensity={1.5}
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
                intensity={10}
                angle={10}
            />

            <object3D
                ref={targetRef}
                position={[sceneBox.getCenter(new THREE.Vector3()).x, 0, 0]}
            />


          


            <ambientLight intensity={0.5} />
            <Suspense fallback={null}>
                <Environment files={"/assets/hdr/studio_small_03_1k.hdr"} background={false} environmentIntensity={.1} />
            </Suspense>
          

            <ContactShadows

                key={lastEdit}
                position={[0, 0.001, 0]}
                opacity={0.3}
                scale={4}
                blur={40}
                far={10}
                resolution={512}
                color="#000000"
                frames={Infinity}
            /> */}

            {/* <Libri position={[0, 0, 0]} scale={1} /> */}
        </>
    )
}

export default memo(StudioLight);



