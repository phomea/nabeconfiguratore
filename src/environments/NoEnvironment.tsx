import { EffectComposer, N8AO } from '@react-three/postprocessing'
import { Environment, Grid, Line, Plane } from '@react-three/drei'
import { Suspense, memo } from 'react'

import { IEnvironmentProps } from '../types/IEnvironment'
import { usePerformanceDebug } from '../context/PerformanceDebugContext'

const NoEnvironment = ({ bBox }: IEnvironmentProps) => {
    const { profile: performanceProfile } = usePerformanceDebug()

    return (
        <>
            <fog attach="fog" args={['#eeeeee', 14, 70]} />
            <color attach="background" args={['#dddddd']} />

            <directionalLight
                position={[8, 10, 6]}
                intensity={4}
                castShadow
                shadow-mapSize={[performanceProfile.shadows.mapSize, performanceProfile.shadows.mapSize]}
                shadow-camera-near={0.5}
                shadow-camera-far={50}
                shadow-camera-left={-18}
                shadow-camera-right={18}
                shadow-camera-top={18}
                shadow-camera-bottom={-18}
                shadow-bias={-0.00005}
                shadow-radius={performanceProfile.shadows.radius}
                shadow-normalBias={performanceProfile.shadows.normalBias}
            />

            <spotLight
                position={[12, 9, 2]}
                angle={Math.PI / 6}
                penumbra={0.7}
                intensity={8}
                shadow-mapSize-width={performanceProfile.shadows.mapSize}
                shadow-mapSize-height={performanceProfile.shadows.mapSize}
                shadow-bias={0.0001}
                shadow-radius={performanceProfile.shadows.radius + 1}
            />

            <directionalLight position={[-8, 6, 5]} intensity={0.22} />
            <directionalLight position={[0, 12, -8]} intensity={0.12} />
            <directionalLight position={[-14, 7, -8]} intensity={0.35} color={'#d9e4ff'} />
            <hemisphereLight args={['#f3f3f3', '#bebebe', 0.5]} />
            <ambientLight intensity={0.12} />

            <Suspense fallback={null}>
                <Environment files="/assets/hdr/potsdamer_platz_1k.hdr" environmentIntensity={0.14} />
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
                position={[0, 0, 0.001]}
                sectionColor="#79aea3"
                cellColor={'#888888'}
                sectionThickness={1}
                cellThickness={0.5}
                rotation={[Math.PI / 2, 0, 0]}
                args={[50, 5]}
                cellSize={0.1}
                sectionSize={1}
            />

            <Line points={[[bBox?.min.x, bBox?.max.y, 0], [bBox?.min.x + 1, bBox?.max.y, 0]]} color="#79aea3" lineWidth={3} />
        </>
    )
}

export default memo(NoEnvironment)
