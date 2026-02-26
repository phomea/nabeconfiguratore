import { Billboard, Html, Line, OrbitControls, Text } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { use, useEffect, useState } from 'react'

type InfoOverlayProps = {
    target: [number, number, number],
    text?: string,
    open?: boolean,
    children?: any
}
const InfoOverlay = ({ target, text = "", open: openProp = false, children }: InfoOverlayProps) => {
    const { camera } = useThree()

    const [scale, setScale] = useState(1);
    const [open, setOpen] = useState(openProp);

    useEffect(() => {
        setOpen(openProp);
    }, [openProp]);

    useFrame(() => {
        if (!open) return;
        const distance = camera.position.distanceTo({
            x: target[0],
            y: target[1],
            z: target[2],
        });
        // const newScale = 0.1 + distance * 0.01; // Adjust the multiplier as needed
        const newScale = 0.1 + distance * 0.1
        setScale(newScale);
    });



    const targetPos = target;
    const panelBasePos: [number, number, number] = [
        targetPos[0] + .2,
        targetPos[1] + .2,
        targetPos[2],
    ]
    const panelWidth = 2.8 * scale
    const panelHeight = 1.4 * scale

    const cornerOffset: [number, number, number] = [
        panelWidth / 2,
        panelHeight / 2,
        0,
    ]
    const cornerWorldPos: [number, number, number] = [
        panelBasePos[0],
        panelBasePos[1],
        panelBasePos[2],
    ]


    const points: [number, number, number][] = [targetPos, cornerWorldPos]



    useEffect(() => {
        if (!open) return;

        const handleClickOutside = (event: MouseEvent) => {
            // Qui potresti voler controllare se il click è effettivamente fuori dal pannello
            // Ad esempio, potresti usare un ref per il pannello e verificare se event.target è al suo interno
            setOpen(false);
        };

        document.addEventListener('click', handleClickOutside);
        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, [open]);

    return (
        <group>
            <group onClick={(e) => {
                // e.stopPropagation();
                setOpen(!open);
            }}
                onPointerMove={(e) => {
                    e.stopPropagation();
                    document.body.style.cursor = "pointer";
                }}
                onPointerOut={(e) => {
                    e.stopPropagation();
                    document.body.style.cursor = "default";
                }}
                onPointerDown={(e) => {
                    e.stopPropagation();
                }}
            >
                {children ? (
                    <group>
                        {children}
                        <Html position={target} center style={{ pointerEvents: 'none' }}>
                            <div
                                onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
                                onMouseEnter={() => { document.body.style.cursor = "pointer"; }}
                                onMouseLeave={() => { document.body.style.cursor = "default"; }}
                                style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: '50%',
                                    cursor: 'pointer',
                                    pointerEvents: 'auto',
                                }}
                            />
                        </Html>
                    </group>
                ) : (
                    <Billboard position={points[0]} follow={true} lockZ={false} >
                        <mesh receiveShadow={false} castShadow={false} renderOrder={999}>
                            {/* <sphereGeometry args={[0.025, 32, 32]} /> */}
                            <circleGeometry args={[open ? 0.02 : 0.01, 32, 32]} />
                            <meshStandardMaterial color="#000000" emissive={"#79aea3"} emissiveIntensity={1} depthTest={false} depthWrite={false} />
                        </mesh>
                        <mesh receiveShadow={false} castShadow={false} renderOrder={999}>
                            <circleGeometry args={[0.03, 32, 32]} />
                            <meshStandardMaterial color="#79aea3" opacity={open ? 0.8 : 0.2} emissive={"#79aea3"} emissiveIntensity={1} transparent={true} depthTest={false} depthWrite={false} />
                        </mesh>
                    </Billboard>
                )}
            </group>
            {open && (
                <group>
                    <Line
                        points={points}
                        color="#79aea3"
                        lineWidth={2}
                        dashed={true}
                        dashScale={100}
                    />
                    <Billboard position={points[1]} follow={true} lockZ={false}>
                        <Html position={[0, 0, 0]} className='-translate-y-1/2'>
                            <div className='bg-brand p-6 border-8 border-white rounded-2xl w-80 shadow-2xl  '>
                                <p className='text-sm'>{text}</p>
                            </div>
                        </Html>

                        <group position={cornerOffset}  >
                            {/* <group position={[-panelWidth / 2 - panelWidth / 20, -panelHeight / 2 - panelWidth / 20, 0.01]}>
                                <mesh>
                                    <circleGeometry args={[panelWidth / 20, 32]} />
                                    <meshBasicMaterial color="#79aea3" transparent opacity={0.9} depthTest={false} />
                                </mesh>
                            </group>
                            <mesh>
                                <planeGeometry args={[panelWidth, panelHeight]} />
                                <meshBasicMaterial color="#79aea3" transparent opacity={0.9} depthTest={false} />
                            </mesh>
                            <Text
                                fontSize={0.16}
                                color="white"
                                anchorX="center"
                                anchorY="middle"
                                position={[0, 0, 0.01]}
                                maxWidth={2.6}
                                scale={scale}
                            >
                                {text}
                                <meshBasicMaterial color="white" depthTest={false} />
                            </Text> */}
                            {/* <Html position={[0, 0, 0]}>
                                <div className='bg-brand p-4'>
                                    <p>{text}</p>
                                </div>
                            </Html> */}
                        </group>
                    </Billboard>
                </group>
            )}

        </group>
    )
}


export default InfoOverlay;