import * as THREE from "three";

import { Base, Geometry, Subtraction } from "@react-three/csg";
import { ThreeEvent, extend, useLoader } from "@react-three/fiber";

import { MODEL_BASE_PATH } from "../../../config/assets";
import { GLTFLoader } from "three/examples/jsm/Addons.js";
import React from "react";
import { useCustomization } from "../../context/CustomizationContext";
import { useTexture } from "@react-three/drei";

interface LibreriaProps {
    onHover: (objects: THREE.Object3D[]) => void;
    position?: [number, number, number];
    scale?: number;
}

const Asta = ({ onHover, ...props }: LibreriaProps) => {
    const gltf = useLoader(GLTFLoader, `${MODEL_BASE_PATH}/asta.glb`);

    React.useEffect(() => {
        gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                const originalMat = mesh.material as THREE.MeshStandardMaterial;

                const mat = new THREE.MeshStandardMaterial({
                    // sostituisci SOLO la base color
                    map: originalMat.map,
                    // mantieni il resto invariato
                    displacementMap: originalMat.displacementMap,
                    displacementScale: originalMat.displacementScale,
                    normalMap: originalMat.normalMap,
                    roughnessMap: originalMat.roughnessMap,
                    metalnessMap: originalMat.metalnessMap,
                    aoMap: originalMat.aoMap,
                    // proprietà scalar
                    // roughness: originalMat.roughness,
                    // metalness: originalMat.metalness,
                    roughness: 0,
                    metalness: 0,
                    color: originalMat.color.clone(),
                });

                mesh.material = mat;

                // const mat = mesh.material as THREE.Material | THREE.Material[];

                // console.log(mat);
                // if (Array.isArray(mat)) {
                //     mat.forEach((m) => {
                //         if ((m as any).transparent) {
                //             (m as any).transparent = false;
                //             (m as any).opacity = 1;
                //             (m as any).clipShadows = 1;
                //             (m as any).roughness = 0;
                //             (m as any).roughnessMap = null;
                //             (m as any).alphaTest = 0; // niente taglio alpha
                //         }
                //     });
                // } else if (mat) {
                //     if ((mat as any).transparent) {
                //         (mat as any).transparent = false;
                //         (mat as any).opacity = 1;
                //         (mat as any).clipShadows = 1;
                //         (mat as any).alphaTest = 0;
                //         (mat as any).roughnessMap = null;
                //         (mat as any).roughness = 0;
                //     }
                // }
                // mesh.material = mat;

                // Salva il materiale standard per l'hover
                // if (!(mesh.userData as any).originalMaterial) {
                //     (mesh.userData as any).originalMaterial = mesh.material;
                // }
            }
        });
    }, [gltf.scene]);



    return (

        <mesh>
            <primitive
                {...props}
                object={gltf.scene}
            />
        </mesh>


    );
}

export default Asta;