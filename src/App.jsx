import './App.css'

import * as THREE from 'three'

import { Canvas, useThree } from '@react-three/fiber'
import { DPR, TONE_MAPPING_EXPOSURE } from './config/config'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'

import PerformanceStatsCollector from './components/PerformanceStatsCollector'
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


function App() {
  const { init } = useWindowMessages()
  const { profile: performanceProfile } = usePerformanceDebug()

  useEffect(() => {
    init()
  }, [init])

  const { movingObject, setMovingObject, lightingPreset } = useCustomization()
  const { addItem, editItem, items, updateSelectedItems } = useItems()

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const json = e.dataTransfer.getData("application/json");
    if (!json) return;
    const data = JSON.parse(json);
    addItem(data);
  }, [addItem]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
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
      <PerformanceStatsCollector />
      <Suspense fallback={null}>
        <Scene3D />
      </Suspense>
    </Canvas>
  )
}

export default App
