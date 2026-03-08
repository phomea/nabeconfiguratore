import * as THREE from 'three'

import { AccumulativeShadows, ArcballControls, Box, ContactShadows, Environment, FirstPersonControls, Grid, Line, OrbitControls, Plane, RandomizedLight, Sphere, Stage, Torus, useGLTF } from '@react-three/drei'
import { EffectComposer, N8AO, Outline } from '@react-three/postprocessing'
import { Suspense, memo } from 'react'

import Effects from './Effects'
import { IEnvironmentProps } from '../types/IEnvironment'
import PerformanceController from '../components/PerformanceController'

const NoEnvironment = ({ bBox }: IEnvironmentProps) => {
    return (
        <>
            <fog attach="fog" args={['#eeeeee', 14, 70]} />
            <color attach="background" args={['#dddddd']} />
            {/* Soft key from upper-right: this is the only shadow-casting light. */}
            <directionalLight
                position={[8, 10, 6]}
                intensity={4}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-near={0.5}
                shadow-camera-far={50}
                shadow-camera-left={-18}
                shadow-camera-right={18}
                shadow-camera-top={18}
                shadow-camera-bottom={-18}
                shadow-bias={-0.00005}
                shadow-radius={5}
                shadow-normalBias={0.03}
            />
            {/* Broad frontal fill to avoid very dark self-shadow on objects. */}
            <spotLight
                position={[12, 9, 2]}
                angle={Math.PI / 6}
                penumbra={0.7}
                intensity={8}

                // qualità della shadow map
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                // fondamentale per evitare artefatti
                shadow-bias={0.0001}
                shadow-radius={6}
            />
            <directionalLight
                position={[-8, 6, 5]}
                intensity={0.22}
            />
            <directionalLight
                position={[0, 12, -8]}
                intensity={0.12}
            />
            <directionalLight
                position={[-14, 7, -8]}
                intensity={0.35}
                color={"#d9e4ff"}
            />
            <hemisphereLight args={['#f3f3f3', '#bebebe', 0.5]} />
            <ambientLight intensity={0.12} />
            <Suspense fallback={null}>
                <Environment files="/assets/hdr/potsdamer_platz_1k.hdr" environmentIntensity={.14} />
            </Suspense>
            <Plane name='Pavimento' rotation={[-Math.PI / 2, 0, 0]} position={[0, -0, 0]} args={[200, 200]} receiveShadow>

                <meshStandardMaterial
                    color="#d4d4d4"
                    roughness={0.9}
                    metalness={0}
                    emissive={'#ffffff'}
                    emissiveIntensity={0}

                />
            </Plane>
            <Plane name='Parete' rotation={[0, 0, 0]} position={[0, -0, 0]} args={[200, 200]} receiveShadow>

                <meshStandardMaterial
                    color="#ffffff"
                    roughness={0.88}
                    metalness={0}
                    emissive={'#ffffff'}
                    emissiveIntensity={0.05}

                />
            </Plane>
            {/* 
            <EffectComposer multisampling={0} resolutionScale={0.1} >
                <N8AO
                    color="black"
                    aoRadius={0.35}
                    intensity={0.35}
                    distanceFalloff={1.8}
                    halfRes
                    depthAwareUpsampling={false}
                    aoSamples={8}
                    denoiseSamples={1}
                    denoiseRadius={1}
                />
            </EffectComposer> */}

            <Grid position={[0, 0, 0.001]} sectionColor="#79aea3" cellColor={"#888888"} sectionThickness={1} cellThickness={0.5} rotation={[Math.PI / 2, 0, 0]} args={[50, 5]} cellSize={0.1} sectionSize={1} />


            <Line points={[[bBox?.min.x, bBox?.max.y, 0], [bBox?.min.x + 1, bBox?.max.y, 0]]} color="#79aea3" lineWidth={3} />
            {/* <Grid position={[0, 0, 2.5]} sectionColor="#79aea3" cellColor={"#888888"} sectionThickness={2} rotation={[0, 0, 0]} args={[5, 5]} cellSize={0.025} sectionSize={.5} /> */}

        </>
    )
}

export default memo(NoEnvironment);
