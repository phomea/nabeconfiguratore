import * as THREE from 'three';

import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, FXAA, Outline } from '@react-three/postprocessing';
import { OrbitControls, Stats, useGLTF } from '@react-three/drei';
// OutlineScene.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

type Params = {
    rotate: boolean;
    onSelectionChange: (objects: THREE.Object3D[]) => void;
};

function SceneContent({ rotate, onSelectionChange }: Params) {
    const groupRef = useRef<THREE.Group>(null);
    const { camera, size } = useThree();

    // Carico il modello GLTF
    const { scene: tree } = useGLTF('/assets/libreria.glb');

    useEffect(() => {
        tree.traverse((child: THREE.Object3D) => {
            if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                mesh.geometry.center();
                mesh.geometry.computeBoundingSphere();

                const radius = mesh.geometry.boundingSphere?.radius ?? 1;
                const scale = 0.2 * radius;

                const material = new THREE.MeshPhongMaterial({
                    color: 0xffffff,
                    specular: 0x111111,
                    shininess: 5,
                });
                mesh.material = material;
                mesh.castShadow = true;
                mesh.receiveShadow = true;

                tree.position.y = 1;
                tree.scale.divideScalar(scale);
            }
        });

        // Abilita il raycast su tutte le mesh del modello
        tree.traverse((child: THREE.Object3D) => {
            if ((child as THREE.Mesh).isMesh) {
                (child as any).onClick = (e: ThreeEvent<MouseEvent>) => {
                    e.stopPropagation();
                    onSelectionChange([e.object]);
                };
            }
        });
    }, [tree, onSelectionChange]);

    // texture di pattern per Outline (opzionale)
    // const patternTexture = useTexture('textures/tri_pattern.jpg');
    // useEffect(() => {
    //     patternTexture.wrapS = THREE.RepeatWrapping;
    //     patternTexture.wrapT = THREE.RepeatWrapping;
    // }, [patternTexture]);

    // Sfera di base
    const spheres = useMemo(() => {
        const res: { position: [number, number, number]; scale: number; color: string }[] = [];
        for (let i = 0; i < 20; i++) {
            res.push({
                position: [
                    Math.random() * 4 - 2,
                    Math.random() * 4 - 2,
                    Math.random() * 4 - 2,
                ],
                scale: Math.random() * 0.3 + 0.1,
                color: new THREE.Color().setHSL(Math.random(), 1, 0.3).getStyle(),
            });
        }
        return res;
    }, []);

    // Rotazione come nel demo (parametro rotate)
    useFrame(({ clock }) => {
        if (rotate && groupRef.current) {
            const t = clock.getElapsedTime();
            groupRef.current.rotation.y = t * 0.1;
        }
    });

    return (
        <group ref={groupRef}>
            {/* luci */}
            <ambientLight intensity={0.6} color={0xaaaaaa} />
            <directionalLight
                intensity={2}
                color={0xddffdd}
                position={[5, 5, 5]}
                castShadow
                shadow-mapSize-width={1024}
                shadow-mapSize-height={1024}
            />

            {/* modello tree */}
            <primitive
                object={tree}
                onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                    e.stopPropagation();
                    onSelectionChange([e.object]);
                }}
                onPointerOut={() => onSelectionChange([])}
            />

            {/* sfere */}
            {spheres.map((s, i) => (
                <mesh
                    key={i}
                    position={s.position}
                    scale={s.scale}
                    castShadow
                    receiveShadow
                    onPointerOver={(e) => {
                        e.stopPropagation();
                        onSelectionChange([e.object]);
                    }}
                    onPointerOut={() => onSelectionChange([])}
                >
                    <sphereGeometry args={[3, 48, 24]} />
                    <meshLambertMaterial color={s.color} />
                </mesh>
            ))}

            {/* pavimento */}
            <mesh
                rotation={[-Math.PI * 0.5, 0, 0]}
                position={[0, -1.5, 0]}
                receiveShadow
                onPointerOver={(e) => {
                    e.stopPropagation();
                    onSelectionChange([e.object]);
                }}
                onPointerOut={() => onSelectionChange([])}
            >
                <planeGeometry args={[12, 12]} />
                <meshLambertMaterial side={THREE.DoubleSide} />
            </mesh>

            {/* toro */}
            <mesh
                position={[0, 0, -4]}
                castShadow
                receiveShadow
                onPointerOver={(e) => {
                    e.stopPropagation();
                    onSelectionChange([e.object]);
                }}
                onPointerOut={() => onSelectionChange([])}
            >
                <torusGeometry args={[1, 0.3, 16, 100]} />
                <meshPhongMaterial color={0xffaaff} />
            </mesh>
        </group>
    );
}

export function OutlineApp() {
    const [rotate, setRotate] = useState(false);
    const [selected, setSelected] = useState<THREE.Object3D[]>([]);

    console.log('Selected objects:', selected.length);

    return (
        <div style={{ width: '100vw', height: '100vh', background: '#000' }}>
            {/* piccolo pannello UI React al posto di lil-gui */}
            <div
                style={{
                    position: 'absolute',
                    zIndex: 10,
                    left: 10,
                    top: 10,
                    padding: '8px 12px',
                    background: 'rgba(0,0,0,0.5)',
                    color: '#fff',
                    fontFamily: 'sans-serif',
                    fontSize: 12,
                }}
            >
                <label>
                    <input
                        type="checkbox"
                        checked={rotate}
                        onChange={(e) => setRotate(e.target.checked)}
                    />{' '}
                    rotate
                </label>
            </div>

            <Canvas
                shadows
                camera={{ fov: 45, position: [0, 0, 8], near: 0.1, far: 100 }}
            >
                <OrbitControls
                    minDistance={5}
                    maxDistance={20}
                    enablePan={false}
                    enableDamping
                    dampingFactor={0.05}
                />
                <Stats />
                <SceneContent rotate={rotate} onSelectionChange={setSelected} />

                <EffectComposer autoClear={false}>
                    <Outline
                        selection={selected}
                        selectionLayer={10}
                        blendFunction={0}
                        edgeStrength={2.5}
                        pulseSpeed={0.0}
                        visibleEdgeColor={0xff0000}
                        hiddenEdgeColor={0x22090a}
                        width={500}
                        height={500}
                        kernelSize={3}
                        blur={false}
                        xRay={true}
                    />
                </EffectComposer>
            </Canvas>
        </div>
    );
}
