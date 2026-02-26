import './App.css'

import * as THREE from 'three'

import { Canvas, invalidate, useThree } from '@react-three/fiber'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

import Scene3D from './Scene3D'
import { Stats } from '@react-three/drei'
import { useCustomization } from './context/CustomizationContext'
import { useItems } from './context/ItemsContext'
import useWindowMessages from './hooks/useWindowMessages'

// Piccolo helper per avere invalidate() fuori dal Canvas
function InvalidateOnDprChange({ dpr }) {
  const { invalidate } = useThree()

  // ogni volta che dpr cambia, forzo un render
  // (volendo puoi usare useEffect, qui è solo un esempio)
  invalidate()
  return null
}


function App() {
  const { init } = useWindowMessages();

  useEffect(() => {
    init()
  }, [init])

  const { movingObject, setMovingObject, lightingPreset } = useCustomization();
  const { addItem, setSelectedItems, editItem, items } = useItems();


  // return <OutlineApp />;

  const handleDrop = (e) => {
    e.preventDefault();
    console.log("Droppato:", e.dataTransfer);
    const json = e.dataTransfer.getData("application/json");
    if (!json) return;
    const data = JSON.parse(json);
    console.log("Droppato:", data);

    addItem(data);

    // qui usi i dati per creare l’oggetto nella scena, ecc.
  };
  const handleDragOver = (e) => {
    // fondamentale per permettere il drop
    e.preventDefault();

    console.log("Over event:", e.dataTransfer);
    const json = e.dataTransfer.getData("application/json");
    if (!json) return;
    const data = JSON.parse(json);
    console.log("Over:", data);

  };
  const [dpr, setDpr] = useState(5)          // valore "target" alto
  const isInteractingRef = useRef(false)


  const lerpRef = useRef(null)

  const startInteraction = () => {
    isInteractingRef.current = true
    setDpr(0.5)

    // se c'era già un lerp che stava animando verso l'alto, lo fermo
    if (lerpRef.current) {
      cancelAnimationFrame(lerpRef.current)
      lerpRef.current = null
    }
  }


  const endInteraction = () => {

    isInteractingRef.current = false

    // Anima gradualmente da 1 a 2
    const duration = 400   // ms
    const start = performance.now()
    const initial = 1
    const target = 5

    const animate = (t) => {

      const elapsed = t - start
      const alpha = Math.min(elapsed / duration, 1)  // 0 → 1
      const current = initial + (target - initial) * alpha
      setDpr(current)

      if (alpha < 1 && !isInteractingRef.current) {
        lerpRef.current = requestAnimationFrame(animate)
      } else {
        lerpRef.current = null
      }
    }

    lerpRef.current = requestAnimationFrame(animate)
  }



  const handleWheel = (e) => {
    console.log("Wheel event:", e.deltaY)
    // se stai usando OrbitControls, lo zoom via wheel passa comunque dal canvas
    // quindi qui abbassi il DPR ogni volta che arriva uno scroll
    e.stopPropagation()
    startInteraction()
    // non chiamo subito scheduleEndInteraction, così se fai più scroll di fila
    // rimane basso e poi risale dopo che hai smesso
    endInteraction()
  }

  return (
    <Canvas
      onPointerMissed={() => {
        items.forEach(item => {
          if (item.selected) {
            editItem(item.id, { selected: false });
          }
        })
      }}
      onPointerDown={startInteraction}
      onWheel={handleWheel}

      onCreated={({ gl }) => {
        // gl.shadowMap.enabled = true
        // gl.shadowMap.type = THREE.PCFSoftShadowMap
        // gl.toneMappingExposure = 1.1
      }}
      gl={{
        autoClear: false,
        powerPreference: "high-performance",
        alpha: false,
        antialias: true,
        stencil: false,
        physicallyCorrectLights: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
        toneMappingExposure: lightingPreset == "nightlight" ? 0.3 : 1.1,  // <--- esposizione dinamica
      }}
      // dpr={[1, 1.2]}
      dpr={[1, lightingPreset === "none" ? 2 : dpr]}  // <--- DPR dinamico
      // camera={{ position: [-2, 1, 3], fov: 50 }}

      frameloop='demand'

      onWheel={() => {

      }}

      shadows={{
        enabled: true,
        type: THREE.PCFShadowMap
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}



      onPointerUp={() => {
        if (movingObject) {
          setMovingObject(null);
        }
        endInteraction()
      }}
    >




      {/* 
      <OrthographicCamera
        makeDefault
        near={.001}
        zoom={80}
        far={1}
        position={[0, 1, 0]}
        up={[0, 0, 0]}
      /> */}

      <InvalidateOnDprChange dpr={dpr} />
      {/* mostra FPS / ms / MB   <Stats />  */}
      <Stats />
      <Scene3D />
    </Canvas>

  )
}

export default App
