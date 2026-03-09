import React, { useCallback, useRef, useSyncExternalStore } from 'react'

import useDevice, { type DeviceSnapshot } from '../hooks/useDevice'
import usePerformanceProfile, { type PerformanceProfile } from '../hooks/usePerformanceProfile'

export type PerformanceOverrides = {
    canvas: Partial<PerformanceProfile['canvas']>;
    shadows: Partial<PerformanceProfile['shadows']>;
    ao: Partial<PerformanceProfile['ao']>;
}

export type RuntimeStats = {
    fps: number;
    frameTimeMs: number;
    drawCalls: number;
    triangles: number;
    geometries: number;
    textures: number;
    dpr: number;
    timestamp: number;
}

type PerformanceDebugContextType = {
    device: DeviceSnapshot;
    baseProfile: PerformanceProfile;
    profile: PerformanceProfile;
    overrides: PerformanceOverrides;
    setCanvasOverride: <K extends keyof PerformanceProfile['canvas']>(key: K, value: PerformanceProfile['canvas'][K]) => void;
    setShadowsOverride: <K extends keyof PerformanceProfile['shadows']>(key: K, value: PerformanceProfile['shadows'][K]) => void;
    setAoOverride: <K extends keyof PerformanceProfile['ao']>(key: K, value: PerformanceProfile['ao'][K]) => void;
    clearOverrides: () => void;
    stats: RuntimeStats;
    setStats: (value: RuntimeStats | ((prev: RuntimeStats) => RuntimeStats)) => void;
    useStatsSnapshot: () => RuntimeStats;
    debugPanelOpen: boolean;
    setDebugPanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const defaultStats: RuntimeStats = {
    fps: 0,
    frameTimeMs: 0,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    dpr: 1,
    timestamp: 0,
}

const emptyOverrides: PerformanceOverrides = {
    canvas: {},
    shadows: {},
    ao: {},
}

const PerformanceDebugContext = React.createContext<PerformanceDebugContextType | undefined>(undefined)

export const PerformanceDebugProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
    const device = useDevice()
    const baseProfile = usePerformanceProfile(device)
    const [overrides, setOverrides] = React.useState<PerformanceOverrides>(emptyOverrides)
    const statsRef = useRef<RuntimeStats>(defaultStats)
    const statsListenersRef = useRef(new Set<() => void>())

    const setStats = useCallback((value: RuntimeStats | ((prev: RuntimeStats) => RuntimeStats)) => {
        const next = typeof value === 'function' ? value(statsRef.current) : value
        statsRef.current = next
        statsListenersRef.current.forEach(l => l())
    }, [])

    const useStatsSnapshot = useCallback(() => {
        return useSyncExternalStore(
            (cb) => {
                statsListenersRef.current.add(cb)
                return () => { statsListenersRef.current.delete(cb) }
            },
            () => statsRef.current
        )
    }, [])

    const [debugPanelOpen, setDebugPanelOpen] = React.useState(() => {
        if (typeof window === 'undefined') return false
        return window.$_GET?.debug === 'true'
    })

    const profile = React.useMemo<PerformanceProfile>(() => {
        return {
            ...baseProfile,
            canvas: { ...baseProfile.canvas, ...overrides.canvas },
            shadows: { ...baseProfile.shadows, ...overrides.shadows },
            ao: { ...baseProfile.ao, ...overrides.ao },
        }
    }, [baseProfile, overrides.ao, overrides.canvas, overrides.shadows])

    const setCanvasOverride = React.useCallback((key, value) => {
        setOverrides((prev) => ({
            ...prev,
            canvas: {
                ...prev.canvas,
                [key]: value,
            },
        }))
    }, [])

    const setShadowsOverride = React.useCallback((key, value) => {
        setOverrides((prev) => ({
            ...prev,
            shadows: {
                ...prev.shadows,
                [key]: value,
            },
        }))
    }, [])

    const setAoOverride = React.useCallback((key, value) => {
        setOverrides((prev) => ({
            ...prev,
            ao: {
                ...prev.ao,
                [key]: value,
            },
        }))
    }, [])

    const clearOverrides = React.useCallback(() => {
        setOverrides({
            canvas: {},
            shadows: {},
            ao: {},
        })
    }, [])

    const value = React.useMemo<PerformanceDebugContextType>(() => ({
        device,
        baseProfile,
        profile,
        overrides,
        setCanvasOverride,
        setShadowsOverride,
        setAoOverride,
        clearOverrides,
        stats: statsRef.current,
        setStats,
        useStatsSnapshot,
        debugPanelOpen,
        setDebugPanelOpen,
    }), [
        device,
        baseProfile,
        profile,
        overrides,
        setCanvasOverride,
        setShadowsOverride,
        setAoOverride,
        clearOverrides,
        setStats,
        useStatsSnapshot,
        debugPanelOpen,
        setDebugPanelOpen,
    ])

    return (
        <PerformanceDebugContext.Provider value={value}>
            {children}
        </PerformanceDebugContext.Provider>
    )
}

export const usePerformanceDebug = (): PerformanceDebugContextType => {
    const context = React.useContext(PerformanceDebugContext)
    if (!context) {
        throw new Error('usePerformanceDebug must be used within a PerformanceDebugProvider')
    }
    return context
}
