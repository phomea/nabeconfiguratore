import { ContactShadows, Environment, Grid, Line, Plane } from '@react-three/drei'
import { EffectComposer, N8AO } from '@react-three/postprocessing'
import { Suspense, memo } from 'react'

import { IEnvironmentProps } from '../types/IEnvironment'
import { useItems } from '../context/ItemsContext'
import { usePerformanceDebug } from '../context/PerformanceDebugContext'

const NoEnvironment = ({ bBox }: IEnvironmentProps) => {
    const { profile: performanceProfile } = usePerformanceDebug()
    const { lastEdit } = useItems();
    return (
        <>
            <fog attach="fog" args={['#fff', 14, 70]} />
            <color attach="background" args={['#fff']} />



            <directionalLight
                position={[8, 10, 6]}
                intensity={1}
                castShadow
                shadow-mapSize={[performanceProfile.shadows.mapSize, performanceProfile.shadows.mapSize]}
                shadow-camera-near={0.5}
                shadow-camera-far={50}
                shadow-camera-left={-8}
                shadow-camera-right={8}
                shadow-camera-top={8}
                shadow-camera-bottom={-8}
                shadow-bias={-0.00005}
                shadow-radius={performanceProfile.shadows.radius}
                shadow-normalBias={performanceProfile.shadows.normalBias}
            />


            <spotLight
                position={[0, 9, 5]}
                angle={Math.PI / 6}
                penumbra={1}
                intensity={100}
                castShadow
                shadow-mapSize-width={performanceProfile.shadows.mapSize}
                shadow-mapSize-height={performanceProfile.shadows.mapSize}
                shadow-bias={0.0001}
                shadow-radius={performanceProfile.shadows.radius + 20}
            />

            <directionalLight position={[-8, 6, 5]} intensity={0.22} />
            <directionalLight position={[0, 12, -8]} intensity={0.12} />
            <directionalLight position={[-14, 7, -8]} intensity={0.35} color={'#d9e4ff'} />
            <hemisphereLight args={['#f3f3f3', '#bebebe', 0.5]} />
            <ambientLight intensity={0.12} />


            <Environment files="/assets/hdr/potsdamer_platz_1k.hdr" environmentIntensity={0.3} />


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

            {performanceProfile.ao.enabled && (
                <EffectComposer multisampling={0} resolutionScale={performanceProfile.ao.resolutionScale}>
                    <N8AO
                        color="black"
                        aoRadius={performanceProfile.ao.radius}
                        intensity={performanceProfile.ao.intensity}
                        distanceFalloff={performanceProfile.ao.distanceFalloff}
                        halfRes={performanceProfile.ao.halfRes}
                        depthAwareUpsampling={performanceProfile.ao.depthAwareUpsampling}
                        quality={performanceProfile.ao.quality}
                        aoSamples={performanceProfile.ao.aoSamples}
                        denoiseSamples={performanceProfile.ao.denoiseSamples}
                        denoiseRadius={performanceProfile.ao.denoiseRadius}
                    />
                </EffectComposer>
            )}

            <Grid
                position={[0, 2.5, 0.001]}
                sectionColor="#79aea3"
                cellColor={'#888888'}
                sectionThickness={1}
                cellThickness={0.5}
                rotation={[Math.PI / 2, 0, 0]}
                args={[10, 5]}
                cellSize={0.1}
                sectionSize={1}
            />

            {/* <Line points={[[bBox?.min.x, bBox?.max.y, 0], [bBox?.min.x + 1, bBox?.max.y, 0]]} color="#79aea3" lineWidth={3} /> */}
        </>
    )
}

export default memo(NoEnvironment)
