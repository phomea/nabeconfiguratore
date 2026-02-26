import * as THREE from "three"

import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, Sepia, ToneMapping, Vignette } from "@react-three/postprocessing"
import { useEffect, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"

import { BlendFunction } from "postprocessing"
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


const Effects = () => {
    const { movingObject, lightingPreset } = useCustomization()
    const { camera, gl, scene } = useThree()
    const { lastEdit } = useItems()

    const composer = useRef(null)

    useEffect(() => {
        gl.autoClear = false

    }, [gl])

    useFrame(() => {
        if (!composer.current) return

        // pulisci color+depth
        gl.clear(true, true, true)

        const prevMask = camera.layers.mask

        // PASS 1: scene + AO (layer 0)
        camera.layers.set(0)
        composer.current.render()

        // PASS 2: solo layer 11, senza AO, sopra
        camera.layers.set(11)
        gl.render(scene, camera)

        camera.layers.mask = prevMask
    }, 1)

    return (
        <>
            {/* qui i tuoi ContactShadows ecc. su layer 0 */}

            <EffectComposer ref={composer} multisampling={0}>
                <N8AO
                    color="black"
                    aoRadius={0.3}
                    intensity={3}
                    distanceFalloff={2.5}
                    quality="performance"
                    aoSamples={64}
                />
                <BrightnessContrast brightness={0} contrast={-0.05} />
                <HueSaturation
                    blendFunction={BlendFunction.NORMAL}
                    hue={0}
                    saturation={0}
                />
                <Sepia intensity={0.1} blendFunction={BlendFunction.NORMAL} />
                <Bloom
                    intensity={0.5}
                    luminanceThreshold={0.9}
                    luminanceSmoothing={1}
                />
                <Bloom
                    intensity={lightingPreset == "nightlight" ? 1 : 0.5}
                    luminanceThreshold={0.01}
                    luminanceSmoothing={0.1}
                />
                <ToneMapping />
                <Vignette eskil={false} offset={0.05} darkness={0.7} />
            </EffectComposer>
        </>
    )
}

export default Effects
