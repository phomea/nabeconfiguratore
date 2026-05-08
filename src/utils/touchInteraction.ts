import { useEffect } from "react";

const DOUBLE_TAP_WINDOW_MS = 320;
const DOUBLE_TAP_DISTANCE_PX = 32;
const TOUCH_SUPPRESSION_MS = 380;
const SINGLE_TOUCH_HOLD_MS = 280;
const SINGLE_TOUCH_HOLD_MOVE_TOLERANCE_PX = 10;

type Point = {
  x: number;
  y: number;
  time: number;
};

type PointerLikeEvent = {
  clientX?: number;
  clientY?: number;
  pointerId?: number;
  pointerType?: string;
  isPrimary?: boolean;
  nativeEvent?: PointerLikeEvent;
  sourceEvent?: PointerLikeEvent;
};

const activeTouches = new Map<number, Point>();
const pendingHolds = new Map<number, () => void>();
const subscribers = new Set<(reason: string) => void>();

let lastTouchEnd: Point | null = null;
let suppressTouchUntil = 0;

const getNow = () =>
  typeof performance !== "undefined" ? performance.now() : Date.now();

const getSourceEvent = (event?: PointerLikeEvent | null): PointerLikeEvent | null =>
  event?.nativeEvent ?? event?.sourceEvent ?? event ?? null;

const getPoint = (event?: PointerLikeEvent | null): Point => {
  const source = getSourceEvent(event);
  return {
    x: event?.clientX ?? source?.clientX ?? 0,
    y: event?.clientY ?? source?.clientY ?? 0,
    time: getNow(),
  };
};

const distanceBetween = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

const isCloseTap = (a: Point, b: Point) =>
  Math.abs(a.time - b.time) <= DOUBLE_TAP_WINDOW_MS &&
  distanceBetween(a, b) <= DOUBLE_TAP_DISTANCE_PX;

const suppressTouchInteractions = (reason: string) => {
  suppressTouchUntil = Math.max(suppressTouchUntil, getNow() + TOUCH_SUPPRESSION_MS);
  subscribers.forEach((subscriber) => subscriber(reason));
};

export const useTouchInteractionMonitor = () => {
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;

      const point = getPoint(event);
      activeTouches.set(event.pointerId, point);

      if (activeTouches.size > 1 || event.isPrimary === false) {
        suppressTouchInteractions("multi-touch");
        return;
      }

      if (lastTouchEnd && isCloseTap(point, lastTouchEnd)) {
        suppressTouchInteractions("double-tap");
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      if (!activeTouches.has(event.pointerId)) return;

      activeTouches.set(event.pointerId, getPoint(event));

      if (activeTouches.size > 1) {
        suppressTouchInteractions("multi-touch");
      }
    };

    const handlePointerEnd = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;

      lastTouchEnd = getPoint(event);
      activeTouches.delete(event.pointerId);
    };

    const handlePointerCancel = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;

      lastTouchEnd = getPoint(event);
      activeTouches.delete(event.pointerId);
      suppressTouchInteractions("touch-cancel");
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("pointermove", handlePointerMove, true);
    window.addEventListener("pointerup", handlePointerEnd, true);
    window.addEventListener("pointercancel", handlePointerCancel, true);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("pointermove", handlePointerMove, true);
      window.removeEventListener("pointerup", handlePointerEnd, true);
      window.removeEventListener("pointercancel", handlePointerCancel, true);
      activeTouches.clear();
      pendingHolds.clear();
    };
  }, []);
};

export const subscribeToTouchGestureCancel = (subscriber: (reason: string) => void) => {
  subscribers.add(subscriber);
  return () => {
    subscribers.delete(subscriber);
  };
};

export const isTouchPointerEvent = (event?: PointerLikeEvent | null) => {
  const source = getSourceEvent(event);
  return event?.pointerType === "touch" || source?.pointerType === "touch";
};

export const isTouchInteractionSuppressed = () => getNow() < suppressTouchUntil;

export const isSingleTouchGestureActive = () =>
  activeTouches.size <= 1 && !isTouchInteractionSuppressed();

export const shouldHandleSingleTouchPointer = (event?: PointerLikeEvent | null) => {
  if (!isTouchPointerEvent(event)) return true;

  const source = getSourceEvent(event);
  if (event?.isPrimary === false || source?.isPrimary === false) return false;
  if (isTouchInteractionSuppressed()) return false;

  return activeTouches.size <= 1;
};

export const startSingleTouchHold = (
  event: PointerLikeEvent | null | undefined,
  action: () => void,
  options: { delayMs?: number; moveTolerancePx?: number } = {}
) => {
  const source = getSourceEvent(event);
  if (!isTouchPointerEvent(event)) return null;
  if (!shouldHandleSingleTouchPointer(event)) return null;
  if (typeof source?.pointerId !== "number") return null;

  const pointerId = source.pointerId;
  if (pendingHolds.has(pointerId)) return null;

  const startPoint = getPoint(event);
  const delayMs = options.delayMs ?? SINGLE_TOUCH_HOLD_MS;
  const moveTolerancePx = options.moveTolerancePx ?? SINGLE_TOUCH_HOLD_MOVE_TOLERANCE_PX;
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let unsubscribe: (() => void) | null = null;

  const cleanup = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (pendingHolds.get(pointerId) === cancel) {
      pendingHolds.delete(pointerId);
    }
    unsubscribe?.();
    unsubscribe = null;
    window.removeEventListener("pointerdown", handlePointerDown, true);
    window.removeEventListener("pointermove", handlePointerMove, true);
    window.removeEventListener("pointerup", handlePointerEnd, true);
    window.removeEventListener("pointercancel", handlePointerEnd, true);
  };

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    cleanup();
  };

  const shouldCancelForPointer = (pointerEvent: PointerEvent) => {
    if (pointerEvent.pointerType !== "touch") return false;
    if (pointerEvent.pointerId !== pointerId) return true;
    return distanceBetween(startPoint, getPoint(pointerEvent)) > moveTolerancePx;
  };

  function handlePointerDown(pointerEvent: PointerEvent) {
    if (pointerEvent.pointerType === "touch" && pointerEvent.pointerId !== pointerId) {
      cancel();
    }
  }

  function handlePointerMove(pointerEvent: PointerEvent) {
    if (activeTouches.size > 1 || shouldCancelForPointer(pointerEvent)) {
      cancel();
    }
  }

  function handlePointerEnd(pointerEvent: PointerEvent) {
    if (pointerEvent.pointerType !== "touch") return;
    if (pointerEvent.pointerId === pointerId || activeTouches.size === 0) {
      cancel();
    }
  }

  const complete = () => {
    if (cancelled) return;
    const currentPoint = activeTouches.get(pointerId);
    if (
      !currentPoint ||
      activeTouches.size !== 1 ||
      isTouchInteractionSuppressed() ||
      distanceBetween(startPoint, currentPoint) > moveTolerancePx
    ) {
      cancel();
      return;
    }

    cancelled = true;
    cleanup();
    action();
  };

  unsubscribe = subscribeToTouchGestureCancel(cancel);
  pendingHolds.set(pointerId, cancel);
  window.addEventListener("pointerdown", handlePointerDown, true);
  window.addEventListener("pointermove", handlePointerMove, true);
  window.addEventListener("pointerup", handlePointerEnd, true);
  window.addEventListener("pointercancel", handlePointerEnd, true);
  timer = setTimeout(complete, delayMs);

  return cancel;
};
