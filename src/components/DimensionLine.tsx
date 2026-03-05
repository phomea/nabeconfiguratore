import * as THREE from "three";

import { Billboard, Line, Text } from "@react-three/drei";

// DimensionLine.jsx
import { useMemo } from "react";

export function DimensionLine({
    start,
    end,
    offset = [0, 0, 0],
    color = "black",
    label,
    labelSize = 0.03,
}) {
    const startV = useMemo(() => new THREE.Vector3(...start), [start]);
    const endV = useMemo(() => new THREE.Vector3(...end), [end]);
    const offsetV = useMemo(() => new THREE.Vector3(...offset), [offset]);

    const points = useMemo(() => {
        const s = startV.clone().add(offsetV);
        const e = endV.clone().add(offsetV);
        return [s.toArray(), e.toArray()];
    }, [startV, endV, offsetV]);

    const midPoint = useMemo(() => {
        const m = startV.clone().add(endV).multiplyScalar(0.5).add(offsetV);
        return m;
    }, [startV, endV, offsetV]);


    const maxComponent = Math.max(
        Math.abs(endV.x - startV.x),
        Math.abs(endV.y - startV.y),
        Math.abs(endV.z - startV.z)
    );

    const fontSize = useMemo(() => {
        const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
        const smoothstep = (t: number) => t * t * (3 - 2 * t);

        // Normalizziamo la lunghezza in un range utile e applichiamo una curva dolce.
        const spanNorm = clamp((maxComponent - 0.15) / 1.2, 0, 1);
        const spanCurve = smoothstep(spanNorm);

        // Differenza più contenuta tra quote corte e lunghe.
        const minScale = 0.72;
        const maxScale = 1.18;
        const scale = minScale + (maxScale - minScale) * spanCurve;

        // Etichette lunghe leggermente più piccole, ma senza crolli.
        const chars = label?.length ?? 0;
        const lengthNorm = clamp((chars - 6) / 14, 0, 1);
        const lengthFactor = 1 - lengthNorm * 0.12;

        return labelSize * scale * lengthFactor;
    }, [label, labelSize, maxComponent]);

    return (
        <group>
            {/* linea principale */}
            <Line points={points} color={color} lineWidth={1} />

            {/* testo della misura */}
            {label && (
                <Billboard position={midPoint.toArray()} >
                    <Text
                        // position={midPoint.toArray()}
                        fontSize={fontSize}
                        color={color}
                        anchorX="center"
                        anchorY="middle"
                        outlineColor="white"
                        outlineWidth={0.01}

                    >
                        <meshBasicMaterial color={color} depthTest={false} />
                        {label}
                    </Text>
                </Billboard>
            )}
        </group>
    );
}
