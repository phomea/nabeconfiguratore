import * as THREE from 'three'

import { Box, OrbitControls } from '@react-three/drei'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { colliderBoxes, useItems } from './context/ItemsContext'
import { useFrame, useThree } from '@react-three/fiber'

import { DimensionLine } from './components/DimensionLine'
import { DimensionsHelper } from './components/DimensionHelper'
import DynamicLight from './environments/DynamicLight'
import MovingItem from './components/MovingItem'
import NoEnvironment from './environments/NoEnvironment';
import RoomStandard from './environments/RoomStandard'
import StudioLight from './environments/StudioLight'
import { OUTBOUND } from './messaging'
import { useCameraContext } from './context/CameraContext'
import { useCustomization } from './context/CustomizationContext'
import { useWindowMessageContext } from './context/WindowMessageContext'

// const DynamicLight = lazy(() => import('./environments/DynamicLight'))
// const NoEnvironment = lazy(() => import('./environments/NoEnvironment'))
// const RoomStandard = lazy(() => import('./environments/RoomStandard'))
// const StudioLight = lazy(() => import('./environments/StudioLight'))

const DEFAULT_SCENE_BOX = new THREE.Box3(
    new THREE.Vector3(-1, 0, -1),
    new THREE.Vector3(1, 1, 1)
)

const QUOTE_LINE_GROUP_EPSILON = 0.01
const QUOTE_LINE_SCREEN_X_EPSILON = 0.06
const QUOTE_LINE_SIDE_OFFSET = 0.2
const CAMERA_ORBIT_MIN_POLAR = 0.12
const CAMERA_ORBIT_MAX_POLAR = Math.PI / 2
const CAMERA_ORBIT_MIN_AZIMUTH = -Math.PI / 2
const CAMERA_ORBIT_MAX_AZIMUTH = Math.PI / 2
const VIEW_MODE_CURSOR = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2764%27 height=%2764%27 viewBox=%270 0 64 64%27%3E%3Ccircle cx=%2732%27 cy=%2732%27 r=%2730%27 fill=%27white%27 fill-opacity=%270.34%27/%3E%3Cg transform=%27translate(17 17) scale(1.25)%27 fill=%27none%27 stroke=%27%231f2937%27 stroke-opacity=%270.72%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M16.466 7.5C15.643 4.237 13.952 2 12 2 9.239 2 7 6.477 7 12s2.239 10 5 10c.342 0 .677-.069 1-.2%27/%3E%3Cpath d=%27m15.194 13.707 3.814 1.86-1.86 3.814%27/%3E%3Cpath d=%27M19 15.57c-1.804.885-4.274 1.43-7 1.43-5.523 0-10-2.239-10-5s4.477-5 10-5c4.838 0 8.873 1.718 9.8 4%27/%3E%3C/g%3E%3C/svg%3E") 32 32, grab'
const VIEW_MODE_ACTIVE_CURSOR = 'grabbing'
const VIEW_MODE_WHEEL_ZOOM_SENSITIVITY = 0.001
const VIEW_MODE_MIN_ORTHOGRAPHIC_ZOOM = 100
const VIEW_MODE_MAX_ORTHOGRAPHIC_ZOOM = 800

const setCanvasPointerStyle = (canvas, cursor, touchAction) => {
    canvas.style.cursor = cursor
    if (touchAction !== undefined) {
        canvas.style.touchAction = touchAction
    }
}

const quantizeQuoteValue = (value, step = QUOTE_LINE_GROUP_EPSILON) =>
    Math.round(value / step) * step

const distributeOverlappingQuoteLines = (lines) => {
    const groupedVerticalLines = new Map()
    const linesWithOffsets = lines.map((line) => ({
        ...line,
        offset: line.offset ?? [0, 0, 0],
    }))

    linesWithOffsets.forEach((line, index) => {
        const dx = Math.abs(line.from.x - line.to.x)
        const dy = Math.abs(line.from.y - line.to.y)
        const dz = Math.abs(line.from.z - line.to.z)

        const isVertical = dy > QUOTE_LINE_GROUP_EPSILON && dx < QUOTE_LINE_GROUP_EPSILON && dz < QUOTE_LINE_GROUP_EPSILON
        if (!isVertical) return

        // The camera stays on a frontal view, so visual overlap for vertical quotes
        // is determined mainly by their screen-space X position.
        const groupKey = `${quantizeQuoteValue(line.from.x, QUOTE_LINE_SCREEN_X_EPSILON)}`

        if (!groupedVerticalLines.has(groupKey)) {
            groupedVerticalLines.set(groupKey, [])
        }

        groupedVerticalLines.get(groupKey).push(index)
    })

    groupedVerticalLines.forEach((groupIndexes) => {
        if (groupIndexes.length < 2) return

        const orderedIndexes = [...groupIndexes].sort((a, b) => {
            const aTop = Math.max(linesWithOffsets[a].from.y, linesWithOffsets[a].to.y)
            const bTop = Math.max(linesWithOffsets[b].from.y, linesWithOffsets[b].to.y)
            if (Math.abs(aTop - bTop) > QUOTE_LINE_GROUP_EPSILON) {
                return aTop - bTop
            }

            return linesWithOffsets[a].from.z - linesWithOffsets[b].from.z
        })

        const centerIndex = (orderedIndexes.length - 1) / 2
        orderedIndexes.forEach((lineIndex, positionIndex) => {
            linesWithOffsets[lineIndex].offset = [
                (positionIndex - centerIndex) * QUOTE_LINE_SIDE_OFFSET,
                0,
                0,
            ]
        })
    })

    return linesWithOffsets
}

export default function Scene3D() {
    const scene = useThree((state) => state.scene)
    const raycaster = useThree((state) => state.raycaster)
    const set = useThree((state) => state.set)
    const gl = useThree((state) => state.gl)
    const invalidate = useThree((state) => state.invalidate)
    const { send } = useWindowMessageContext()
    const {
        cameraType,
        zoomDelta,
        setZoomDelta,
        cameraOrbitCommand,
        isCameraOrbiting,
        setIsCameraOrbiting,
    } = useCameraContext()

    useEffect(() => {
        scene.traverse((obj) => {
            obj.layers.enable(0)
            obj.layers.disable(1) // così siamo sicuri che non finisce nel layer 1
        })
    }, [scene])
    const { lightingPreset, roomDimensions } = useCustomization();
    const {
        items,
        movingItemId,
        lastEdit,
        objectEditModeParentId,
        isObjectEditModeActive,
        getCascadeDescendantIds,
    } = useItems();
    const sceneObjectsGroupRef = useRef();
    const [sceneObjectsGroup, setSceneObjectsGroup] = useState(null)
    const controlsRef = useRef(null)
    const prevItemIdsRef = useRef(new Set())
    const objectEditCameraSnapshotRef = useRef(null)
    const objectEditPrevStateRef = useRef({ active: false, parentId: null })
    const objectEditTransitionRef = useRef({
        active: false,
        startTime: 0,
        duration: 420,
        fromPos: new THREE.Vector3(),
        toPos: new THREE.Vector3(),
        fromTarget: new THREE.Vector3(),
        toTarget: new THREE.Vector3(),
        fromZoom: 1,
        toZoom: 1,
        onComplete: null,
    })
    const externalOrbitRef = useRef({
        active: false,
        target: new THREE.Vector3(),
        spherical: new THREE.Spherical(),
        snapshot: null,
    })
    const excludeLayerMask = useMemo(() => {
        const mask = new THREE.Layers()
        mask.set(10)
        return mask
    }, [])

    const setSceneGroupRef = useCallback((node) => {
        sceneObjectsGroupRef.current = node
        setSceneObjectsGroup(node)
    }, [])

    const computeSceneBounds = useCallback((root) => {
        const box = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0))
        const tempBox = new THREE.Box3()

        root.traverse((obj) => {
            if (obj.userData?.excludeFromBounds || obj.userData?.isHelper || obj.layers.test(excludeLayerMask)) return

            if (obj.isMesh) {
                obj.geometry.computeBoundingBox()
                tempBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld)
                box.union(tempBox)
            }
        })

        return box
    }, [excludeLayerMask])

    const computeObjectEditBounds = useCallback((parentId) => {
        if (!parentId) return null;
        const scopedIds = [parentId, ...getCascadeDescendantIds(parentId)];
        const unionBox = new THREE.Box3();
        let hasBounds = false;

        scopedIds.forEach((scopedId) => {
            const collider = colliderBoxes.get(scopedId);
            if (!collider) return;
            if (!hasBounds) {
                unionBox.copy(collider);
                hasBounds = true;
                return;
            }
            unionBox.union(collider);
        });

        if (!hasBounds) {
            const parentItem = items.find((sceneItem) => sceneItem.id === parentId);
            if (!parentItem) return null;
            const fallbackCenter = new THREE.Vector3(parentItem.position[0], parentItem.position[1] + 0.4, parentItem.position[2]);
            return new THREE.Box3(
                fallbackCenter.clone().add(new THREE.Vector3(-0.5, -0.4, -0.4)),
                fallbackCenter.clone().add(new THREE.Vector3(0.5, 0.4, 0.4))
            );
        }

        const parentItem = items.find((sceneItem) => sceneItem.id === parentId);
        const padding = parentItem?.objectEditMode?.cameraPadding ?? 0.2;
        unionBox.expandByScalar(padding);
        return unionBox;
    }, [getCascadeDescendantIds, items]);

    const computeObjectEditCameraPose = useCallback((controls, bounds) => {
        const center = bounds.getCenter(new THREE.Vector3())
        const size = bounds.getSize(new THREE.Vector3())

        if (controls.object.isPerspectiveCamera) {
            const fov = THREE.MathUtils.degToRad(controls.object.fov || 50)
            const fitHeightDistance = size.y / (2 * Math.tan(fov / 2))
            const fitWidthDistance = size.x / (2 * Math.tan(fov / 2) * controls.object.aspect)
            const fitDepthDistance = size.z * 1.5
            const distance = Math.max(fitHeightDistance, fitWidthDistance, fitDepthDistance, 1.5) * 1.15
            return {
                position: new THREE.Vector3(center.x, center.y, center.z + distance),
                target: center.clone(),
            }
        }

        if (controls.object.isOrthographicCamera) {
            const fitWidth = Math.max(size.x, 0.1)
            const fitHeight = Math.max(size.y, 0.1)
            const zoomX = (controls.object.right - controls.object.left) / fitWidth
            const zoomY = (controls.object.top - controls.object.bottom) / fitHeight
            return {
                position: new THREE.Vector3(center.x, center.y, controls.object.position.z),
                target: center.clone(),
                zoom: Math.max(0.1, Math.min(zoomX, zoomY) * 0.9),
            }
        }

        return {
            position: controls.object.position.clone(),
            target: controls.target.clone(),
        }
    }, [])

    const startObjectEditCameraTransition = useCallback((controls, nextPose, duration = 420, onComplete) => {
        const transition = objectEditTransitionRef.current
        transition.active = true
        transition.startTime = performance.now()
        transition.duration = duration
        transition.fromPos.copy(controls.object.position)
        transition.toPos.copy(nextPose.position)
        transition.fromTarget.copy(controls.target)
        transition.toTarget.copy(nextPose.target)
        transition.fromZoom = controls.object.isOrthographicCamera ? controls.object.zoom : 1
        transition.toZoom = typeof nextPose.zoom === "number" ? nextPose.zoom : transition.fromZoom
        transition.onComplete = onComplete ?? null
        invalidate()
    }, [invalidate])

    const sceneBox = useMemo(() => {
        if (roomDimensions) {
            const { width, height, depth } = roomDimensions;
            return new THREE.Box3(
                new THREE.Vector3(-width / 2, 0, -depth / 2),
                new THREE.Vector3(width / 2, height, depth / 2)
            )
        }

        if (!sceneObjectsGroup || items.length === 0) return DEFAULT_SCENE_BOX.clone()

        const bbox = computeSceneBounds(sceneObjectsGroup)
        return new THREE.Box3(
            bbox.min.clone().sub(new THREE.Vector3(1, 0, 0)),
            bbox.max.clone().add(new THREE.Vector3(1, 1, 2))
        )
    }, [roomDimensions, sceneObjectsGroup, items, computeSceneBounds]);

    const orbitMaxDistance = useMemo(() => {
        const boxSize = sceneBox.getSize(new THREE.Vector3())
        const sceneSpan = Math.max(boxSize.x, boxSize.y, boxSize.z, 3)
        return Math.max(6, sceneSpan * 2)
    }, [sceneBox])

    const setControlsRef = useCallback((node) => {
        controlsRef.current = node
        if (!node) return

        // Register controls on R3F store so drag handlers can access them
        set({ controls: node })
    }, [set])

    // ── Apply external zoom delta ───────────────────────────────
    useEffect(() => {
        if (zoomDelta === 0) return
        const controls = controlsRef.current
        if (!controls) { setZoomDelta(0); return }

        const camera = controls.object
        if (camera.isOrthographicCamera) {
            camera.zoom = Math.max(100, camera.zoom + zoomDelta)
            camera.updateProjectionMatrix()
        } else {
            // For perspective, adjust distance (dolly)
            const dir = new THREE.Vector3()
            camera.getWorldDirection(dir)
            const step = zoomDelta > 0 ? -0.5 : 0.5
            camera.position.addScaledVector(dir, step * Math.abs(zoomDelta))
        }
        invalidate()
        setZoomDelta(0)
    }, [zoomDelta, setZoomDelta, invalidate])

    const restoreExternalOrbit = useCallback((controls, restorePose = true) => {
        const orbitState = externalOrbitRef.current
        const snapshot = orbitState.snapshot

        if (snapshot && restorePose) {
            controls.object.position.copy(snapshot.position)
            controls.target.copy(snapshot.target)
            if (controls.object.isOrthographicCamera && typeof snapshot.zoom === "number") {
                controls.object.zoom = snapshot.zoom
                controls.object.updateProjectionMatrix()
            }
        }

        if (snapshot) {
            controls.enabled = snapshot.enabled ?? true
        }

        orbitState.active = false
        orbitState.snapshot = null
        setIsCameraOrbiting(false)
        controls.update()
        invalidate()
    }, [invalidate, setIsCameraOrbiting])

    const applyExternalOrbitDelta = useCallback((controls, deltaX, deltaY, sensitivity = 0.006) => {
        const orbitState = externalOrbitRef.current
        if (!orbitState.active) return
        if (deltaX === 0 && deltaY === 0) return

        const currentOffset = controls.object.position.clone().sub(orbitState.target)
        if (currentOffset.lengthSq() > 0.0001) {
            orbitState.spherical.radius = currentOffset.length()
        }

        orbitState.spherical.theta -= deltaX * sensitivity
        orbitState.spherical.phi -= deltaY * sensitivity
        orbitState.spherical.theta = THREE.MathUtils.clamp(
            orbitState.spherical.theta,
            CAMERA_ORBIT_MIN_AZIMUTH,
            CAMERA_ORBIT_MAX_AZIMUTH
        )
        orbitState.spherical.phi = THREE.MathUtils.clamp(
            orbitState.spherical.phi,
            CAMERA_ORBIT_MIN_POLAR,
            CAMERA_ORBIT_MAX_POLAR
        )
        orbitState.spherical.makeSafe()

        controls.object.position
            .setFromSpherical(orbitState.spherical)
            .add(orbitState.target)
        controls.target.copy(orbitState.target)
        controls.object.lookAt(orbitState.target)
        controls.update()
        invalidate()
    }, [invalidate])

    const applyExternalOrbitZoom = useCallback((controls, scaleFactor) => {
        const orbitState = externalOrbitRef.current
        if (!orbitState.active) return
        if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) return

        const camera = controls.object

        if (camera.isOrthographicCamera) {
            const minZoom = controls.minZoom || VIEW_MODE_MIN_ORTHOGRAPHIC_ZOOM
            const maxZoom = Number.isFinite(controls.maxZoom) && controls.maxZoom > 0
                ? controls.maxZoom
                : VIEW_MODE_MAX_ORTHOGRAPHIC_ZOOM
            camera.zoom = THREE.MathUtils.clamp(camera.zoom / scaleFactor, minZoom, maxZoom)
            camera.updateProjectionMatrix()
            controls.update()
            invalidate()
            return
        }

        const currentOffset = camera.position.clone().sub(orbitState.target)
        if (currentOffset.lengthSq() > 0.0001) {
            orbitState.spherical.setFromVector3(currentOffset)
        }

        const minDistance = controls.minDistance || 0.1
        const maxDistance = controls.maxDistance || orbitMaxDistance
        orbitState.spherical.radius = THREE.MathUtils.clamp(
            orbitState.spherical.radius * scaleFactor,
            minDistance,
            maxDistance
        )

        camera.position
            .setFromSpherical(orbitState.spherical)
            .add(orbitState.target)
        camera.lookAt(orbitState.target)
        controls.target.copy(orbitState.target)
        controls.update()
        invalidate()
    }, [invalidate, orbitMaxDistance])

    useEffect(() => {
        const command = cameraOrbitCommand
        if (!command) return

        const controls = controlsRef.current
        if (!controls) return

        const orbitState = externalOrbitRef.current

        if (command.phase === "start") {
            objectEditTransitionRef.current.active = false
            orbitState.snapshot = {
                position: controls.object.position.clone(),
                target: controls.target.clone(),
                zoom: controls.object.isOrthographicCamera ? controls.object.zoom : undefined,
                enabled: controls.enabled,
            }
            orbitState.target.copy(controls.target)

            const offset = controls.object.position.clone().sub(orbitState.target)
            if (offset.lengthSq() < 0.0001) {
                offset.set(0, 0, 1.5)
            }

            orbitState.spherical.setFromVector3(offset)
            orbitState.spherical.makeSafe()
            orbitState.active = true
            controls.enabled = true
            setIsCameraOrbiting(true)
            invalidate()
            return
        }

        if (command.phase === "move") {
            const deltaX = command.deltaX ?? 0
            const deltaY = command.deltaY ?? 0
            applyExternalOrbitDelta(controls, deltaX, deltaY, command.sensitivity ?? 0.006)
            return
        }

        if (command.phase === "end" || command.phase === "cancel") {
            restoreExternalOrbit(controls, command.restore !== false)
        }
    }, [applyExternalOrbitDelta, cameraOrbitCommand, invalidate, restoreExternalOrbit, setIsCameraOrbiting])

    useEffect(() => {
        if (!isCameraOrbiting) return

        const canvas = gl.domElement
        const controls = controlsRef.current
        if (!canvas || !controls) return

        const previousCursor = canvas.style.cursor
        const previousTouchAction = canvas.style.touchAction
        let activePointerId = null
        const activePointers = new Map()
        let lastPointer = { x: 0, y: 0 }
        let lastPinchDistance = null

        const stopScenePointerEvent = (event) => {
            event.preventDefault()
            event.stopPropagation()
            event.stopImmediatePropagation?.()
        }

        const getPinchDistance = () => {
            const pointers = [...activePointers.values()]
            if (pointers.length < 2) return null
            return Math.hypot(
                pointers[0].x - pointers[1].x,
                pointers[0].y - pointers[1].y
            )
        }

        const releasePointer = (event) => {
            if (!activePointers.has(event.pointerId)) return
            stopScenePointerEvent(event)
            if (canvas.hasPointerCapture?.(event.pointerId)) {
                canvas.releasePointerCapture(event.pointerId)
            }
            activePointers.delete(event.pointerId)
            lastPinchDistance = activePointers.size >= 2 ? getPinchDistance() : null

            if (activePointers.size === 1) {
                const [pointerId, pointer] = [...activePointers.entries()][0]
                activePointerId = pointerId
                lastPointer = { x: pointer.x, y: pointer.y }
                return
            }

            activePointerId = null
            if (activePointers.size === 0) {
                setCanvasPointerStyle(canvas, VIEW_MODE_CURSOR)
            }
        }

        const handlePointerDown = (event) => {
            if (event.button !== undefined && event.button !== 0) return

            stopScenePointerEvent(event)
            activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
            canvas.setPointerCapture?.(event.pointerId)
            setCanvasPointerStyle(canvas, VIEW_MODE_ACTIVE_CURSOR)

            if (activePointers.size >= 2) {
                activePointerId = null
                lastPinchDistance = getPinchDistance()
                return
            }

            activePointerId = event.pointerId
            lastPointer = { x: event.clientX, y: event.clientY }
            lastPinchDistance = null
        }

        const handlePointerMove = (event) => {
            if (!activePointers.has(event.pointerId)) return

            stopScenePointerEvent(event)
            activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })

            if (activePointers.size >= 2) {
                const pinchDistance = getPinchDistance()
                if (pinchDistance && lastPinchDistance) {
                    applyExternalOrbitZoom(controls, lastPinchDistance / pinchDistance)
                }
                lastPinchDistance = pinchDistance
                return
            }

            if (activePointerId === null) {
                activePointerId = event.pointerId
                lastPointer = { x: event.clientX, y: event.clientY }
                return
            }

            const deltaX = event.clientX - lastPointer.x
            const deltaY = event.clientY - lastPointer.y
            lastPointer = { x: event.clientX, y: event.clientY }
            applyExternalOrbitDelta(controls, deltaX, deltaY)
        }

        const handlePointerUp = (event) => {
            releasePointer(event)
        }

        const handleWheel = (event) => {
            stopScenePointerEvent(event)
            applyExternalOrbitZoom(
                controls,
                Math.exp(event.deltaY * VIEW_MODE_WHEEL_ZOOM_SENSITIVITY)
            )
        }

        const handleKeyDown = (event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            restoreExternalOrbit(controls, true)
            send(OUTBOUND.VIEW_MODE_EXIT, { reason: 'escape' })
        }

        setCanvasPointerStyle(canvas, VIEW_MODE_CURSOR, 'none')
        canvas.addEventListener('pointerdown', handlePointerDown, true)
        canvas.addEventListener('pointermove', handlePointerMove, true)
        canvas.addEventListener('pointerup', handlePointerUp, true)
        canvas.addEventListener('pointercancel', handlePointerUp, true)
        canvas.addEventListener('wheel', handleWheel, { capture: true, passive: false })
        window.addEventListener('keydown', handleKeyDown, true)

        return () => {
            for (const pointerId of activePointers.keys()) {
                if (canvas.hasPointerCapture?.(pointerId)) {
                    canvas.releasePointerCapture(pointerId)
                }
            }
            canvas.removeEventListener('pointerdown', handlePointerDown, true)
            canvas.removeEventListener('pointermove', handlePointerMove, true)
            canvas.removeEventListener('pointerup', handlePointerUp, true)
            canvas.removeEventListener('pointercancel', handlePointerUp, true)
            canvas.removeEventListener('wheel', handleWheel, true)
            window.removeEventListener('keydown', handleKeyDown, true)
            setCanvasPointerStyle(canvas, previousCursor, previousTouchAction)
        }
    }, [applyExternalOrbitDelta, applyExternalOrbitZoom, gl, isCameraOrbiting, restoreExternalOrbit, send])

    const centerCameraOnItem = useCallback((itemId, animated = true) => {
        const controls = controlsRef.current
        if (!controls) return
        if (objectEditTransitionRef.current.active) return

        const targetItem = items.find((sceneItem) => sceneItem.id === itemId)
        if (!targetItem) return

        const collider = colliderBoxes.get(itemId)
        const center = collider
            ? collider.getCenter(new THREE.Vector3())
            : new THREE.Vector3(targetItem.position[0], targetItem.position[1], targetItem.position[2])

        const nextPose = {
            position: new THREE.Vector3(center.x, center.y, controls.object.position.z),
            target: new THREE.Vector3(center.x, center.y, controls.target.z),
            zoom: controls.object.isOrthographicCamera ? controls.object.zoom : undefined,
        }

        if (!animated) {
            controls.object.position.copy(nextPose.position)
            controls.target.copy(nextPose.target)
            if (controls.object.isOrthographicCamera && typeof nextPose.zoom === "number") {
                controls.object.zoom = nextPose.zoom
                controls.object.updateProjectionMatrix()
            }
            controls.update()
            invalidate()
            return
        }

        startObjectEditCameraTransition(controls, nextPose, 320, () => {
            controls.update()
        })
    }, [items, invalidate, startObjectEditCameraTransition])

    useEffect(() => {
        const currentIds = new Set(items.map((sceneItem) => sceneItem.id).filter(Boolean))
        const prevIds = prevItemIdsRef.current

        if (prevIds.size === 0) {
            prevItemIdsRef.current = currentIds
            return
        }

        const addedIds = []
        currentIds.forEach((id) => {
            if (!prevIds.has(id)) {
                addedIds.push(id)
            }
        })
        let removedCount = 0
        prevIds.forEach((id) => {
            if (!currentIds.has(id)) {
                removedCount += 1
            }
        })

        prevItemIdsRef.current = currentIds

        if (movingItemId || isObjectEditModeActive) return
        if (addedIds.length !== 1 || removedCount !== 0) return

        requestAnimationFrame(() => {
            centerCameraOnItem(addedIds[0], true)
        })
    }, [items, movingItemId, isObjectEditModeActive, centerCameraOnItem])

    useEffect(() => {
        const controls = controlsRef.current
        if (!controls) return
        const prevState = objectEditPrevStateRef.current
        const nowActive = isObjectEditModeActive && !!objectEditModeParentId

        if (nowActive && (!prevState.active || prevState.parentId !== objectEditModeParentId)) {
            const bounds = computeObjectEditBounds(objectEditModeParentId)
            if (!bounds) return

            if (!objectEditCameraSnapshotRef.current) {
                objectEditCameraSnapshotRef.current = {
                    position: controls.object.position.clone(),
                    target: controls.target.clone(),
                    zoom: controls.object.isOrthographicCamera ? controls.object.zoom : undefined,
                    enabled: controls.enabled,
                }
            }

            controls.enabled = false
            const nextPose = computeObjectEditCameraPose(controls, bounds)
            startObjectEditCameraTransition(controls, nextPose, 480, () => {
                controls.enabled = false
                controls.update()
            })
        }

        if (!nowActive && prevState.active && objectEditCameraSnapshotRef.current) {
            const snapshot = objectEditCameraSnapshotRef.current
            controls.enabled = false
            startObjectEditCameraTransition(controls, {
                position: snapshot.position,
                target: snapshot.target,
                zoom: snapshot.zoom,
            }, 420, () => {
                if (controls.object.isOrthographicCamera && typeof snapshot.zoom === "number") {
                    controls.object.zoom = snapshot.zoom
                    controls.object.updateProjectionMatrix()
                }
                controls.enabled = snapshot.enabled ?? true
                controls.update()
                objectEditCameraSnapshotRef.current = null
            })
        }

        objectEditPrevStateRef.current = {
            active: nowActive,
            parentId: objectEditModeParentId ?? null,
        }
    }, [computeObjectEditBounds, computeObjectEditCameraPose, isObjectEditModeActive, objectEditModeParentId, startObjectEditCameraTransition])


    const quoteLines = useMemo(() => {
        // colliderBoxes is a mutable module-level map, so lastEdit is used to invalidate this memo.
        void lastEdit
        const intersectionsFound = [];
        if (items.length === 0) return intersectionsFound;

        if (!sceneObjectsGroup) return [];
        colliderBoxes.forEach((fromBox, fromKey) => {
            if (!fromBox) return;
            const from = fromBox.getCenter(new THREE.Vector3()).setY(fromBox.min.y) // punto di partenza del raycast (metà altezza del box)

            raycaster.set(from, new THREE.Vector3(0, -1, 0));

            let checkFloor = true;
            colliderBoxes.forEach((box, key) => {
                if (fromBox.intersectsBox(box)) return; // se il box interseca il box di partenza, lo saltiamo (es. mensole dentro un armadio)


                if (!box || key === fromKey) return;
                const intersectsBox = raycaster.ray.intersectBox(box, new THREE.Vector3());

                const distance = intersectsBox ? intersectsBox.distanceTo(from) : null;
                if (intersectsBox) {
                    checkFloor = false;
                }
                if (distance !== null && distance > 0.2) {
                    // intersectionsFound.push({ boxKey: key, intersectsBox, distance });
                    // intersectionsFound.push({ from, to: intersectsBox, distance });
                }

            });


            const testBox = new THREE.Box3(new THREE.Vector3(from.x - 10, -0.1, from.z - 10), new THREE.Vector3(from.x + 10, 0, from.z + 10));


            if (checkFloor) {
                raycaster.set(from, new THREE.Vector3(0, -1, 0));
                const intersectsTestBox = raycaster.ray.intersectBox(testBox, new THREE.Vector3());
                const distance = intersectsTestBox ? intersectsTestBox.distanceTo(from) : null;

                if (distance !== null && distance > 0.05) {
                    intersectionsFound.push({ from, to: intersectsTestBox, distance });
                }
            }

            // from.setX(fromBox.max.x).setY(fromBox.min.y);

            const horizontalFrom = from.clone().setX(fromBox.max.x);
            const horizontalRay = new THREE.Ray(
                horizontalFrom.clone().setX(fromBox.max.x - 0.01),
                new THREE.Vector3(1, 0, 0)
            );

            let nearestHit = null;
            let nearestDistance = Infinity;

            colliderBoxes.forEach((box, key) => {
                if (!box || key === fromKey) return;

                const hit = horizontalRay.intersectBox(box, new THREE.Vector3());
                if (!hit) return;

                const distance = hit.distanceTo(horizontalFrom);
                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearestHit = hit.clone();
                }
            });

            if (nearestHit && nearestDistance > 0.05) {
                intersectionsFound.push({ from: horizontalFrom, to: nearestHit, distance: nearestDistance });
            }





            // const intersects = raycaster.intersectObjects(sceneObjectsGroupRef.current.children, true);
            // if (intersects.length > 0) {
            //     const intersect = intersects[0];
            //     console.log("Intersezione con box:", box);
            //     console.log("Intersezione trovata con oggetto:", intersect.object);

            //     intersect.object.material.color.set('red'); // evidenzia l'oggetto intersectato cambiandone il colore
            // }


            // if (intersects.length > 0) {
            //     console.log("Intersezione con box:", box)
            // }
        });

        return distributeOverlappingQuoteLines(intersectionsFound);
    }, [items, raycaster, sceneObjectsGroup, lastEdit]);



    useFrame(() => {
        const controls = controlsRef.current
        if (!controls) return

        const transition = objectEditTransitionRef.current
        if (transition.active) {
            const elapsed = performance.now() - transition.startTime
            const rawProgress = Math.min(elapsed / Math.max(transition.duration, 1), 1)
            const easedProgress = rawProgress < 0.5
                ? 4 * rawProgress * rawProgress * rawProgress
                : 1 - Math.pow(-2 * rawProgress + 2, 3) / 2

            controls.object.position.lerpVectors(transition.fromPos, transition.toPos, easedProgress)
            controls.target.lerpVectors(transition.fromTarget, transition.toTarget, easedProgress)

            if (controls.object.isOrthographicCamera) {
                controls.object.zoom = THREE.MathUtils.lerp(transition.fromZoom, transition.toZoom, easedProgress)
                controls.object.updateProjectionMatrix()
            }

            controls.update()

            if (rawProgress >= 1) {
                transition.active = false
                const done = transition.onComplete
                transition.onComplete = null
                if (done) done()
                invalidate()
            } else {
                invalidate()
            }

            return
        }

        if (externalOrbitRef.current.active) return

        if (isObjectEditModeActive) return

        // Perspective must remain frontal and slide on X/Y.
        // Keep target.x/y aligned with camera.x/y to avoid residual tilt after ortho pan.
        if (cameraType === "perspective") {
            const c = controls.object.position
            const t = controls.target
            const eps = 0.0001
            if (Math.abs(t.x - c.x) > eps || Math.abs(t.y - c.y) > eps) {
                t.x = c.x
                t.y = c.y
                controls.update()
            }
        }
    })

    return (
        <>

            {lightingPreset === 'none' && <NoEnvironment bBox={sceneBox} />}

            {lightingPreset === 'studio' && <StudioLight bBox={sceneBox} />}
            {["daylight", "nightlight"].includes(lightingPreset) && <DynamicLight sceneBox={sceneBox} preset={lightingPreset} />}
            {lightingPreset !== 'none' && (
                <group>
                    <RoomStandard bBox={sceneBox} />
                </group>
            )}






            <group ref={setSceneGroupRef}>
                {items.map((item, index) => lightingPreset == "none" ? (
                    // <MovingObject key={index} model={item.model} position={item.position} minY={item.minY} snaps={item.snaps} maxY={item.maxY} items={item.items} item={item} />
                    <MovingItem key={item.id ?? index} model={item.model} position={item.position} minY={item.minY} snaps={item.snaps} maxY={item.maxY} items={item.items} item={item} />
                ) : (
                    <MovingItem key={item.id ?? index} model={item.model} position={item.position} minY={item.minY} snaps={item.snaps} maxY={item.maxY} items={item.items} item={item} />
                ))}
            </group>


            {/* {Array.from(dropZoneBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.box.max.x - box.box.min.x, box.box.max.y - box.box.min.y, box.box.max.z - box.box.min.z]} position={[box.box.min.x + (box.box.max.x - box.box.min.x) / 2, box.box.min.y + (box.box.max.y - box.box.min.y) / 2, box.box.min.z + (box.box.max.z - box.box.min.z) / 2]}>
                    <meshBasicMaterial color="green" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}
            {/* {dropZoneBoxes && Array.from(dropZoneBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.box.max.x - box.box.min.x, box.box.max.y - box.box.min.y, box.box.max.z - box.box.min.z]} position={[box.box.min.x + (box.box.max.x - box.box.min.x) / 2, box.box.min.y + (box.box.max.y - box.box.min.y) / 2, box.box.min.z + (box.box.max.z - box.box.min.z) / 2]}>
                    <meshBasicMaterial color="green" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(helpersBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" opacity={1} />
                </Box>
            ))} */}
            {/*  

            
            {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}
            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {/* {Array.from(colliderBoxes.entries()).map(([index, box]) => (
                <Box key={index} args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]} position={[box.min.x + (box.max.x - box.min.x) / 2, box.min.y + (box.max.y - box.min.y) / 2, box.min.z + (box.max.z - box.min.z) / 2]}>
                    <meshBasicMaterial color="blue" wireframe opacity={0.5} transparent />
                </Box>
            ))} */}

            {!movingItemId && !isCameraOrbiting && <DimensionsHelper labelSize={0.05} items={items} targetRef={sceneObjectsGroupRef} color="black" gap={0.2} />}



            {/* {items.map((parent, index) => parent.items && parent.items.length > 0 ?
                parent.items.map((item, index) => (
                    <MovingObject enableMovement={false} key={index} model={item.model} position={[parent.position[0] + item.position[0], parent.position[1] + item.position[1], parent.position[2] + item.position[2]]} minY={item.minY} snaps={item.snaps} maxY={item.maxY} />
                )) : null)} */}

            {/* <Mensola position={[0, 0, 0]} scale={1} /> */}
            {/* <MovingObject model="spalliera" position={[0, 0, 0]} />
            <MovingObject model="spalliera" position={[1, 0, 0]} />
            <MovingObject model="spalliera-base" position={[1, 0, 0]} />
            <MovingObject model="spalliera-base" position={[2, 0, 0]} />
            <MovingObject model="raccordo60" position={[5, 0, 0]} />
            <MovingObject model="mensola60" position={[.025, .025, .025]} />
            <MovingObject model="mensola60" position={[.025, .112, .025]} /> */}

            {/* <DraggableBox position={[2, 0.5, 0]} /> */}


            {!isCameraOrbiting && quoteLines.map((line, index) => (
                <DimensionLine
                    key={index}
                    start={line.from}
                    end={line.to}
                    offset={line.offset}
                    color="black"
                    label={`${Math.round(line.distance * 100)} cm`}
                    labelSize={0.05}
                />
            ))}
            <OrbitControls
                ref={setControlsRef}
                // enabled={!movingObject}
                enableDamping
                dampingFactor={1}
                zoomSpeed={0.5}
                rotateSpeed={0.8}
                enableRotate={false}
                enablePan={!isCameraOrbiting}
                minPolarAngle={CAMERA_ORBIT_MIN_POLAR}
                maxPolarAngle={CAMERA_ORBIT_MAX_POLAR}
                minAzimuthAngle={CAMERA_ORBIT_MIN_AZIMUTH}
                maxAzimuthAngle={CAMERA_ORBIT_MAX_AZIMUTH}
                maxDistance={orbitMaxDistance}
                minDistance={1.5}
                minZoom={100}

                touches={
                    {
                        ONE: THREE.TOUCH.PAN,
                        TWO: THREE.TOUCH.DOLLY_ROTATE,
                    }
                }
                // enableZoom={cameraType === "perspective" && lightingPreset !== "none"}
                mouseButtons={
                    cameraType === "perspective" && lightingPreset !== "none"
                        ? {
                            LEFT: THREE.MOUSE.ROTATE,
                            MIDDLE: THREE.MOUSE.DOLLY,
                            RIGHT: THREE.MOUSE.PAN,
                        }
                        : {
                            // quando rotate è off, il sinistro fa PAN
                            LEFT: THREE.MOUSE.PAN,
                            MIDDLE: THREE.MOUSE.DOLLY,
                            RIGHT: THREE.MOUSE.PAN,
                        }
                }

            />



        </>
    )
}
