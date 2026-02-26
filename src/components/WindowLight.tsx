import * as THREE from 'three'

// WindowLight.jsx
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'

export function WindowLight() {
    const volumeRef = useRef()

    // leggera animazione per dare "vita" alla luce
    useFrame((state) => {
        if (!volumeRef.current) return
        const t = state.clock.getElapsedTime()
        volumeRef.current.material.opacity = 0.35 + Math.sin(t * 0.3) * 0.05
    })

    return (
        <>
            {/* Direzionale che simula il sole */}
            <directionalLight
                castShadow
                position={[5, 10, -5]} // direzione della finestra verso l'interno
                intensity={1.2}
                color="#fff7e0"
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
            />
            {/* Ambient leggero per non avere zone completamente nere */}
            <ambientLight intensity={0.15} color="#ffffff" />

            {/* Volume di luce della finestra */}
            <mesh
                ref={volumeRef}
                position={[0, 3, -2]} // spostalo per farlo partire dalla finestra
                rotation={[-Math.PI / 4, 0, 0]} // inclinazione del fascio
                renderOrder={1}
            >
                {/* Box stretto e lungo: rettangolo di “aria illuminata” */}
                <boxGeometry args={[1.2, 3, 0.1]} />
                <meshStandardMaterial
                    transparent
                    opacity={0.4}
                    color="#fff6d5"
                    emissive="#fff6d5"
                    emissiveIntensity={0.8}
                    depthWrite={false} // importante per la trasparenza morbida
                />
            </mesh>
        </>
    )
}
