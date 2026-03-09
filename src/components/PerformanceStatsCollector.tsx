import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'

import { usePerformanceDebug } from '../context/PerformanceDebugContext'

const SAMPLE_INTERVAL_MS = 300

const PerformanceStatsCollector = () => {
    const gl = useThree((s) => s.gl)
    const { setStats } = usePerformanceDebug()
    const sampleRef = useRef({
        start: performance.now(),
        frames: 0,
        deltaSum: 0,
    })

    useFrame((state, delta) => {
        const sample = sampleRef.current
        sample.frames += 1
        sample.deltaSum += delta

        const now = performance.now()
        const elapsed = now - sample.start
        if (elapsed < SAMPLE_INTERVAL_MS) return

        const fps = sample.frames > 0 ? (sample.frames * 1000) / elapsed : 0
        const frameTimeMs = sample.frames > 0 ? (sample.deltaSum * 1000) / sample.frames : 0

        setStats({
            fps,
            frameTimeMs,
            drawCalls: gl.info.render.calls,
            triangles: gl.info.render.triangles,
            geometries: gl.info.memory.geometries,
            textures: gl.info.memory.textures,
            dpr: state.gl.getPixelRatio(),
            timestamp: now,
        })

        sample.start = now
        sample.frames = 0
        sample.deltaSum = 0
    })

    return null
}

export default PerformanceStatsCollector

