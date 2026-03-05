import { ThreeElement, ThreeElements, useLoader } from "@react-three/fiber";
import { memo, useEffect, useState } from "react";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { Item } from "../context/ItemsContext";
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import Piante from "../models/libreria/Piante";
import { Vector3 } from "three";
import { useCustomization } from "../context/CustomizationContext";
import { useGLTF } from '@react-three/drei';

type ItemPropProps = ThreeElements["mesh"] & {
    id: string,

    item: Item,
    color: string,
    scale?: number,
    origin: [number, number, number],
    boundingBox: {
        min: [number, number, number],
        max: [number, number, number]
    },
    model?: string

}

function hashString(id: string): number {
    let hash = 0;

    for (let i = 0; i < id.length; i++) {
        hash = (hash * 31 + id.charCodeAt(i)) | 0; // piccolo hash 32-bit
    }
    return hash;
}

function stringIdTo0to6(id: string): number {
    let hash = hashString(id);
    return Math.abs(hash) % 7; // numero intero tra 0 e 6
}


const ItemProp = (props: ItemPropProps) => {
    const { id, model, scale = .3, item, color, origin, boundingBox = { min: [0, 0, 0], max: [0, 0, 0] } } = props;
    const [propType, setPropType] = useState(0);
    const [position, setPosition] = useState<Vector3 | null>(null);
    // const [model, setModel] = useState(modelProp);
    const loader = new GLTFLoader();

    const propList = ["peluche-foca", "peluche-palla", "peluche-ornitorinco", "peluche-foca", "peluche-palla", "peluche-ornitorinco", "peluche-foca"];


    loader.setMeshoptDecoder(MeshoptDecoder);

    const glb = model ? useGLTF("/assets/models/props/" + model + ".glb") : null;
    GLTFLoader.prototype.setMeshoptDecoder?.(MeshoptDecoder);

    const { lightingPreset } = useCustomization();


    useEffect(() => {
        if (glb && glb.scene) {
            glb.scene.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
        }
    }, [glb]);

    // useEffect(() => {
    //     if (["mensola-base60"].includes(item.model)) {
    //         const m = stringIdTo0to6(id ?? (item.id ? item.id : "default"));
    //         setModel(propList[m]);
    //     }
    //     console.log("ItemProp", { id, item, model });
    // }, [item]);
    useEffect(() => {
        setPropType(stringIdTo0to6(id ?? (item.id ? item.id : "default")));
        if (!position) {
            //  let hash = hashString(item.id);
            const randomPosition = new Vector3(
                boundingBox.min[0] + Math.random() * (boundingBox.max[0] - boundingBox.min[0]),
                boundingBox.min[1] + Math.random() * (boundingBox.max[1] - boundingBox.min[1]),
                boundingBox.min[2] + Math.random() * (boundingBox.max[2] - boundingBox.min[2])
            );
            setPosition(randomPosition);
        }
    }, [item]);

    if (position == null) return null;
    if (lightingPreset == "none") return null;

    if (glb && glb.scene) {
        return <primitive object={glb.scene} position={position} scale={scale} />
    }
    if (["free"].includes(item.model)) {
        return <Piante position={position} scale={scale} plant={propType} />
        // return <Piante position={[0.1, 0.025, 0.2]} scale={.4} plant={propType} />
    }

    return null;

}


export default memo(ItemProp);