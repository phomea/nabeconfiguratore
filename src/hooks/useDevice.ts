import { useEffect, useMemo, useState } from 'react'

const MOBILE_MAX_WIDTH = 820
const TABLET_MAX_WIDTH = 1180

export type DeviceSnapshot = {
  width: number
  height: number
  pixelRatio: number
  isCoarsePointer: boolean
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  deviceMemory?: number
  hardwareConcurrency?: number
  prefersReducedMotion: boolean
}

const getSnapshot = (): DeviceSnapshot => {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      pixelRatio: 1,
      isCoarsePointer: false,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      deviceMemory: undefined,
      hardwareConcurrency: undefined,
      prefersReducedMotion: false,
    }
  }

  const width = window.innerWidth
  const height = window.innerHeight
  const pixelRatio = window.devicePixelRatio || 1
  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false

  const isMobileByWidth = width <= MOBILE_MAX_WIDTH
  const isTabletByWidth = width > MOBILE_MAX_WIDTH && width <= TABLET_MAX_WIDTH

  const isMobile = isMobileByWidth || (isCoarsePointer && width <= 1024)
  const isTablet = !isMobile && (isTabletByWidth || (isCoarsePointer && width <= 1366))

  const navigatorInfo = window.navigator as Navigator & {
    deviceMemory?: number
  }

  return {
    width,
    height,
    pixelRatio,
    isCoarsePointer,
    isMobile,
    isTablet,
    isDesktop: !isMobile && !isTablet,
    deviceMemory: navigatorInfo.deviceMemory,
    hardwareConcurrency: navigatorInfo.hardwareConcurrency,
    prefersReducedMotion,
  }
}

export default function useDevice(): DeviceSnapshot {
  const [snapshot, setSnapshot] = useState<DeviceSnapshot>(() => getSnapshot())

  useEffect(() => {
    const update = () => setSnapshot(getSnapshot())
    const pointerQuery = window.matchMedia('(pointer: coarse)')
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const addMediaListener = (query: MediaQueryList, listener: () => void) => {
      if (query.addEventListener) {
        query.addEventListener('change', listener)
        return () => query.removeEventListener('change', listener)
      }
      query.addListener(listener)
      return () => query.removeListener(listener)
    }

    window.addEventListener('resize', update, { passive: true })
    window.addEventListener('orientationchange', update)
    const removePointerListener = addMediaListener(pointerQuery, update)
    const removeReducedMotionListener = addMediaListener(reducedMotionQuery, update)

    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
      removePointerListener()
      removeReducedMotionListener()
    }
  }, [])

  return useMemo(() => snapshot, [snapshot])
}
