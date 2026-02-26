import * as THREE from "three";

import ItemProp from "../components/ItemProp";
import ItemPropGroup from "../components/ItemPropGroup";
import Piante from "../models/libreria/Piante";
import { Plane } from "@react-three/drei";
import { Suspense } from "react";
import { useCustomization } from "../context/CustomizationContext";
import { useTexture } from "@react-three/drei";

const DRAG_THRESHOLD = 5; // pixel

const RoomStandard = ({ bBox }) => {

    const { lightingPreset } = useCustomization();
    const wallTexture = useTexture({
        map: '/assets/textures/wall/beige_wall_001_diff_4k.jpg',
        displacement: '/assets/textures/wall/beige_wall_001_disp_4k.png',
        roughness: '/assets/textures/wall/beige_wall_001_rough_4k.jpg'
    });
    const repeatX = 128;
    const repeatY = 16;
    wallTexture.map.repeat.set(repeatX, repeatY);
    wallTexture.map.wrapS = THREE.RepeatWrapping;
    wallTexture.map.wrapT = THREE.RepeatWrapping;
    wallTexture.displacement.repeat.set(repeatX, repeatY);
    wallTexture.displacement.wrapS = THREE.RepeatWrapping;
    wallTexture.displacement.wrapT = THREE.RepeatWrapping;
    wallTexture.roughness.repeat.set(repeatX, repeatY);
    wallTexture.roughness.wrapS = THREE.RepeatWrapping;
    wallTexture.roughness.wrapT = THREE.RepeatWrapping;


    const woodFloorTexture = useTexture({
        map: '/assets/textures/floor/wood_floor_diff_4k.jpg',
        bumpMap: '/assets/textures/floor/wood_floor_disp_4k.png',
        roughness: '/assets/textures/floor/wood_floor_rough_4k.jpg',

        // roughnessMap: '/assets/textures/floor/wood_floor_rough_4k.exr'
    });

    // const sceneBox = new THREE.Box3(bBox?.min.clone().sub(new THREE.Vector3(1, 0, 0)), bBox?.max.clone().add(new THREE.Vector3(1, 1, 2)));


    const sceneBox = bBox;

    const repeat = sceneBox.getSize(new THREE.Vector3()).x * 1.4;
    woodFloorTexture.map.repeat.set(repeat, repeat);
    woodFloorTexture.map.wrapS = THREE.RepeatWrapping;
    woodFloorTexture.map.wrapT = THREE.RepeatWrapping;
    woodFloorTexture.bumpMap.repeat.set(repeat, repeat);
    woodFloorTexture.bumpMap.wrapS = THREE.RepeatWrapping;
    woodFloorTexture.bumpMap.wrapT = THREE.RepeatWrapping;
    woodFloorTexture.roughness.repeat.set(repeat, repeat);
    woodFloorTexture.roughness.wrapS = THREE.RepeatWrapping;
    woodFloorTexture.roughness.wrapT = THREE.RepeatWrapping;

    return <>

        {lightingPreset !== "studio" && (


            <Suspense fallback={null}>
                <>
                    <group position={[sceneBox.min.x + .2, 0, -0.3]} rotation={[0, 0.4, 0]}>
                        {/* <mesh layers={[11]} scale={.17}>
                            <primitive object={omino} position={[0, 0, 0]} />
                        </mesh> */}
                        <group position={[0.1, 0.2, 1.4]} rotation={[0, -0.5, 0]}>
                            <ItemProp model="sgabello-v2" item={{ id: "sgabello-v2" }} scale={.4} />
                        </group>
                    </group>

                    <group position={[sceneBox.min.x + .8, 0.11, 0.25]} rotation={[0.3, 0.3, Math.PI / 2]}>
                        <ItemProp model="cuscino" item={{ id: "cuscino" }} scale={.4} />
                    </group>

                    <group position={[sceneBox.min.x + 0.2, 0, 0]} rotation={[0, -Math.PI / 18, 0]}  >
                        <ItemPropGroup numberOfProps={3} item={{ id: "library", model: "free" }} color="green" origin={[0, 0, 0]} boundingBox={{ min: [0, 0, 0], max: [.4, 0, .2] }} scale={.8} />
                    </group>

                    <mesh position={sceneBox?.getCenter(new THREE.Vector3())}  >
                        <boxGeometry args={[sceneBox?.getSize(new THREE.Vector3()).x || 1, sceneBox?.getSize(new THREE.Vector3()).y || 1, sceneBox?.getSize(new THREE.Vector3()).z || 1]} />
                        <meshStandardMaterial color="#ffffff" transparent opacity={1} wireframe />
                    </mesh>

                    {/* 
                    <group position={[-.2, .73, 0.15]} rotation={[0, -1, 0]}>
                        <ItemProp model="peluche-foca" item={{ id: "peluche-foca" }} scale={.1} />
                    </group>
                    <group position={[-.25, .515, 0.15]} rotation={[0, -1.5, 0]}>
                        <ItemProp model="peluche-palla" item={{ id: "peluche-palla" }} position={[bBox.min.x - .5, 1, 2]} scale={.1} />
                    </group> */}
                    <group position={[-0.9, 0, 0]}>

                        <group position={[bBox.max.x - .5, .075, .2]} rotation={[0, -2, 0]}>
                            <ItemProp model="peluche-foca" item={{ id: "peluche-foca" }} scale={.3} />
                        </group>

                        <group position={[bBox.max.x - 0.3, .075, .4]} rotation={[0, -1, 0]}>
                            <ItemProp model="peluche-palla" item={{ id: "peluche-palla" }} position={[bBox.min.x - .5, 1, 2]} scale={.25} />
                        </group>
                        <group position={[bBox.max.x - 0.47, .06, .45]} rotation={[1, -.6, 1]}>
                            <ItemProp model="peluche-ornitorinco" item={{ id: "peluche-ornitorinco" }} position={[bBox.min.x - .5, 1, 2]} scale={.2} />
                        </group>
                    </group>

                    <group position={[-1, 0, 0]}>
                        <Piante position={[bBox.max.x + .15, 0, .15]} rotation={[0, -2, 0]} scale={.8} plant={5} />
                        <Piante position={[bBox.max.x + .85, 0, .7]} rotation={[0, -2, 0]} scale={1} plant={1} />

                        <Piante position={[bBox.max.x + .78, 0, .35]} rotation={[0, -2, 0]} scale={1.2} plant={0} />
                        <group position={[bBox.max.x + .5, .25, 0.25]} rotation={[0, -Math.PI / 2 - 0.2, 0]}>
                            <ItemProp model="tv" item={{ id: "tv" }} scale={.5} />
                            <group position={[.7, 0, -.2]} rotation={[0, -2, 0]}>
                                <ItemProp model="poltrona" item={{ id: "poltrona" }} scale={.5} />
                            </group>

                        </group>
                    </group>







                    {/*
                                <group position={[bBox.max.x + 0.5, 0, 0]}>
                                    <Piante position={[-.35, 0, 0.1]} rotation={[0, -Math.PI / 2, 0]} scale={1} plant={0} />
                                    <Piante position={[-.1, 0, .15]} scale={.8} plant={4} />
            
                                    <Piante position={[-0.3, 0, .3]} scale={.5} plant={5} />
                                    <Piante position={[-0.2, 0, .25]} scale={.3} plant={2} />
                                </group> */}
                </>

            </Suspense>
        )}
        {lightingPreset === "studio" ? (
            <group>
                <Plane rotation={[0, 0, 0]} position={sceneBox.getCenter(new THREE.Vector3()).setZ(0)} args={[20, 20]} receiveShadow>
                    <meshStandardMaterial
                        color="#ffdfed"
                        roughness={0.8}

                    />
                </Plane >

                <Plane
                    rotation={[-Math.PI / 2, 0, 0]} position={sceneBox.getCenter(new THREE.Vector3()).setY(0)} args={[20, 20]} receiveShadow>

                    <meshStandardMaterial
                        color="#ffdfed"
                        roughness={10}
                        metalness={0}

                    />
                </Plane>

            </group >
        ) : (


            <group>
                <Plane rotation={[0, 0, 0]} position={sceneBox.getCenter(new THREE.Vector3()).setZ(0)} args={[sceneBox.getSize(new THREE.Vector3()).x, sceneBox.getSize(new THREE.Vector3()).y]} receiveShadow>
                    <meshStandardMaterial
                        color="#ffdfed"
                        roughness={0.8}
                        map={wallTexture.map}
                        bumpMap={wallTexture.displacement}
                        bumpScale={4}
                        roughnessMap={wallTexture.roughness}
                    />
                </Plane >
                <Plane rotation={[0, Math.PI / 2, 0]} position={sceneBox.getCenter(new THREE.Vector3()).setX(sceneBox.min.x)} args={[sceneBox.getSize(new THREE.Vector3()).z, sceneBox.getSize(new THREE.Vector3()).y]} receiveShadow>
                    <meshStandardMaterial
                        color="#ffdfed"
                        roughness={0.8}
                        map={wallTexture.map}
                        bumpMap={wallTexture.displacement}
                        bumpScale={4}
                        roughnessMap={wallTexture.roughness}
                    />
                </Plane>
                <Plane rotation={[0, -Math.PI / 2, 0]} position={sceneBox.getCenter(new THREE.Vector3()).setX(sceneBox.max.x)} args={[sceneBox.getSize(new THREE.Vector3()).z, sceneBox.getSize(new THREE.Vector3()).y]} receiveShadow>
                    <meshStandardMaterial
                        color="#ffdfed"
                        roughness={0.8}
                        map={wallTexture.map}
                        bumpMap={wallTexture.displacement}
                        bumpScale={4}
                        roughnessMap={wallTexture.roughness}
                        emissive={"#ffffff"}
                        emissiveIntensity={.04}
                    />
                </Plane>
                <Plane
                    rotation={[-Math.PI / 2, 0, 0]} position={sceneBox.getCenter(new THREE.Vector3()).setY(0)} args={[sceneBox.getSize(new THREE.Vector3()).x, sceneBox.getSize(new THREE.Vector3()).z]} receiveShadow>

                    <meshStandardMaterial
                        color="#dedede"
                        roughness={10}
                        metalness={0}
                        map={woodFloorTexture.map}

                        roughnessMap={woodFloorTexture.roughness}
                        bumpMap={woodFloorTexture.bumpMap}
                        bumpScale={1}
                    />
                </Plane>

            </group >
        )}
    </>;
}


export default RoomStandard;