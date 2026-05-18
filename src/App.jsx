import './App.css'

import * as THREE from 'three'

import {
  ACESFilmicToneMapping,
  Box3,
  BufferAttribute,
  DoubleSide,
  Matrix4,
  MeshStandardMaterial,
  PCFShadowMap,
  PMREMGenerator,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three';
import { Canvas, useThree } from '@react-three/fiber'
import { DPR, TONE_MAPPING_EXPOSURE } from './config/config'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'

import PerformanceStatsCollector from './components/PerformanceStatsCollector'
import { cameraConfig } from './config/camera'
import { colliderBoxes } from './context/ItemsContext'
import { screenshotRef } from './utils/screenshotRef'
import { useCameraContext } from './context/CameraContext'
import { useCustomization } from './context/CustomizationContext'
import { useItems } from './context/ItemsContext'
import { usePerformanceDebug } from './context/PerformanceDebugContext'
import { useTouchInteractionMonitor } from './utils/touchInteraction'

const Scene3D = lazy(() => import('./Scene3D'))


const STUDIO_BACKGROUND = [1.2, 1.2, 1.2];


const SCREENSHOT_SIZE = 2048

function ScreenshotProvider() {
  const get = useThree((s) => s.get)
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const size = useThree((s) => s.size)

  useEffect(() => {
    screenshotRef.current = () => {
      // Compute bounding box using colliderBoxes (same source as Scene3D)
      const box = new THREE.Box3()
      let hasBox = false
      for (const collider of colliderBoxes.values()) {
        if (!hasBox) {
          box.copy(collider)
          hasBox = true
        } else {
          box.union(collider)
        }
      }
      if (!hasBox) return Promise.resolve(null)

      const center = box.getCenter(new THREE.Vector3())
      const bboxSize = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(bboxSize.x, bboxSize.y, bboxSize.z)

      // Save current state
      const controls = get().controls
      const savedPosition = camera.position.clone()
      const savedQuaternion = camera.quaternion.clone()
      const savedAspect = camera.isPerspectiveCamera ? camera.aspect : null
      const savedLeft = camera.left
      const savedRight = camera.right
      const savedTop = camera.top
      const savedBottom = camera.bottom
      const savedControlsTarget = controls?.target?.clone()
      const savedControlsEnabled = controls?.enabled

      // Disable controls so they don't override camera in the render frame
      if (controls) controls.enabled = false

      // Make camera square aspect for centered framing
      if (camera.isPerspectiveCamera) {
        camera.aspect = 1
        const fov = camera.fov * (Math.PI / 180)
        const dist = (maxDim / 2) / Math.tan(fov / 2) * 2.0
        camera.position.set(center.x, center.y + maxDim * 0.15, center.z + dist)
        camera.lookAt(center)
        camera.updateProjectionMatrix()
      } else {
        const halfSize = maxDim * 1.0
        camera.left = -halfSize
        camera.right = halfSize
        camera.top = halfSize
        camera.bottom = -halfSize
        camera.position.set(center.x, center.y + maxDim * 0.15, center.z + maxDim * 2.5)
        camera.lookAt(center)
        camera.updateProjectionMatrix()
      }

      // Also update controls target so it doesn't fight
      if (controls) {
        controls.target.copy(center)
        controls.update()
      }

      // Resize renderer to square temporarily
      const savedRendererSize = new THREE.Vector2()
      gl.getSize(savedRendererSize)
      gl.setSize(SCREENSHOT_SIZE, SCREENSHOT_SIZE, false)

      // Trigger a full render pass (including EffectComposer, AO, etc.)
      invalidate()

      return new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            // Capture the now-square canvas
            const srcCanvas = gl.domElement
            const offscreen = document.createElement('canvas')
            offscreen.width = SCREENSHOT_SIZE
            offscreen.height = SCREENSHOT_SIZE
            const ctx = offscreen.getContext('2d')
            ctx.drawImage(srcCanvas, 0, 0, srcCanvas.width, srcCanvas.height, 0, 0, SCREENSHOT_SIZE, SCREENSHOT_SIZE)
            const dataUrl = offscreen.toDataURL('image/png')

            // Restore renderer size
            gl.setSize(savedRendererSize.x, savedRendererSize.y, false)

            // Restore camera
            camera.position.copy(savedPosition)
            camera.quaternion.copy(savedQuaternion)
            if (camera.isPerspectiveCamera && savedAspect !== null) {
              camera.aspect = savedAspect
            } else {
              camera.left = savedLeft
              camera.right = savedRight
              camera.top = savedTop
              camera.bottom = savedBottom
            }
            camera.updateProjectionMatrix()

            // Restore controls
            if (controls) {
              controls.enabled = savedControlsEnabled
              if (savedControlsTarget) controls.target.copy(savedControlsTarget)
              controls.update()
            }
            invalidate()

            resolve(dataUrl)
          })
        })
      })
    }

    return () => { screenshotRef.current = null }
  }, [gl, camera, invalidate, get, size])

  return null
}

function InvalidateOnDprChange({ dpr }) {
  const invalidate = useThree((s) => s.invalidate)
  const prevDprRef = useRef(dpr)

  useEffect(() => {
    if (prevDprRef.current !== dpr) {
      prevDprRef.current = dpr
      invalidate()
    }
  }, [dpr, invalidate])

  return null
}

function CameraManager() {
  const { cameraType } = useCameraContext()
  const set = useThree((s) => s.set)
  const get = useThree((s) => s.get)
  const size = useThree((s) => s.size)
  const prevTypeRef = useRef(cameraType)
  const initializedRef = useRef(false)
  const perspectiveViewRef = useRef(null)

  const capturePerspectiveState = useCallback((camera, controls) => {
    const fallbackTarget = new THREE.Vector3(camera.position.x, camera.position.y, 0)
    const capturedTarget = controls?.target?.clone() ?? fallbackTarget
    // Perspective is intended to stay frontal and slide along X/Y.
    capturedTarget.x = camera.position.x
    capturedTarget.y = camera.position.y

    perspectiveViewRef.current = {
      position: camera.position.clone(),
      target: capturedTarget,
      fov: camera.isPerspectiveCamera ? camera.fov : cameraConfig.perspective.fov,
    }
  }, [])

  // Set layers on initial camera
  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true
    const cam = get().camera
    const controls = get().controls
    cam.layers.enable(0)
    cam.layers.enable(1)
    cam.layers.enable(10)
    if (cam.isPerspectiveCamera) {
      capturePerspectiveState(cam, controls)
    }
  }, [get, capturePerspectiveState])

  // Switch camera when type changes (skip initial)
  useEffect(() => {
    if (prevTypeRef.current === cameraType) return
    const previousType = prevTypeRef.current
    prevTypeRef.current = cameraType

    const aspect = size.width / size.height
    const currentCamera = get().camera
    const controls = get().controls
    if (currentCamera && previousType === 'perspective') {
      capturePerspectiveState(currentCamera, controls)
    }

    const defaultTarget = new THREE.Vector3(0, 0, 0)
    let nextTarget = defaultTarget.clone()
    let newCam
    if (cameraType === 'orthographic') {
      const { near, far, zoom, position } = cameraConfig.orthographic
      newCam = new THREE.OrthographicCamera(
        size.width / -2, size.width / 2,
        size.height / 2, size.height / -2,
        near, far
      )
      // Keep orthographic always front-facing and predictable.
      newCam.zoom = zoom
      newCam.position.set(...position)
      newCam.lookAt(defaultTarget)
      nextTarget.copy(defaultTarget)
    } else {
      const { fov, position } = cameraConfig.perspective
      newCam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1000)
      const view = perspectiveViewRef.current
      if (view) {
        newCam.position.copy(view.position)
        if (typeof view.fov === 'number') newCam.fov = view.fov
        const restoredTarget = view.target?.clone() ?? defaultTarget.clone()
        // Keep perspective frontal even after ortho pan/zoom sessions.
        restoredTarget.x = view.position.x
        restoredTarget.y = view.position.y
        nextTarget.copy(restoredTarget)
        newCam.lookAt(nextTarget)
      } else {
        newCam.position.set(...position)
        nextTarget.set(newCam.position.x, newCam.position.y, 0)
        newCam.lookAt(nextTarget)
      }
    }
    newCam.layers.enable(0)
    newCam.layers.enable(1)
    newCam.layers.enable(10)
    newCam.updateProjectionMatrix()
    set({ camera: newCam })

    // Re-attach controls state to the new camera and keep target continuity.
    if (controls) {
      controls.object = newCam
      controls.target.copy(nextTarget)
      controls.update()
    }
  }, [cameraType, set, get, size, capturePerspectiveState])

  return null
}


function App() {
  const { profile: performanceProfile } = usePerformanceDebug()
  useTouchInteractionMonitor()




  // useEffect(() => {
  //   init()
  // }, [init])

  const { movingObject, setMovingObject, lightingPreset } = useCustomization()
  const { addItem, editItem, items, updateSelectedItems, exitObjectEditMode } = useItems()

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const json = e.dataTransfer.getData("application/json");
    if (!json) return;
    const data = JSON.parse(json);
    addItem(data);
  }, [addItem]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    console.log(e);
  }, []);

  const maxDpr = performanceProfile.canvas.maxDpr
  const noLightingDpr = performanceProfile.canvas.noLightingMaxDpr

  const [dpr, setDpr] = useState(maxDpr)
  const effectiveDpr = Math.min(dpr, maxDpr)
  const isInteractingRef = useRef(false)
  const lerpRef = useRef(null)

  useEffect(() => {
    setDpr(() => {
      if (isInteractingRef.current) {
        return Math.min(performanceProfile.canvas.interactionDpr, maxDpr)
      }
      return maxDpr
    })
  }, [maxDpr, performanceProfile.canvas.interactionDpr])

  const startInteraction = useCallback(() => {
    isInteractingRef.current = true
    setDpr(Math.min(performanceProfile.canvas.interactionDpr, maxDpr))

    if (lerpRef.current) {
      cancelAnimationFrame(lerpRef.current)
      lerpRef.current = null
    }
  }, [maxDpr, performanceProfile.canvas.interactionDpr])

  const endInteraction = useCallback(() => {
    isInteractingRef.current = false

    const duration = DPR.lerpDuration
    const start = performance.now()

    const animate = (t) => {
      const elapsed = t - start
      const alpha = Math.min(elapsed / duration, 1)
      const fromDpr = performanceProfile.canvas.recoveryStartDpr
      const current = fromDpr + (maxDpr - fromDpr) * alpha
      setDpr(current)

      if (alpha < 1 && !isInteractingRef.current) {
        lerpRef.current = requestAnimationFrame(animate)
      } else {
        lerpRef.current = null
      }
    }

    lerpRef.current = requestAnimationFrame(animate)
  }, [maxDpr, performanceProfile.canvas.recoveryStartDpr])

  useEffect(() => {
    return () => {
      if (lerpRef.current) {
        cancelAnimationFrame(lerpRef.current)
      }
    }
  }, [])



  const handleWheel = useCallback((e) => {
    e.stopPropagation()
    startInteraction()
    endInteraction()
  }, [startInteraction, endInteraction])

  const handlePointerMissed = useCallback(() => {
    items.forEach(item => {
      if (item.selected) {
        editItem(item.id, { selected: false });
      }
    })
    updateSelectedItems();
    exitObjectEditMode();
  }, [items, editItem, updateSelectedItems, exitObjectEditMode])



  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        handlePointerMissed()
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handlePointerMissed])


  const handlePointerUp = useCallback(() => {
    if (movingObject) {
      setMovingObject(null);
    }
    endInteraction()
  }, [movingObject, setMovingObject, endInteraction])

  const exposure = lightingPreset === "nightlight"
    ? TONE_MAPPING_EXPOSURE.nightlight
    : TONE_MAPPING_EXPOSURE.default;
  const activeCanvasDpr = lightingPreset === "none" ? noLightingDpr : effectiveDpr

  return (
    <Canvas
      camera={{
        position: cameraConfig.perspective.position,
        fov: cameraConfig.perspective.fov,
        near: 0.1,
        far: 1000,
      }}
      onPointerMissed={handlePointerMissed}
      onPointerDown={startInteraction}
      onWheel={handleWheel}
      gl={{
        autoClear: false,
        powerPreference: "high-performance",
        alpha: false,
        antialias: performanceProfile.canvas.antialias,
        stencil: false,
        preserveDrawingBuffer: true,
        physicallyCorrectLights: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
        toneMappingExposure: exposure,
      }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = exposure;
        gl.shadowMap.type = PCFShadowMap;
      }}
      dpr={[1, activeCanvasDpr]}
      frameloop='demand'
      shadows={{
        enabled: true,
        type: performanceProfile.canvas.shadowType === 'soft' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onPointerUp={handlePointerUp}
    >

      <InvalidateOnDprChange dpr={activeCanvasDpr} />
      <ScreenshotProvider />
      <CameraManager />
      <PerformanceStatsCollector />
      <Suspense fallback={null}>
        <Scene3D />
      </Suspense>
    </Canvas>
  )
}

export default App
