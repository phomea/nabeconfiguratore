import { useEffect, useState } from "react";

enum MessageType {
    UPDATE_CONFIG = "updateConfig",
    CONFIG_LOADED = "configLoaded",
    ERROR = "error"
}


const useWindowMessages = () => {
    const [callbacks, setCallbacks] = useState({});
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const handleMessage = (event) => {
            if (event.data.type.startsWith("configurator:")) {
                const type = event.data.type.replace("configurator:", "");
                if (callbacks[type]) {
                    callbacks[type](event.data.payload);
                }
            }
        };

        window.addEventListener('message', handleMessage);

        return () => {
            window.removeEventListener('message', handleMessage);
        };
    }, [callbacks]);

    const on = (type, callback) => {
        setCallbacks((prev) => ({ ...prev, [type]: callback }));
    };

    const sendWindowMessage = (type, payload) => {
        window.parent.postMessage({ type, payload }, '*');
    };

    const health = (event) => {
        if (event.data.type == "configurator:health") {
            alert("Health: ok");
        }
    }
    const init = () => {
        setReady(true);
    };
    useEffect(() => {
        if (ready) {
            sendWindowMessage("configurator:ready", { timestamp: Date.now() });
            window.addEventListener('message', health);
        }
        return () => {
            window.removeEventListener('message', health);
        };
    }, [ready]);
    return {
        init,
        onWindowMessage: on,
        sendWindowMessage

    }

};


export default useWindowMessages;