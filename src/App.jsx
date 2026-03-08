import './App.css'

import * as THREE from 'three'

import { Canvas, useThree } from '@react-three/fiber'
import { DPR, TONE_MAPPING_EXPOSURE } from './config/config'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'

import { useCustomization } from './context/CustomizationContext'
import { useItems } from './context/ItemsContext'
import useWindowMessages from './hooks/useWindowMessages'

const Scene3D = lazy(() => import('./Scene3D'))

const getIsMobileLikeDevice = () => {
  if (typeof window === 'undefined') return false
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false
  return coarse || window.innerWidth <= 820
}

function InvalidateOnDprChange({ dpr }) {
  const { invalidate } = useThree()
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

  const [isMobileLikeDevice, setIsMobileLikeDevice] = useState(getIsMobileLikeDevice)
  const maxDpr = isMobileLikeDevice ? Math.min(DPR.mobileMax, 1.75) : DPR.max
  const noLightingDpr = isMobileLikeDevice ? Math.min(DPR.noLighting, 1.5) : DPR.noLighting

  const [dpr, setDpr] = useState(maxDpr)
  const effectiveDpr = Math.min(dpr, maxDpr)
  const isInteractingRef = useRef(false)
  const lerpRef = useRef(null)

  useEffect(() => {
    const onResize = () => {
      setIsMobileLikeDevice(getIsMobileLikeDevice())
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const startInteraction = useCallback(() => {
    isInteractingRef.current = true
    setDpr(Math.min(DPR.interaction, maxDpr))

    if (lerpRef.current) {
      cancelAnimationFrame(lerpRef.current)
      lerpRef.current = null
    }
  }, [maxDpr])

  const endInteraction = useCallback(() => {
    isInteractingRef.current = false

    const duration = DPR.lerpDuration
    const start = performance.now()

    const animate = (t) => {
      const elapsed = t - start
      const alpha = Math.min(elapsed / duration, 1)
      const current = DPR.lerpStart + (maxDpr - DPR.lerpStart) * alpha
      setDpr(current)

      if (alpha < 1 && !isInteractingRef.current) {
        lerpRef.current = requestAnimationFrame(animate)
      } else {
        lerpRef.current = null
      }
    }

    lerpRef.current = requestAnimationFrame(animate)
  }, [maxDpr])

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

  return (
    <Canvas
      onPointerMissed={handlePointerMissed}
      onPointerDown={startInteraction}
      onWheel={handleWheel}
      gl={{
        autoClear: false,
        powerPreference: "high-performance",
        alpha: false,
        antialias: !isMobileLikeDevice,
        stencil: false,
        physicallyCorrectLights: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
        toneMappingExposure: exposure,
      }}
      dpr={[1, lightingPreset === "none" ? noLightingDpr : effectiveDpr]}
      frameloop='demand'
      shadows={{
        enabled: true,
        type: THREE.PCFShadowMap
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onPointerUp={handlePointerUp}
    >
      <InvalidateOnDprChange dpr={effectiveDpr} />
      <Suspense fallback={null}>
        <Scene3D />
      </Suspense>
    </Canvas>
  )
}

export default App
