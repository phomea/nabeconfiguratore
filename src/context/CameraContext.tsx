import { CameraTypes, cameraConfig } from "../config/camera";

import React from "react";

export type CameraOrbitCommand = {
    id: number;
    phase: "start" | "move" | "end" | "cancel";
    deltaX?: number;
    deltaY?: number;
    sensitivity?: number;
    restore?: boolean;
};

type CameraContextType = {
    cameraType: CameraTypes;
    toggleCamera: () => void;
    /** Incremental zoom request: positive = zoom in, negative = zoom out. Resets to 0 after consumption. */
    zoomDelta: number;
    setZoomDelta: React.Dispatch<React.SetStateAction<number>>;
    cameraOrbitCommand: CameraOrbitCommand | null;
    sendCameraOrbitCommand: (command: Omit<CameraOrbitCommand, "id">) => void;
    isCameraOrbiting: boolean;
    setIsCameraOrbiting: React.Dispatch<React.SetStateAction<boolean>>;
};

export const CameraContext = React.createContext<CameraContextType>({
    cameraType: cameraConfig.defaultType,
    toggleCamera: () => { },
    zoomDelta: 0,
    setZoomDelta: () => { },
    cameraOrbitCommand: null,
    sendCameraOrbitCommand: () => { },
    isCameraOrbiting: false,
    setIsCameraOrbiting: () => { },
});

export const CameraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cameraType, setCameraType] = React.useState<CameraTypes>(cameraConfig.defaultType);
    const [zoomDelta, setZoomDelta] = React.useState(0);
    const [cameraOrbitCommand, setCameraOrbitCommand] = React.useState<CameraOrbitCommand | null>(null);
    const [isCameraOrbiting, setIsCameraOrbiting] = React.useState(false);
    const cameraOrbitSeqRef = React.useRef(0);

    const toggleCamera = React.useCallback(() => {
        setCameraType((prev) => (prev === "perspective" ? "orthographic" : "perspective"));
    }, []);

    const sendCameraOrbitCommand = React.useCallback((command: Omit<CameraOrbitCommand, "id">) => {
        cameraOrbitSeqRef.current += 1;
        setCameraOrbitCommand({
            ...command,
            id: cameraOrbitSeqRef.current,
        });
    }, []);

    const value = React.useMemo(
        () => ({
            cameraType,
            toggleCamera,
            zoomDelta,
            setZoomDelta,
            cameraOrbitCommand,
            sendCameraOrbitCommand,
            isCameraOrbiting,
            setIsCameraOrbiting,
        }),
        [cameraType, toggleCamera, zoomDelta, cameraOrbitCommand, sendCameraOrbitCommand, isCameraOrbiting]
    );

    return (
        <CameraContext.Provider value={value}>
            {children}
        </CameraContext.Provider>
    );
};

export const useCameraContext = () => React.useContext(CameraContext);
