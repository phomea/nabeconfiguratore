import * as THREE from 'three'

import { Billboard, Line, Text } from '@react-three/drei'

import { useMemo } from 'react'

type Props = {
    start: THREE.Vector3 | [number, number, number]
    end: THREE.Vector3 | [number, number, number]
    label?: string
    tickSize?: number
    color?: string
}

export function MeasurementLine({
    start,
    end,
    label,
    tickSize = 0.05,
    color = 'black',
}: Props) {
    const { s, e, mid, distance, tick1, tick2 } = useMemo(() => {
        const s = Array.isArray(start) ? new THREE.Vector3(...start) : start.clone()
        const e = Array.isArray(end) ? new THREE.Vector3(...end) : end.clone()

        const mid = s.clone().add(e).multiplyScalar(0.5)
        const distance = s.distanceTo(e)

        const dir = e.clone().sub(s).normalize()
        const up =
            Math.abs(dir.y) > 0.9
                ? new THREE.Vector3(1, 0, 0)
                : new THREE.Vector3(0, 1, 0)

        const ortho = new THREE.Vector3()
            .crossVectors(dir, up)
            .normalize()
            .multiplyScalar(tickSize)

        const tick1 = {
            a: s.clone().add(ortho),
            b: s.clone().sub(ortho),
        }
        const tick2 = {
            a: e.clone().add(ortho),
            b: e.clone().sub(ortho),
        }

        return { s, e, mid, distance, tick1, tick2 }
    }, [start, end, tickSize])

    const text = label ?? distance.toFixed(2)

    return (
        <group>
            <Line points={[s.toArray(), e.toArray()]} color={"#555555"} lineWidth={2} />

            <Line
                points={[tick1.a.toArray(), tick1.b.toArray()]}
                color={"#555555"}
                lineWidth={2}
            />
            <Line
                points={[tick2.a.toArray(), tick2.b.toArray()]}
                color={"#555555"}
                lineWidth={2}
            />

            {/* Billboard fa ruotare il contenuto verso la camera */}
            <Billboard position={mid} follow={true}>
                <Text
                    fontSize={0.2}
                    color={color}
                    anchorX="center"
                    anchorY="middle"
                    depthOffset={1}
                    outlineWidth={0.003}
                    outlineColor="white"
                > <meshBasicMaterial depthTest={false} depthWrite={false} />

                    {text}
                </Text>
            </Billboard>
        </group>
    )
}
