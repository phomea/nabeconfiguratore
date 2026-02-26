import * as THREE from "three"

import { Bloom, BrightnessContrast, ChromaticAberration, DepthOfField, DotScreen, EffectComposer, HueSaturation, LensFlare, N8AO, SMAA, Scanline, Sepia, ToneMapping, Vignette } from "@react-three/postprocessing"
import { useEffect, useRef, useState } from "react"
import { useFrame, useThree } from "@react-three/fiber"

import { BlendFunction } from "postprocessing"
import { Circle } from "@react-three/drei"
import { ContactShadows } from "@react-three/drei"
import { Mesh } from "three"
import { forwardRef } from "react"
import { useCustomization } from "../context/CustomizationContext"
import { useItems } from "../context/ItemsContext"
import { useMemo } from "react"

export function useWindowLightMask({
    width = 512,
    height = 1024,
    border = 40,
    gap = 40,
} = {}) {
    return useMemo(() => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')

        // Sfondo nero = buio
        ctx.fillStyle = 'black'
        ctx.fillRect(0, 0, width, height)

        // Calcolo dei rettangoli della finestra (4 vetri)
        const totalW = width - border * 2
        const totalH = height - border * 2
        const paneW = (totalW - gap) / 2
        const paneH = (totalH - gap) / 2

        ctx.fillStyle = 'white' // bianco = passa la luce

        // Top-left
        ctx.fillRect(border, border, paneW, paneH)
        // Top-right
        ctx.fillRect(border + paneW + gap, border, paneW, paneH)
        // Bottom-left
        ctx.fillRect(border, border + paneH + gap, paneW, paneH)
        // Bottom-right
        ctx.fillRect(border + paneW + gap, border + paneH + gap, paneW, paneH)

        const texture = new THREE.CanvasTexture(canvas)
        texture.wrapS = THREE.ClampToEdgeWrapping
        texture.wrapT = THREE.ClampToEdgeWrapping
        texture.needsUpdate = true

        return texture
    }, [width, height, border, gap])
}

export const WindowEmitter = forwardRef(function WindowEmitter(props, ref) {
    return (
        <mesh ref={ref} {...props}>
            <boxGeometry args={[0.4, 1, .1]} />
            <meshStandardMaterial
                opacity={0.001}
                transparent
                emissive={"#ffffff"}
                emissiveIntensity={100}
                color="#ffffff" // bianco puro, così bloom e godrays lo “agganciano” bene
            />
        </mesh>
    )
})

function WindowLightMasked() {
    // Texture bianco/nero: bianco = luce, nero = buio
    // Metti il file, ad esempio, in /public/textures/window_light_mask.png
    const alpha = useWindowLightMask({
        width: 512,
        height: 1024,
        border: 60, // gioca con questi valori per cambiare il look
        gap: 50,
    })

    const lightMeshRef = useRef()

    return (
        <>
            {/* Direzionale (sole) */}
            <directionalLight
                castShadow
                position={[5, 10, -5]}
                intensity={1.4}
                color="#fff7dd"
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
            />
            <ambientLight intensity={0.15} color="#ffffff" />

            {/* Volume di luce: piano con maschera */}
            <mesh
                ref={lightMeshRef}
                position={[0, 2.5, -1.5]}      // sposta il fascio nella stanza
                rotation={[-Math.PI / 4, 0, 0]} // inclina il fascio
                renderOrder={1}
            >
                <planeGeometry args={[2, 4]} />
                <meshStandardMaterial
                    transparent
                    color="#fff6d5"
                    emissive="#fff6d5"
                    emissiveIntensity={1.5}
                    alphaMap={alpha}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                />
            </mesh>
        </>
    )
}




const Sun = forwardRef(function Sun(props, forwardRef) {


    const sunColor = "#FF0000";
    return (
        <Circle args={[.3]} ref={forwardRef} rotation={[0, -Math.PI / 2, 0]} position={[1, 0, 3]} {...props}>
            <meshBasicMaterial color={sunColor} />
        </Circle>
    )
})



const Effects = () => {
    const { movingObject, lightingPreset } = useCustomization()
    const { camera, gl, size, scene } = useThree()
    // const [composer] = useState(() => new EffectComposer(gl))
    const { lastEdit } = useItems()
    const composer = useRef<EffectComposer>(null);

    useFrame(() => {
        if (composer.current) {
            // disabilita il layer 11 per il pass AO
            camera.layers.disable(11)
            composer.current.render()
            // riabilita il layer 11 per il resto della scena
            camera.layers.enable(11)
        }
    }, 1)
    // useEffect(() => {
    //     composer.setSize(size.width, size.height)
    // }, [composer, size])

    // useFrame(() => {
    //     // disabilita il layer 11 per il pass AO
    //     camera.layers.disable(11)
    //     composer.render()
    //     // riabilita il layer 11 per il resto della scena
    //     camera.layers.enable(11)
    // }, 1)




    return (
        <>


            <ContactShadows
                layers={[0]}
                key={lastEdit}
                position={[0, 0.001, 0]}
                opacity={0.3}
                scale={4}
                blur={1}
                far={10}
                resolution={512}
                color="#000000"
                frames={movingObject ? Infinity : 1}
            />


            {/* <WindowEmitter ref={sunRef} position={[0, 1, 1]} rotation={[0, -Math.PI / 2, 0]} /> */}

            {/* <WindowLightMasked /> */}


            <EffectComposer multisampling={0} enabled={false} ref={composer}>
                <N8AO
                    color="black"
                    aoRadius={.3}
                    intensity={lightingPreset === "studio" ? 1 : 1}
                    distanceFalloff={2.5}
                    quality='performance'
                    aoSamples={64}

                />
                {lightingPreset === "studio" ? (
                    <></>
                ) : (
                    <>

                        <BrightnessContrast
                            brightness={0} // brightness. min: -1, max: 1
                            contrast={-.05} // contrast: min -1, max: 1
                        />
                        <HueSaturation
                            blendFunction={BlendFunction.NORMAL} // blend mode
                            hue={0} // hue in radians
                            saturation={0} // saturation in radians
                        />
                        <Sepia
                            intensity={0.1} // sepia intensity
                            blendFunction={BlendFunction.NORMAL} // blend mode
                        />
                        <Bloom
                            intensity={.5}
                            luminanceThreshold={0.9}
                            luminanceSmoothing={1}

                        />
                        <Bloom
                            intensity={lightingPreset === "nightlight" ? 1 : 0.5}
                            luminanceThreshold={0.01}
                            luminanceSmoothing={0.1}
                        />
                        <ToneMapping />

                        {/* {sunRef.current && (
                    <GodRays
                        sun={sunRef.current}
                        samples={60}
                        density={0.2}
                        decay={0.9}
                        weight={4}
                        exposure={2}
                        clampMax={1.0}
                        blendFunction={BlendFunction.ADD}
                    />
                )} */}
                        <Vignette eskil={false} offset={0.05} darkness={0.7} />
                    </>
                )}
            </EffectComposer>

        </>
    )
}

export default Effects;