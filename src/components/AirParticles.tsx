import * as THREE from "three"

// AirParticles.jsx
import React, { useMemo, useRef } from "react"

import { extend } from "@react-three/fiber"
import { shaderMaterial } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"

const AirParticleMaterial = shaderMaterial(
    {
        uColor: new THREE.Color("#ffffff"),
        uOpacity: 0.2,
        uSize: 10.0, // in pixel
    },
    // vertex shader
    `
    uniform float uSize;
    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      gl_PointSize = uSize * (300.0 / -mvPosition.z); // sizeAttenuation
    }
  `,
    // fragment shader
    `
    uniform vec3 uColor;
    uniform float uOpacity;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float dist = length(c);
      if (dist > 0.5) discard; // cerchio
      float alpha = (0.5 - dist) * 2.0 * uOpacity; // bordo sfumato
      gl_FragColor = vec4(uColor, alpha);
    }
  `
)

extend({ AirParticleMaterial })


export function AirParticles({
    count = 1000,
    area = 3,          // dimensione del cubo dove girano le particelle
    speed = 0.05,        // velocità movimento
    size = 0.01,        // dimensione particelle
    color = "#ffffff",  // colore particelle
    opacity = 0.05,      // opacità
    pixelSize = 0.02
}) {
    const pointsRef = useRef<THREE.Points>(null)

    // Precalcolo posizioni iniziali e "offset" per il movimento
    const particles = useMemo(() => {
        const positions = new Float32Array(count * 3)
        const offsets = new Float32Array(count)

        for (let i = 0; i < count; i++) {
            const i3 = i * 3
            positions[i3 + 0] = (Math.random() - 0.5) * area
            positions[i3 + 1] = (Math.random() - 0.5) * area
            positions[i3 + 2] = (Math.random() - 0.5) * area
            offsets[i] = Math.random() * 1000
        }

        return { positions, offsets }
    }, [count, area])

    useFrame((state, delta) => {
        const points = pointsRef.current
        if (!points) return

        const positions = points.geometry.attributes.position.array
        const time = state.clock.getElapsedTime()

        for (let i = 0; i < count; i++) {
            const i3 = i * 3
            const offset = particles.offsets[i]

            positions[i3 + 0] += Math.sin(time * 0.1 + offset) * speed * delta * 0.2
            positions[i3 + 1] += Math.cos(time * 0.07 + offset) * speed * delta * 0.2
            positions[i3 + 2] += Math.sin(time * 0.05 + offset) * speed * delta * 0.2

            const limit = area * 0.7
            if (positions[i3 + 0] > limit) positions[i3 + 0] = -limit
            if (positions[i3 + 0] < -limit) positions[i3 + 0] = limit
            if (positions[i3 + 1] > limit) positions[i3 + 1] = -limit
            if (positions[i3 + 1] < -limit) positions[i3 + 1] = limit
            if (positions[i3 + 2] > limit) positions[i3 + 2] = -limit
            if (positions[i3 + 2] < -limit) positions[i3 + 2] = limit
        }

        points.geometry.attributes.position.needsUpdate = true
    })

    useFrame(() => {
        if (pointsRef.current) {
            pointsRef.current.layers.set(11) // layer 11 per il pass AO
        }
    }, 0) // frame 0 per inizializzare subito

    return (
        <points ref={pointsRef} castShadow={false}
            position={[0, 0, 1]} receiveShadow={false}>

            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    // args: [array, itemSize]
                    args={[particles.positions, 3]}
                />
            </bufferGeometry>
            <airParticleMaterial
                uColor={new THREE.Color(color)}
                uOpacity={opacity}
                uSize={pixelSize}
                transparent
                depthWrite={false}
            />

        </points>
    )
}
