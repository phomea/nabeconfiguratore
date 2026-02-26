import { useRef, useState } from 'react'

// PerformanceController.jsx
import { useFrame } from '@react-three/fiber'

const PerformanceController = ({ min = 60, children = null }: { min?: number, children?: React.ReactNode }) => {
    const lastTime = useRef(0)
    const frames = useRef(0)
    const [fps, setFps] = useState(60)

    useFrame((_, delta) => {
        const now = performance.now()
        frames.current++

        // aggiorno FPS ogni 0.5s (per non avere valori troppo “ballerini”)
        if (now - lastTime.current >= 500) {
            const currentFps = (frames.current * 1000) / (now - lastTime.current)
            lastTime.current = now
            frames.current = 0
            setFps(currentFps)
            // onFpsChange?.(currentFps)
        }
        console.log('FPS:', fps.toFixed(1))
    })
    return fps < min ? null : <>{children}</>
}


export default PerformanceController