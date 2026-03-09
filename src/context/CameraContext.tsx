import { CameraTypes, cameraConfig } from "../config/camera";

import React from "react";

type CameraContextType = {
    cameraType: CameraTypes;
    toggleCamera: () => void;
};

export const CameraContext = React.createContext<CameraContextType>({
    cameraType: cameraConfig.defaultType,
    toggleCamera: () => { },
});

export const CameraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cameraType, setCameraType] = React.useState<CameraTypes>(cameraConfig.defaultType);

    const toggleCamera = React.useCallback(() => {
        setCameraType((prev) => (prev === "perspective" ? "orthographic" : "perspective"));
    }, []);

    const value = React.useMemo(
        () => ({ cameraType, toggleCamera }),
        [cameraType, toggleCamera]
    );

    return (
        <CameraContext.Provider value={value}>
            {children}
        </CameraContext.Provider>
    );
};

export const useCameraContext = () => React.useContext(CameraContext);
