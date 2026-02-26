import { ThreeElement, ThreeElements } from "@react-three/fiber";
import { useEffect, useState } from "react";

import { Item } from "../context/ItemsContext";
import ItemProp from "./ItemProp";
import Piante from "../models/libreria/Piante";
import { Vector3 } from "three";
import { useCustomization } from "../context/CustomizationContext";

type ItemPropGroupProps = ThreeElements["mesh"] & {
    id: string,
    item: Item,
    color: string,
    scale?: number,
    origin: [number, number, number],
    numberOfProps?: number,
    boundingBox: {
        min: [number, number, number],
        max: [number, number, number]
    }

}

function hashString(id: string): number {
    let hash = 0;

    for (let i = 0; i < id.length; i++) {
        hash = (hash * 31 + id.charCodeAt(i)) | 0; // piccolo hash 32-bit
    }
    return hash;
}

function stringIdTo0toN(id: string, n: number): number {
    let hash = hashString(id);
    return Math.abs(hash) % n;
}


const ItemPropGroup = (props: ItemPropGroupProps) => {
    const { id, item, scale = 0.3, numberOfProps: propsNumberOfProps } = props;
    const numberOfProps = propsNumberOfProps ?? Math.floor(stringIdTo0toN(id ?? (item.id ? item.id : "default"), 10) + 1);
    return (
        <>
            {new Array(numberOfProps).fill(0).map((_, i) => (
                <ItemProp {...props} id={item.id + "-prop-" + i} scale={scale} />
            ))}
        </>
    );

}


export default ItemPropGroup;