import * as THREE from "three";

// DimensionsHelper.jsx
import { useEffect, useState } from "react";

import { DimensionLine } from "./DimensionLine";

export function DimensionsHelper({ targetRef, color = "black", gap = 0.2, items = [], labelSize = 0.03 }) {
    const [bbox, setBbox] = useState(null);


    useEffect(() => {


        if (!targetRef.current) {
            setBbox(null);
            return;
        }

        const box = new THREE.Box3().setFromObject(targetRef.current);

        // se il group è vuoto, non c'è bbox -> niente quote
        if (box.isEmpty()) {
            setBbox(null);
            return;
        }

        const size = new THREE.Vector3();
        box.getSize(size);

        if (
            Number.isNaN(size.x) ||
            Number.isNaN(size.y) ||
            Number.isNaN(size.z) ||
            size.lengthSq() === 0
        ) {
            setBbox(null);
            return;
        }

        setBbox(box);
    }, [targetRef, items]);

    if (!bbox) return null;

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bbox.getSize(size);
    bbox.getCenter(center);

    const { x: w, y: h, z: d } = size;
    const halfW = w / 2;
    const halfH = h / 2;
    const halfD = d / 2;

    // piccolo helper per formattare (es. cm)
    const format = (value) => `${(value * 100).toFixed(0)} cm`;

    return (
        <group>
            {/* LARGHEZZA (X) – davanti all’oggetto */}
            <DimensionLine
                start={[center.x - halfW, bbox.min.y, bbox.max.z + gap]}
                end={[center.x + halfW, bbox.min.y, bbox.max.z + gap]}
                color={color}
                label={format(w)}
                labelSize={labelSize}
            />

            {/* PROFONDITÀ (Z) – lato destro */}
            <DimensionLine
                start={[bbox.max.x + gap, bbox.min.y, center.z - halfD]}
                end={[bbox.max.x + gap, bbox.min.y, center.z + halfD]}
                color={color}
                label={format(d)}
                labelSize={labelSize}

            />

            {/* ALTEZZA (Y) – lato sinistro */}
            <DimensionLine
                start={[bbox.min.x - gap, bbox.min.y, center.z]}
                end={[bbox.min.x - gap, bbox.max.y, center.z]}
                color={color}
                label={format(h)}
                labelSize={labelSize}
            />
        </group>
    );
}
