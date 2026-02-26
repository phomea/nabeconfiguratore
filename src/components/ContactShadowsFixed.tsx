/**
 * ContactShadows con fix per il clear del render target.
 * 
 * Il componente originale di drei non chiama gl.clear() prima di renderizzare
 * nel suo FBO. Quando EffectComposer imposta gl.autoClear = false,
 * le ombre dei frame precedenti non vengono cancellate, causando accumulo.
 * 
 * Questo wrapper forza autoClear = true durante il rendering delle ombre.
 */
import * as React from 'react'
import * as THREE from 'three'

import { HorizontalBlurShader, VerticalBlurShader } from 'three-stdlib'
import { useFrame, useThree } from '@react-three/fiber'

interface ContactShadowsFixedProps {
    scale?: number | [number, number]
    frames?: number
    opacity?: number
    width?: number
    height?: number
    blur?: number
    near?: number
    far?: number
    resolution?: number
    smooth?: boolean
    color?: string
    depthWrite?: boolean
    renderOrder?: number
    position?: [number, number, number]
    [key: string]: any
}

const ContactShadowsFixed = React.forwardRef<THREE.Group, ContactShadowsFixedProps>(({
    scale = 10,
    frames = Infinity,
    opacity = 1,
    width = 1,
    height = 1,
    blur = 1,
    near = 0,
    far = 10,
    resolution = 512,
    smooth = true,
    color = '#000000',
    depthWrite = false,
    renderOrder,
    ...props
}, fref) => {
    const ref = React.useRef<THREE.Group>(null!)
    const scene = useThree(state => state.scene)
    const gl = useThree(state => state.gl)
    const shadowCamera = React.useRef<THREE.OrthographicCamera>(null!)

    const w = width * (Array.isArray(scale) ? scale[0] : scale || 1)
    const h = height * (Array.isArray(scale) ? scale[1] : scale || 1)

    const [renderTarget, planeGeometry, depthMaterial, blurPlane, horizontalBlurMaterial, verticalBlurMaterial, renderTargetBlur] = React.useMemo(() => {
        const renderTarget = new THREE.WebGLRenderTarget(resolution, resolution)
        const renderTargetBlur = new THREE.WebGLRenderTarget(resolution, resolution)
        renderTargetBlur.texture.generateMipmaps = renderTarget.texture.generateMipmaps = false

        const planeGeometry = new THREE.PlaneGeometry(w, h).rotateX(Math.PI / 2)
        const blurPlane = new THREE.Mesh(planeGeometry)

        const depthMaterial = new THREE.MeshDepthMaterial()
        depthMaterial.depthTest = depthMaterial.depthWrite = false
        depthMaterial.onBeforeCompile = (shader) => {
            shader.uniforms = {
                ...shader.uniforms,
                ucolor: { value: new THREE.Color(color) },
            }
            shader.fragmentShader = shader.fragmentShader.replace(
                `void main() {`,
                `uniform vec3 ucolor;
           void main() {
          `
            )
            shader.fragmentShader = shader.fragmentShader.replace(
                'vec4( vec3( 1.0 - fragCoordZ ), opacity );',
                'vec4( ucolor * fragCoordZ * 2.0, ( 1.0 - fragCoordZ ) * 1.0 );'
            )
        }

        const horizontalBlurMaterial = new THREE.ShaderMaterial(HorizontalBlurShader as any)
        const verticalBlurMaterial = new THREE.ShaderMaterial(VerticalBlurShader as any)
        verticalBlurMaterial.depthTest = horizontalBlurMaterial.depthTest = false

        return [renderTarget, planeGeometry, depthMaterial, blurPlane, horizontalBlurMaterial, verticalBlurMaterial, renderTargetBlur]
    }, [resolution, w, h, scale, color])

    const blurShadows = (blurAmount: number) => {
        blurPlane.visible = true

        blurPlane.material = horizontalBlurMaterial
        horizontalBlurMaterial.uniforms.tDiffuse.value = renderTarget.texture
        horizontalBlurMaterial.uniforms.h.value = (blurAmount * 1) / 256
        gl.setRenderTarget(renderTargetBlur)
        gl.render(blurPlane as any, shadowCamera.current)

        blurPlane.material = verticalBlurMaterial
        verticalBlurMaterial.uniforms.tDiffuse.value = renderTargetBlur.texture
        verticalBlurMaterial.uniforms.v.value = (blurAmount * 1) / 256
        gl.setRenderTarget(renderTarget)
        gl.render(blurPlane as any, shadowCamera.current)

        blurPlane.visible = false
    }

    let count = 0

    useFrame(() => {
        if (shadowCamera.current && (frames === Infinity || count < frames)) {
            count++

            const initialBackground = scene.background
            const initialOverrideMaterial = scene.overrideMaterial

            ref.current.visible = false
            scene.background = null
            scene.overrideMaterial = depthMaterial

            // FIX: salva e forza autoClear = true prima del render nel render target,
            // così il buffer viene svuotato e le ombre non si accumulano.
            const prevAutoClear = gl.autoClear
            gl.autoClear = true

            gl.setRenderTarget(renderTarget)
            gl.render(scene, shadowCamera.current)

            // Ripristina autoClear
            gl.autoClear = prevAutoClear

            blurShadows(blur)
            if (smooth) blurShadows(blur * 0.4)

            gl.setRenderTarget(null)

            ref.current.visible = true
            scene.overrideMaterial = initialOverrideMaterial
            scene.background = initialBackground
        }
    })

    React.useImperativeHandle(fref, () => ref.current, [])

    return (
        <group rotation-x={Math.PI / 2} {...props} ref={ref}>
            <mesh
                renderOrder={renderOrder}
                geometry={planeGeometry}
                scale={[1, -1, 1]}
                rotation={[-Math.PI / 2, 0, 0]}
            >
                <meshBasicMaterial
                    transparent
                    map={renderTarget.texture}
                    opacity={opacity}
                    depthWrite={depthWrite}
                />
            </mesh>
            <orthographicCamera
                ref={shadowCamera}
                args={[-w / 2, w / 2, h / 2, -h / 2, near, far]}
            />
        </group>
    )
})

export default ContactShadowsFixed
