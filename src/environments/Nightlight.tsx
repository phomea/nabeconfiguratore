import * as THREE from 'three'

import { Bloom, EffectComposer, GodRays, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ContactShadows, Environment, Plane, useGLTF, useTexture } from '@react-three/drei'
import Effects, { useWindowLightMask } from './Effects'
import { Suspense, memo, useEffect, useRef } from 'react'
import { extend, useThree } from '@react-three/fiber'

import { AirParticles } from '../components/AirParticles'
import { BlendFunction } from 'postprocessing'
import { Circle } from '@react-three/drei'
import ContactShadowsFixed from '../components/ContactShadowsFixed'
import { IEnvironmentProps } from '../types/IEnvironment'
import ItemProp from '../components/ItemProp'
import ItemPropGroup from '../components/ItemPropGroup'
import { Mesh } from 'three'
import Piante from '../models/libreria/Piante'
import RoomStandard from './RoomStandard'
import { WindowLight } from '../components/WindowLight'
import { forwardRef } from 'react'
import { shaderMaterial } from '@react-three/drei'
import { useCustomization } from '../context/CustomizationContext'
import { useItems } from '../context/ItemsContext'
import { useState } from 'react'

const DRAG_THRESHOLD = 5; // pixel

// const FadedEdgeMaterialImpl = shaderMaterial(
//     { color: new THREE.Color('#fff4de') },
//     // VERTEX
//     `
//   varying vec2 vUv;
//   void main() {
//     vUv = uv;
//     gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
//   }
//   `,
//     // FRAGMENT
//     `
//   uniform vec3 color;
//   varying vec2 vUv;

//   void main() {
//     // vUv.x: 0 → bordo sinistro, 1 → bordo destro
//     // vogliamo pieno al centro (≈0.5), trasparente verso 0 e 1

//     // distanza dal centro orizzontale
//     float distFromCenter = abs(vUv.x - 0.5);  // 0 al centro, ~0.5 ai bordi

//     // edgeMask: 0 al centro, 1 ai bordi
//     float edgeMask = smoothstep(0.25, 0.5, distFromCenter);
//     // 0.25 = dove inizia a sfumare, 0.5 = bordo estremo

//     float baseAlpha = 0.9;
//     float alpha = baseAlpha * (1.0 - edgeMask); // centro 0.9, bordi 0
//     alpha = clamp(alpha, 0.0, 1.0);

//     vec3 c = color * 1.3;
//     gl_FragColor = vec4(c, alpha);
//   }
//   `
// );

const FadedEdgeMaterialImpl = shaderMaterial(
    { color: new THREE.Color('#fff4de') },
    // VERTEX
    `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
  `,
    // FRAGMENT (DEBUG)
    `
  uniform vec3 color;
  varying vec3 vPos;

  void main() {
    // radius = il valore che usi in coneGeometry
    float radius = 2.4; // o il tuo radius reale

    // normalizziamo x in [-radius, radius] -> [0,1]
   float nz = clamp((vPos.z / radius) * 0.5 + 0.5, 0.0, 1.0);
gl_FragColor = vec4(vec3(nz), 1.0);
  }
  `
);




extend({ FadedEdgeMaterial: FadedEdgeMaterialImpl });

const Nightlight = ({ bBox }: IEnvironmentProps) => {
    const { movingObject } = useCustomization()
    const { lastEdit, updateSelectedItems } = useItems()
    const { scene: omino } = useGLTF('/assets/omino.glb')


    const scene = useThree((s) => s.scene);
    useEffect(() => {
        omino.traverse((child) => {
            if (child.isMesh) {
                child.layers.set(11)
                child.material = new THREE.MeshBasicMaterial({
                    color: 0xaaaaaa,
                    side: THREE.DoubleSide
                })
                child.castShadow = false
                child.receiveShadow = false

                child.userData.contributeToAO = false

            }
        })
    }, [omino])

    const wallTexture = useTexture({
        map: '/assets/textures/wall/beige_wall_001_diff_4k.webp',
        displacement: '/assets/textures/wall/beige_wall_001_disp_4k.webp',
        roughness: '/assets/textures/wall/beige_wall_001_rough_4k.webp'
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
        map: '/assets/textures/floor/wood_floor_diff_4k.webp',
        bumpMap: '/assets/textures/floor/wood_floor_disp_4k.webp',
        roughness: '/assets/textures/floor/wood_floor_rough_4k.webp',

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

    const pointerDownPos = useRef({ x: 0, y: 0 });






    const windowMask = useWindowLightMask({
        width: 512,
        height: 1024,
        border: 60,
        gap: 50,
    })



    const targetRef = useRef<THREE.Object3D>(null)
    const coneRef = useRef<THREE.Mesh>(null!)

    const angle = 0.16
    const distance = 15
    const radius = Math.tan(angle) * distance


    useEffect(() => {
        if (!coneRef.current || !targetRef.current) return
        coneRef.current.lookAt(targetRef.current.position)
        coneRef.current.rotateX(Math.PI / 2)

    }, [targetRef])


    const [mensole, setMensole] = useState([]);



    useEffect(() => {
        const topMensola = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0));
        if (scene) {

            scene.traverse((obj) => {
                if (obj.isMesh) {
                    if (obj.name === "Mensola Base 60") {
                        const box = new THREE.Box3().setFromObject(obj);
                        if (box.max.y > topMensola.max.y) {
                            topMensola.copy(box);
                        }

                    }
                }

            })
            setMensole([topMensola]);
        }
    }, [scene]);


    return (
        <>
            <fog attach="fog" args={['#9ab5d8', 2, 25]} />
            <color attach="background" args={['#7ea8dc']} />


            <spotLight

                position={[sceneBox.max.x + 1.5, 2, 2]}
                castShadow
                map={windowMask}
                shadow-mapSize={[2048, 2048]}
                shadow-bias={-0.0001}
                shadow-radius={20}
                target={targetRef?.current ?? undefined}
                angle={0.2}
                penumbra={1}
                intensity={150}
                distance={15}
                decay={2}

            />
            <spotLight

                position={[sceneBox.max.x, 2, 4]}
                castShadow
                penumbra={.5}
                shadow-mapSize={[1024, 1025]}
                shadow-bias={-0.0001}
                shadow-radius={40}
                target={targetRef?.current ?? undefined}
                intensity={5}
                angle={10}
            />

            <object3D
                ref={targetRef}
                position={[sceneBox.getCenter(new THREE.Vector3()).x, 0, 0]}
            />
            <hemisphereLight
                args={["#000055", "#3333cc", 3]}
            />
            <ambientLight intensity={1} color={"#0000aa"} />
            <Environment preset="city" background={false} environmentIntensity={0.1} />




            <Effects />







            {/* <Libri position={[0, 0, 0]} scale={1} /> */}
        </>
    )
}

export default memo(Nightlight);



