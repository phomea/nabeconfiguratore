import './App.css'

import * as THREE from 'three'

import { Canvas, useThree } from '@react-three/fiber'
import { DPR, TONE_MAPPING_EXPOSURE } from './config/config'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'

import PerformanceStatsCollector from './components/PerformanceStatsCollector'
import { cameraConfig } from './config/camera'
import { useCameraContext } from './context/CameraContext'
import { useCustomization } from './context/CustomizationContext'
import { useItems } from './context/ItemsContext'
import { usePerformanceDebug } from './context/PerformanceDebugContext'
import useWindowMessages from './hooks/useWindowMessages'

const Scene3D = lazy(() => import('./Scene3D'))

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
  const { onWindowMessage } = useWindowMessages()
  const { profile: performanceProfile } = usePerformanceDebug()




  // useEffect(() => {
  //   init()
  // }, [init])

  const { movingObject, setMovingObject, lightingPreset } = useCustomization()
  const { addItem, editItem, items, updateSelectedItems } = useItems()

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const json = e.dataTransfer.getData("application/json");
    if (!json) return;
    const data = JSON.parse(json);
    addItem(data);
  }, [addItem]);


  useEffect(() => {
    onWindowMessage("drop", (event) => {

      if (event.item.variants && event.item.variant !== undefined) {
        addItem({
          ...event.item,
          ...event.item.variants[event.item.variant]
        });
      } else {
        addItem(event.item);
      }

    });
  }, [onWindowMessage, addItem])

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
  }, [items, editItem, updateSelectedItems])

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
        physicallyCorrectLights: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
        toneMappingExposure: exposure,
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
      <CameraManager />
      <PerformanceStatsCollector />
      <Suspense fallback={null}>
        <Scene3D />
      </Suspense>
    </Canvas>
  )
}

export default App
