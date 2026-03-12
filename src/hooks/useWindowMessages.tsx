import { useCallback, useEffect, useRef, useState } from "react";

type WindowMessageCallback = (payload: unknown) => void;

const useWindowMessages = () => {
    const callbacksRef = useRef<Record<string, WindowMessageCallback>>({});
    const [ready, setReady] = useState(false);

    const sendWindowMessage = useCallback((type: string, payload: unknown) => {
        window.parent.postMessage({ type, payload }, "*");

    }, []);

    const on = useCallback((type: string, callback: WindowMessageCallback) => {
        callbacksRef.current[type] = callback;
    }, []);
    const off = useCallback((type: string) => {
        delete callbacksRef.current[type];
    }, []);

    const init = useCallback(() => {
        setReady(true);
    }, []);

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {


            const data = event.data;
            if (!data || typeof data.type !== "string") return;
            if (!data.type.startsWith("configurator:")) return;



            const type = data.type.replace("configurator:", "");
            const callback = callbacksRef.current[type];

            if (callback) {
                callback(data);
            }
        };

        window.addEventListener("message", handleMessage);
        return () => {
            window.removeEventListener("message", handleMessage);
        };
    }, []);

    useEffect(() => {
        if (!ready) return;

        const handleHealth = (event: MessageEvent) => {
            if (event.data?.type === "configurator:health") {
                alert("Health: ok");
            }
        };

        // sendWindowMessage("configurator:ready", { timestamp: Date.now() });
        window.addEventListener("message", handleHealth);

        return () => {
            window.removeEventListener("message", handleHealth);
        };
    }, [ready, sendWindowMessage]);

    return {
        init,
        onWindowMessage: on,
        sendWindowMessage,
    };
};

export default useWindowMessages;
