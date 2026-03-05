import * as THREE from 'three'

import { AccumulativeShadows, ArcballControls, Box, ContactShadows, Environment, FirstPersonControls, Grid, OrbitControls, Plane, RandomizedLight, Sphere, Stage, Torus, useGLTF } from '@react-three/drei'
import { EffectComposer, N8AO, Outline } from '@react-three/postprocessing'
import { Suspense, memo } from 'react'

import Effects from './Effects'
import PerformanceController from '../components/PerformanceController'

const NoEnvironment = () => {

    return (
        <>
            <fog attach="fog" args={['#eeeeee', 10, 50]} />
            <color attach="background" args={['#dddddd']} />
            <directionalLight
                position={[.1, 50, 0]}
                intensity={1}

                shadow-mapSize={[2048, 2048]}
                shadow-camera-near={0.5}
                shadow-camera-far={50}
                shadow-camera-left={-15}
                shadow-camera-right={15}
                shadow-camera-top={15}
                shadow-camera-bottom={-15}
                shadow-bias={.0000001}
                shadow-radius={40}
                shadow-normalBias={0.02}
            />
            <spotLight
                position={[15, 15, 0]}
                angle={Math.PI / 5}
                penumbra={1}
                intensity={100}

                // qualità della shadow map
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                // fondamentale per evitare artefatti
                shadow-bias={0.0001}
                shadow-radius={10}
            />
            <directionalLight
                position={[10, 4, 0]}
                intensity={.3}
            />
            <directionalLight
                position={[10, 10, 10]}
                intensity={3}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-near={0.5}
                shadow-camera-far={50}
                shadow-camera-left={-15}
                shadow-camera-right={15}
                shadow-camera-top={15}
                shadow-camera-bottom={-15}
                shadow-bias={.0000001}
                shadow-radius={4}
                shadow-normalBias={0.02}
            />
            <directionalLight
                position={[20, 15, -10]}
                intensity={.2}
            />
            <ambientLight intensity={.2} />
            <Suspense fallback={null}>
                <Environment files="/assets/hdr/potsdamer_platz_1k.hdr" environmentIntensity={.1} />
            </Suspense>
            <Plane name='Parete' rotation={[-Math.PI / 2, 0, 0]} position={[0, -0, 0]} args={[200, 200]} receiveShadow>

                <meshStandardMaterial
                    color="#aaa"
                    roughness={0.9}
                    metalness={0}
                    emissive={'#dedede'}
                    emissiveIntensity={0}

                />
            </Plane>
            <Plane name='Pavimento' rotation={[0, 0, 0]} position={[0, -0, 0]} args={[200, 200]} receiveShadow>

                <meshStandardMaterial
                    color="#dedede"
                    roughness={0.9}
                    metalness={0}
                    emissive={'#dedede'}
                    emissiveIntensity={.2}

                />
            </Plane>

            {/* <EffectComposer multisampling={0}>
                <N8AO color="black" aoRadius={.5} intensity={.5} distanceFalloff={2} quality='performance' aoSamples={1} />
            </EffectComposer> */}

            <Grid position={[0, 2.5, 0.001]} sectionColor="#79aea3" cellColor={"#888888"} sectionThickness={2} rotation={[Math.PI / 2, 0, 0]} args={[50, 5]} cellSize={0.025} sectionSize={.5} />

            {/* <Grid position={[0, 0, 2.5]} sectionColor="#79aea3" cellColor={"#888888"} sectionThickness={2} rotation={[0, 0, 0]} args={[5, 5]} cellSize={0.025} sectionSize={.5} /> */}

        </>
    )
}

export default memo(NoEnvironment);