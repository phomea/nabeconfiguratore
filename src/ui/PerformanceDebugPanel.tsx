import type { PerformanceProfile } from '../hooks/usePerformanceProfile'
import { useCameraContext } from '../context/CameraContext'
import { useCustomization } from '../context/CustomizationContext'
import { useItems } from '../context/ItemsContext'
import { useMemo } from 'react'
import { usePerformanceDebug } from '../context/PerformanceDebugContext'

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

const formatNumber = (value: number, digits = 2) => Number.isFinite(value) ? value.toFixed(digits) : '-'

const PerformanceDebugPanel = () => {
    const {
        device,
        baseProfile,
        profile,
        overrides,
        setCanvasOverride,
        setShadowsOverride,
        setAoOverride,
        clearOverrides,
        useStatsSnapshot,
        debugPanelOpen,
        setDebugPanelOpen,
    } = usePerformanceDebug()
    const stats = useStatsSnapshot()
    const { lightingPreset, color } = useCustomization()
    const { cameraType } = useCameraContext()
    const { items } = useItems()

    const hasOverrides = useMemo(() => {
        return (
            Object.keys(overrides.canvas).length > 0 ||
            Object.keys(overrides.shadows).length > 0 ||
            Object.keys(overrides.ao).length > 0
        )
    }, [overrides.ao, overrides.canvas, overrides.shadows])

    const profileJson = useMemo(() => JSON.stringify(profile, null, 2), [profile])

    return (
        <>
            <button
                type="button"
                onClick={() => setDebugPanelOpen((prev) => !prev)}
                className="fixed right-4 top-4 z-[120] rounded-full border border-gray-300 bg-white/95 px-3 py-1 text-xs shadow"
            >
                Debug {debugPanelOpen ? 'ON' : 'OFF'}
            </button>

            {debugPanelOpen && (
                <div className="fixed right-4 top-14 z-[120] w-[min(24rem,92vw)] max-h-[85vh] overflow-y-auto rounded-xl border border-gray-300 bg-white/95 p-3 text-black shadow-2xl backdrop-blur">
                    <div className="mb-2 flex items-center justify-between">
                        <strong className="text-sm">Profilo Runtime</strong>
                        <button
                            type="button"
                            onClick={() => clearOverrides()}
                            className="rounded-md border border-gray-300 px-2 py-1 text-[11px]"
                        >
                            Reset Override
                        </button>
                    </div>

                    <div className="mb-3 rounded-lg bg-gray-100 p-2 text-[11px]">
                        <div>tier: <b>{profile.tier}</b> {hasOverrides ? '(override attivi)' : '(base)'}</div>
                        <div>device: {device.width}x{device.height} | DPR {formatNumber(device.pixelRatio, 2)} | coarse {String(device.isCoarsePointer)}</div>
                        <div>scene: light={lightingPreset} | camera={cameraType} | color={color} | items={items.length}</div>
                    </div>

                    <div className="mb-3 rounded-lg border border-gray-200 p-2 text-[11px]">
                        <div className="mb-1 font-semibold">Performance</div>
                        <div>FPS: <b>{formatNumber(stats.fps, 1)}</b></div>
                        <div>Frame: <b>{formatNumber(stats.frameTimeMs, 2)} ms</b></div>
                        <div>Draw Calls: <b>{stats.drawCalls}</b></div>
                        <div>Triangles: <b>{stats.triangles}</b></div>
                        <div>Geometries: <b>{stats.geometries}</b> | Textures: <b>{stats.textures}</b></div>
                        <div>Render DPR: <b>{formatNumber(stats.dpr, 2)}</b></div>
                    </div>

                    <div className="mb-3 rounded-lg border border-gray-200 p-2 text-[11px]">
                        <div className="mb-1 font-semibold">Canvas</div>
                        <NumberControl
                            label="maxDpr"
                            value={profile.canvas.maxDpr}
                            min={0.5}
                            max={2.5}
                            step={0.05}
                            onChange={(value) => setCanvasOverride('maxDpr', clamp(value, 0.5, 2.5))}
                        />
                        <NumberControl
                            label="noLightingMaxDpr"
                            value={profile.canvas.noLightingMaxDpr}
                            min={0.5}
                            max={2.5}
                            step={0.05}
                            onChange={(value) => setCanvasOverride('noLightingMaxDpr', clamp(value, 0.5, 2.5))}
                        />
                        <NumberControl
                            label="interactionDpr"
                            value={profile.canvas.interactionDpr}
                            min={0.25}
                            max={1}
                            step={0.05}
                            onChange={(value) => setCanvasOverride('interactionDpr', clamp(value, 0.25, 1))}
                        />
                        <NumberControl
                            label="recoveryStartDpr"
                            value={profile.canvas.recoveryStartDpr}
                            min={0.5}
                            max={1.5}
                            step={0.05}
                            onChange={(value) => setCanvasOverride('recoveryStartDpr', clamp(value, 0.5, 1.5))}
                        />
                        <div className="mt-1 flex items-center justify-between">
                            <span>shadowType</span>
                            <select
                                value={profile.canvas.shadowType}
                                onChange={(e) => setCanvasOverride('shadowType', e.target.value as 'soft' | 'basic')}
                                className="rounded border border-gray-300 bg-white px-1 py-0.5"
                            >
                                <option value="basic">basic</option>
                                <option value="soft">soft</option>
                            </select>
                        </div>
                        <div className="mt-1 flex items-center justify-between opacity-70">
                            <span>antialias</span>
                            <span>{String(profile.canvas.antialias)} (init only)</span>
                        </div>
                    </div>

                    <div className="mb-3 rounded-lg border border-gray-200 p-2 text-[11px]">
                        <div className="mb-1 font-semibold">Shadows</div>
                        <div className="mt-1 flex items-center justify-between">
                            <span>mapSize</span>
                            <select
                                value={profile.shadows.mapSize}
                                onChange={(e) => setShadowsOverride('mapSize', Number(e.target.value))}
                                className="rounded border border-gray-300 bg-white px-1 py-0.5"
                            >
                                <option value={512}>512</option>
                                <option value={1024}>1024</option>
                                <option value={1536}>1536</option>
                                <option value={2048}>2048</option>
                                <option value={3072}>3072</option>
                                <option value={4096}>4096</option>
                            </select>
                        </div>
                        <NumberControl
                            label="radius"
                            value={profile.shadows.radius}
                            min={0}
                            max={12}
                            step={0.5}
                            onChange={(value) => setShadowsOverride('radius', clamp(value, 0, 12))}
                        />
                        <NumberControl
                            label="normalBias"
                            value={profile.shadows.normalBias}
                            min={0}
                            max={0.1}
                            step={0.002}
                            onChange={(value) => setShadowsOverride('normalBias', clamp(value, 0, 0.1))}
                        />
                    </div>

                    <div className="mb-3 rounded-lg border border-gray-200 p-2 text-[11px]">
                        <div className="mb-1 font-semibold">AO</div>
                        <div className="mt-1 flex items-center justify-between">
                            <span>enabled</span>
                            <input
                                type="checkbox"
                                checked={profile.ao.enabled}
                                onChange={(e) => setAoOverride('enabled', e.target.checked)}
                            />
                        </div>
                        <NumberControl
                            label="intensity"
                            value={profile.ao.intensity}
                            min={0}
                            max={1}
                            step={0.01}
                            onChange={(value) => setAoOverride('intensity', clamp(value, 0, 1))}
                        />
                        <NumberControl
                            label="radius"
                            value={profile.ao.radius}
                            min={0.1}
                            max={1}
                            step={0.01}
                            onChange={(value) => setAoOverride('radius', clamp(value, 0.1, 1))}
                        />
                        <NumberControl
                            label="distanceFalloff"
                            value={profile.ao.distanceFalloff}
                            min={0.5}
                            max={4}
                            step={0.1}
                            onChange={(value) => setAoOverride('distanceFalloff', clamp(value, 0.5, 4))}
                        />
                        <NumberControl
                            label="aoSamples"
                            value={profile.ao.aoSamples}
                            min={1}
                            max={32}
                            step={1}
                            onChange={(value) => setAoOverride('aoSamples', Math.round(clamp(value, 1, 32)))}
                        />
                        <NumberControl
                            label="resolutionScale"
                            value={profile.ao.resolutionScale}
                            min={0.2}
                            max={1}
                            step={0.05}
                            onChange={(value) => setAoOverride('resolutionScale', clamp(value, 0.2, 1))}
                        />
                        <div className="mt-1 flex items-center justify-between">
                            <span>quality</span>
                            <select
                                value={profile.ao.quality}
                                onChange={(e) => setAoOverride('quality', e.target.value as PerformanceProfile['ao']['quality'])}
                                className="rounded border border-gray-300 bg-white px-1 py-0.5"
                            >
                                <option value="performance">performance</option>
                                <option value="low">low</option>
                                <option value="medium">medium</option>
                                <option value="high">high</option>
                                <option value="ultra">ultra</option>
                            </select>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                            <span>halfRes</span>
                            <input
                                type="checkbox"
                                checked={profile.ao.halfRes}
                                onChange={(e) => setAoOverride('halfRes', e.target.checked)}
                            />
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                            <span>depthAwareUpsampling</span>
                            <input
                                type="checkbox"
                                checked={profile.ao.depthAwareUpsampling}
                                onChange={(e) => setAoOverride('depthAwareUpsampling', e.target.checked)}
                            />
                        </div>
                    </div>

                    <details className="rounded-lg border border-gray-200 p-2 text-[10px]">
                        <summary className="cursor-pointer font-semibold">JSON profilo corrente</summary>
                        <pre className="mt-2 overflow-x-auto whitespace-pre">{profileJson}</pre>
                    </details>

                    <div className="mt-2 text-[10px] opacity-70">
                        baseline: {baseProfile.tier} | override: {hasOverrides ? 'yes' : 'no'}
                    </div>
                </div>
            )}
        </>
    )
}

type NumberControlProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (value: number) => void;
}

const NumberControl = ({ label, value, min, max, step, onChange }: NumberControlProps) => (
    <div className="mt-1">
        <div className="flex items-center justify-between">
            <span>{label}</span>
            <input
                type="number"
                className="w-20 rounded border border-gray-300 bg-white px-1 py-0.5 text-right"
                value={Number.isFinite(value) ? value : 0}
                min={min}
                max={max}
                step={step}
                onChange={(e) => {
                    const parsed = Number(e.target.value)
                    if (Number.isFinite(parsed)) {
                        onChange(parsed)
                    }
                }}
            />
        </div>
        <input
            type="range"
            className="mt-1 w-full"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => onChange(Number(e.target.value))}
        />
    </div>
)

export default PerformanceDebugPanel
