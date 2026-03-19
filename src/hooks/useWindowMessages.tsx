import { useCallback, useEffect, useRef } from "react";

import { MSG_PREFIX } from "../messaging";

type MessageCallback<T = unknown> = (payload: T) => void;
type Unsubscribe = () => void;

const useWindowMessages = () => {
    const callbacksRef = useRef<Map<string, Set<MessageCallback>>>(new Map());

    const send = useCallback(<T,>(type: string, payload: T) => {
        window.parent.postMessage({ type, payload }, "*");
    }, []);

    const on = useCallback(<T,>(type: string, callback: MessageCallback<T>): Unsubscribe => {
        const map = callbacksRef.current;
        if (!map.has(type)) {
            map.set(type, new Set());
        }
        const set = map.get(type)!;
        set.add(callback as MessageCallback);

        return () => {
            set.delete(callback as MessageCallback);
            if (set.size === 0) {
                map.delete(type);
            }
        };
    }, []);

    const off = useCallback((type: string, callback?: MessageCallback) => {
        const map = callbacksRef.current;
        if (callback) {
            map.get(type)?.delete(callback);
            if (map.get(type)?.size === 0) {
                map.delete(type);
            }
        } else {
            map.delete(type);
        }
    }, []);

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {

            console.log("Received message:", event.data);
            const data = event.data;
            if (!data || typeof data.type !== "string") return;
            if (!data.type.startsWith(MSG_PREFIX)) return;

            const callbacks = callbacksRef.current.get(data.type);
            if (callbacks) {
                // Support both formats:
                // New: { type, payload: { ... } }
                // Legacy: { type, ...fields } (payload fields at top level)
                const payload = data.payload !== undefined ? data.payload : data;
                callbacks.forEach((cb) => cb(payload));
            }
        };

        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    return { send, on, off };
};

export default useWindowMessages;
