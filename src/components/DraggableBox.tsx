// DraggableBox.tsx
import * as THREE from 'three'

import { DragControls } from '@react-three/drei'
import { ThreeElements } from '@react-three/fiber'
import { useRef } from 'react'

export function DraggableBox() {
    const matrixRef = useRef(new THREE.Matrix4())
    const meshRef = useRef<THREE.Mesh>(null!)

    return (
        <DragControls
            // se true, muove direttamente il/figli
            autoTransform
            // blocca il drag solo su X e Z (nessun lock → libera, 'y' → solo su Y)
            // per bloccare Y, conviene usare dragLimits e lasciare l'oggetto ad h costante
            axisLock={undefined}
            dragLimits={[
                [-5, 5],   // X min/max
                [0, 0],    // Y fisso a 0
                [-5, 5],   // Z min/max
            ]}
            onDragStart={() => {
                document.body.style.cursor = 'grabbing'
            }}
            onDragEnd={() => {
                document.body.style.cursor = 'default'
            }}
        >
            <mesh ref={meshRef} position={[0, 0.5, 0]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color="orange" />
            </mesh>
        </DragControls>
    )
}
