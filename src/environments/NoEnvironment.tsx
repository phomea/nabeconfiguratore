import { ContactShadows, Environment, Grid, Line, Plane } from '@react-three/drei'
import { EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { Suspense, memo, useEffect } from 'react'

import { IEnvironmentProps } from '../types/IEnvironment'
import { PMREMGenerator } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ToneMappingMode } from 'postprocessing'
import { useItems } from '../context/ItemsContext'
import { usePerformanceDebug } from '../context/PerformanceDebugContext'
import { useThree } from '@react-three/fiber'

const ENVIRONMENT_INTENSITY = 0.7;

function GeneratedEnvironment() {
    const gl = useThree((state) => state.gl);
    const scene = useThree((state) => state.scene);

    useEffect(() => {
        const pmrem = new PMREMGenerator(gl);
        const room = new RoomEnvironment();

        const environment = pmrem.fromScene(room, 0.04).texture;
        const previousEnvironment = scene.environment;
        const previousEnvironmentIntensity = scene.environmentIntensity;

        scene.environment = environment;
        scene.environmentIntensity = ENVIRONMENT_INTENSITY;

        return () => {
            scene.environment = previousEnvironment;
            scene.environmentIntensity = previousEnvironmentIntensity;
            environment.dispose();
            room.dispose();
            pmrem.dispose();
        };
    }, [gl, scene]);

    return null;
}


const NoEnvironment = ({ bBox }: IEnvironmentProps) => {
    const { profile: performanceProfile } = usePerformanceDebug()
    const { lastEdit } = useItems();
    return (
        <>
            <fog attach="fog" args={['#fff', 14, 70]} />
            <color attach="background" args={['#fff']} />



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





            {/* <Environment files="/assets/hdr/potsdamer_platz_1k.hdr" environmentIntensity={0.3} /> */}
            <GeneratedEnvironment />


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
                // <EffectComposer multisampling={0} resolutionScale={performanceProfile.ao.resolutionScale}>
                //     <N8AO
                //         color="black"
                //         aoRadius={performanceProfile.ao.radius}
                //         intensity={performanceProfile.ao.intensity}
                //         distanceFalloff={performanceProfile.ao.distanceFalloff}
                //         halfRes={performanceProfile.ao.halfRes}
                //         depthAwareUpsampling={performanceProfile.ao.depthAwareUpsampling}
                //         quality={performanceProfile.ao.quality}
                //         aoSamples={performanceProfile.ao.aoSamples}
                //         denoiseSamples={performanceProfile.ao.denoiseSamples}
                //         denoiseRadius={performanceProfile.ao.denoiseRadius}
                //     />
                // </EffectComposer>

                <EffectComposer multisampling={0} resolutionScale={0.8}>
                    <N8AO
                        halfRes

                        aoSamples={24}
                        denoiseSamples={8}
                        denoiseRadius={16}
                        aoRadius={0.5}
                        distanceFalloff={.3}

                        intensity={5}
                        color="#0d0d0d"
                    />
                    <ToneMapping />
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
