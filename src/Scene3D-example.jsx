import * as THREE from "three"

import {
    Bloom,
    EffectComposer,
    ToneMapping
} from "@react-three/postprocessing"
import {
    ContactShadows,
    Environment,
    OrbitControls,
    PerspectiveCamera
} from "@react-three/drei"
import React, { Suspense } from "react"

import { Canvas } from "@react-three/fiber"

function Lights() {
    return (
        <>
            {/* Soft global fill */}
            <hemisphereLight
                args={["#ffffff", "#e0d4c0", 0.6]}
            />

            {/* Main key light */}
            <directionalLight
                position={[6, 8, 5]}
                intensity={2.8}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                shadow-radius={4}
                shadow-bias={-0.0001}
            />

            {/* Soft rim light */}
            <directionalLight
                position={[-5, 4, -5]}
                intensity={0.6}
                color="#ffffff"
            />
        </>
    )
}

function Room() {
    return (
        <>
            {/* Floor */}
            <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[20, 20]} />
                <meshStandardMaterial color="#e6d3a8" roughness={0.8} />
            </mesh>

            {/* Walls */}
            <mesh position={[0, 5, -10]} receiveShadow>
                <boxGeometry args={[20, 10, 0.2]} />
                <meshStandardMaterial color="#f4efe9" />
            </mesh>

            <mesh position={[-10, 5, 0]} receiveShadow>
                <boxGeometry args={[0.2, 10, 20]} />
                <meshStandardMaterial color="#f4efe9" />
            </mesh>

            {/* Desk object placeholder */}
            <mesh castShadow position={[0, 1, 0]}>
                <boxGeometry args={[2, 0.1, 1]} />
                <meshStandardMaterial color="#d38b3d" roughness={0.7} />
            </mesh>
        </>
    )
}

export default function App() {
    return (
        <Canvas
            shadows
            gl={{
                physicallyCorrectLights: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                outputColorSpace: THREE.SRGBColorSpace,
            }}
            onCreated={({ gl }) => {
                gl.shadowMap.enabled = true
                gl.shadowMap.type = THREE.PCFSoftShadowMap
                gl.toneMappingExposure = 1.1
            }}
            camera={{ position: [8, 6, 8], fov: 40 }}
        >
            <Suspense fallback={null}>

                <PerspectiveCamera makeDefault />

                {/* Soft studio HDR */}
                <Environment preset="studio" background={false} />

                <Lights />
                <Room />

                {/* Soft contact shadows (important for this look) */}
                <ContactShadows
                    position={[0, 0.01, 0]}
                    opacity={0.4}
                    scale={15}
                    blur={2.5}
                    far={5}
                />

                <EffectComposer>
                    <Bloom
                        intensity={0.6}
                        luminanceThreshold={1}
                        luminanceSmoothing={0.1}
                        mipmapBlur
                    />
                    <ToneMapping />
                </EffectComposer>

                <OrbitControls enableDamping />
            </Suspense>
        </Canvas>
    )
}
