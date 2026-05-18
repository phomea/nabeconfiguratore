import { EXTRA_MODELS, FONT_PRELOAD_CHARS, MODEL_BASE_PATH, PRELOAD_MODELS, PROP_MODELS, WOOD_TEXTURES } from "../config/assets";
import React from "react";
import { useProgress, useTexture } from "@react-three/drei";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { Suspense } from "react";
import { availableItems } from "../config/availableItems";
import { preloadFont } from "troika-three-text";
import { useEffect } from "react";
import { useGLTF } from "@react-three/drei";
import { useItems } from "./ItemsContext";
import { useLoader } from "@react-three/fiber";
import { useWindowMessageContext } from "./WindowMessageContext";
import { INBOUND, OUTBOUND } from "../messaging";

const collectRenderableModels = (items, modelNames = new Set<string>()) => {
    if (!Array.isArray(items)) return modelNames;

    items.forEach((item) => {
        if (!item || typeof item !== "object") return;

        if (item.model && item.model !== "mount-point" && item.type !== "object") {
            modelNames.add(item.model);
        }

        collectRenderableModels(item.items, modelNames);
        collectRenderableModels(item.helpers, modelNames);
        collectRenderableModels(item.variants, modelNames);

        if (Array.isArray(item.behaviors)) {
            item.behaviors.forEach((behavior) => collectRenderableModels(behavior.items, modelNames));
        }
    });

    return modelNames;
};

const Loading = ({ text = "Loading..." }) => {
    return (
        <div role="status" className="w-full h-full fixed top-0 left-0 items-center justify-center flex flex-col gap-2">
            <svg aria-hidden="true" className="w-8 h-8 text-neutral-tertiary animate-spin fill-brand" viewBox="0 0 100 101" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z" fill="currentColor" />
                <path d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z" fill="currentFill" />
            </svg>
            <span className="text-white">{text}</span>
        </div>
    );
}


export const PreloadContext = ({ children }) => {
    const { active, loaded, progress, total } = useProgress();

    const [initialPreload, setInitialPreload] = React.useState(false);
    const loadScene3D = () => import('../Scene3D')

    const { setAvailableItems } = useItems();
    const embed = window.$_GET['embed'] === 'true';

    const [initDone, setInitDone] = React.useState(false);

    const { send, on } = useWindowMessageContext();

    useEffect(() => {
        if (initDone) {
            send(OUTBOUND.READY, { timestamp: Date.now() });
        }
    }, [initDone, send]);

    useEffect(() => {
        if (embed) {
            const unsub = on(INBOUND.SET_AVAILABLE_ITEMS, (payload) => {
                setAvailableItems(payload.items);
                setInitDone(true);
            });
            send(OUTBOUND.INIT, { timestamp: Date.now() });
            return unsub;
        } else {
            setInitDone(true);
        }
    }, [embed, send, on, setAvailableItems]);

    useEffect(() => {
        loadScene3D();

        const modelNames = collectRenderableModels(availableItems);
        PRELOAD_MODELS.forEach(model => modelNames.add(model));

        modelNames.forEach(model => {
            useLoader.preload(GLTFLoader, `${MODEL_BASE_PATH}/${model}.glb`);
        });


        // Prop & extra models
        PROP_MODELS.forEach(m => useGLTF.preload(`/assets/models/${m}.glb`));
        EXTRA_MODELS.forEach(m => useGLTF.preload(`/assets/${m}.glb`));

        // Textures
        useTexture.preload(Object.values(WOOD_TEXTURES));

        // Font (used by <Text> in DimensionLine)
        preloadFont(
            { characters: FONT_PRELOAD_CHARS },
            () => { /* font ready */ }
        );

    }, []);

    useEffect(() => {
        if (initialPreload) return;
        if (!initDone) return;
        if (!active && total > 0 && loaded === total) {
            setInitialPreload(true);
        }
    }, [active, loaded, total, initialPreload]);

    return (
        <>
            {initialPreload ?
                <Suspense fallback={<Loading text="" />}>
                    {children}
                </Suspense> : (
                    <Loading text={`Loading... (${loaded}/${total})`} />
                )}
        </>
    );


}
