import { CameraTypes, cameraConfig } from "../config/camera";

import React from "react";

type CameraContextType = {
    cameraType: CameraTypes;
    toggleCamera: () => void;
    /** Incremental zoom request: positive = zoom in, negative = zoom out. Resets to 0 after consumption. */
    zoomDelta: number;
    setZoomDelta: React.Dispatch<React.SetStateAction<number>>;
};

export const CameraContext = React.createContext<CameraContextType>({
    cameraType: cameraConfig.defaultType,
    toggleCamera: () => { },
    zoomDelta: 0,
    setZoomDelta: () => { },
});

export const CameraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cameraType, setCameraType] = React.useState<CameraTypes>(cameraConfig.defaultType);
    const [zoomDelta, setZoomDelta] = React.useState(0);

    const toggleCamera = React.useCallback(() => {
        setCameraType((prev) => (prev === "perspective" ? "orthographic" : "perspective"));
    }, []);

    const value = React.useMemo(
        () => ({ cameraType, toggleCamera, zoomDelta, setZoomDelta }),
        [cameraType, toggleCamera, zoomDelta]
    );

    return (
        <CameraContext.Provider value={value}>
            {children}
        </CameraContext.Provider>
    );
};

export const useCameraContext = () => React.useContext(CameraContext);
