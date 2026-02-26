import * as THREE from "three";

import { ThreeEvent, extend, useLoader } from "@react-three/fiber";

import { GLTFLoader } from "three/examples/jsm/Addons.js";
import InfoOverlay from "../../components/InfoOverlay";
import { MeasurementLine } from "../../components/MeasurementLine";
import React from "react";
import { useCustomization } from "../../context/CustomizationContext";
import { useTexture } from "@react-three/drei";

interface LibreriaProps {
    onHover: (objects: THREE.Object3D[]) => void;
    position?: [number, number, number];
    scale?: number;
}

const Libreria = ({ onHover, ...props }: LibreriaProps) => {
    const [hovered, setHovered] = React.useState(false);
    const small = useLoader(GLTFLoader, "/assets/libreria.glb");
    const medium = useLoader(GLTFLoader, "/assets/medium.glb");
    const large = useLoader(GLTFLoader, "/assets/large.glb");

    const availableLibraries = {
        small,
        medium,
        large,
    };
    const { selectedLibrary, setSelectedLibrary, showQuotes, color } = useCustomization();


    const gltf = selectedLibrary && availableLibraries[selectedLibrary] ? availableLibraries[selectedLibrary] : medium;


    const woodTexture = useTexture({
        map: '/assets/textures/Wood_032_basecolor.png',
        displacementMap: '/assets/textures/Wood_032_height.png',
        normalMap: '/assets/textures/Wood_032_normal.png',
        roughnessMap: '/assets/textures/Wood_032_roughness.png',
        aoMap: '/assets/textures/Wood_032_ambientOcclusion.png',
    })




    const t = color === "wood" ? woodTexture : woodTexture;
    const repeat = 8;

    t.map.repeat.set(repeat, repeat);
    t.map.wrapS = THREE.RepeatWrapping;
    t.map.wrapT = THREE.RepeatWrapping;

    t.displacementMap.repeat.set(repeat, repeat);
    t.displacementMap.wrapS = THREE.RepeatWrapping;
    t.displacementMap.wrapT = THREE.RepeatWrapping;

    t.normalMap.repeat.set(repeat, repeat);
    t.normalMap.wrapS = THREE.RepeatWrapping;
    t.normalMap.wrapT = THREE.RepeatWrapping;

    t.roughnessMap.repeat.set(repeat, repeat);
    t.roughnessMap.wrapS = THREE.RepeatWrapping;
    t.roughnessMap.wrapT = THREE.RepeatWrapping;

    t.aoMap.repeat.set(repeat, repeat);
    t.aoMap.wrapS = THREE.RepeatWrapping;
    t.aoMap.wrapT = THREE.RepeatWrapping;

    // Abilita ombre al caricamento e assicura materiali standard
    React.useEffect(() => {
        gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                // Assicura che sia MeshStandardMaterial e resetta emissive
                if (mesh.material instanceof THREE.MeshStandardMaterial) {
                    mesh.material.emissive = new THREE.Color(0x000000);
                    mesh.material.emissiveIntensity = 0;
                    mesh.material.needsUpdate = true;
                    mesh.material.roughness = 1;
                    mesh.material.metalness = 0.2;
                    mesh.material.map = t.map;

                    // mesh.material.displacementMap = t.displacementMap;
                    mesh.material.normalMap = t.normalMap;
                    // mesh.material.roughnessMap = t.roughnessMap;
                    mesh.material.aoMap = t.aoMap;
                    mesh.material.aoMapIntensity = 3;

                } else {
                    // Converti altri tipi di materiali preservando aoMap
                    const oldMaterial = mesh.material as THREE.Material;
                    const newMaterial = new THREE.MeshStandardMaterial({
                        color: (oldMaterial as any).color || 0xffffff,
                        // map: (oldMaterial as any).map,
                        aoMap: (oldMaterial as any).aoMap,
                        aoMapIntensity: (oldMaterial as any).aoMap ? 1.5 : 0,
                        map: t.map,
                        displacementMap: t.displacementMap,
                        normalMap: t.normalMap,
                        roughnessMap: t.roughnessMap,
                        roughness: 0.7,
                        metalness: 0.1,
                        emissive: 0x000000,
                        emissiveIntensity: 0
                    });

                    mesh.material = newMaterial;

                }

                // Salva il materiale standard per l'hover
                if (!(mesh.userData as any).originalMaterial) {
                    (mesh.userData as any).originalMaterial = mesh.material;
                }
            }
        });
    }, [gltf.scene]);

    // Gestisce l'effetto hover
    React.useEffect(() => {
        gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                if (hovered) {
                    // Creo un materiale con emissive per l'hover
                    const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
                    mat.emissive = new THREE.Color(0xffffff);
                    mat.emissiveIntensity = 0.2;
                    mesh.material = mat;
                } else {
                    // Ripristino il materiale originale
                    if ((mesh.userData as any).originalMaterial) {
                        mesh.material = (mesh.userData as any).originalMaterial;
                    }
                }
            }
        });

    }, [hovered, gltf.scene]);

    return (
        <>

            <InfoOverlay
                target={[0, 3, 0]}
                text="Libreria evolutiva Nabè: design modulare che cresce con il tuo bambino, adattandosi a ogni fase della crescita."
            />

            <primitive
                key={selectedLibrary}
                {...props}
                object={gltf.scene}
            // onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            //     e.stopPropagation();
            //     setHovered(true);
            //     onHover([e.object]);
            // }}
            // onPointerOut={() => {
            //     setHovered(false);
            //     onHover([]);
            // }}

            // onClick={(e: ThreeEvent<MouseEvent>) => {
            //     if (selectedLibrary === "large") {
            //         setSelectedLibrary("small");
            //         return;
            //     }
            //     if (selectedLibrary === "medium") {
            //         setSelectedLibrary("large");
            //         return;
            //     }
            //     if (selectedLibrary === "small") {
            //         setSelectedLibrary("medium");
            //         return;
            //     }

            // }}
            />

            {showQuotes && selectedLibrary === "small" && (
                <>
                    <MeasurementLine
                        start={[-1.09, 3.3, 0]}
                        end={[0, 3.3, 0]}


                        label={`34 cm`}
                    />
                    <MeasurementLine

                        start={[0, 3.1, -1.5]}
                        end={[0, 0, -1.5]}
                        label={`1 m`}
                    />
                    <MeasurementLine

                        start={[.2, 0, -1.38]}
                        end={[.2, 0, 1.34]}

                        label={`86 cm`}
                    /></>
            )}
            {showQuotes && selectedLibrary === "medium" && (
                <>
                    <MeasurementLine
                        start={[-1.09, 6.3, 0]}
                        end={[0, 6.3, 0]}


                        label={`34 cm`}
                    />
                    <MeasurementLine

                        start={[0, 6.08, -1.5]}
                        end={[0, 0, -1.5]}
                        label={`1,80 m`}
                    />
                    <MeasurementLine

                        start={[.2, 0, -1.38]}
                        end={[.2, 0, 1.34]}

                        label={`86 cm`}
                    /></>
            )}
            {showQuotes && selectedLibrary === "large" && (
                <>
                    <MeasurementLine
                        start={[-1.09, 6.3, 0]}
                        end={[0, 6.3, 0]}


                        label={`34 cm`}
                    />
                    <MeasurementLine

                        start={[0, 6.08, -1.5]}
                        end={[0, 0, -1.5]}
                        label={`1,80 m`}
                    />
                    <MeasurementLine

                        start={[.2, 0, -1.38]}
                        end={[.2, 0, 1.34]}

                        label={`86 cm`}
                    />
                    <MeasurementLine
                        start={[1, 0, -1.38]}
                        end={[1, 0, 3.8]}
                        label={`186 cm`}
                    />

                </>
            )}




        </>
    );
}

export default Libreria;