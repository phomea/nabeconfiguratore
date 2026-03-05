

type CameraContextType = {
    cameraType: CameraTypes;
    toggleCamera: () => void;
    Camera: React.ComponentType;
}

import { CameraTypes, cameraConfig } from "../config/camera";
import { OrthographicCamera, PerspectiveCamera } from "@react-three/drei";

import React from "react";

export const CameraContext = React.createContext<CameraContextType>({
    cameraType: cameraConfig.defaultType,
    toggleCamera: () => { },
    Camera: () => null
});


export const CameraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cameraType, setCameraType] = React.useState<CameraTypes>(cameraConfig.defaultType);

    const toggleCamera = () => {
        setCameraType((prevType) => (prevType === "perspective" ? "orthographic" : "perspective"));
    };

    const Camera = React.useMemo(() => {
        if (cameraType === "perspective") {
            return () => (
                <PerspectiveCamera
                    makeDefault
                    position={cameraConfig.perspective.position}
                    fov={cameraConfig.perspective.fov}
                />
            );
        } else {
            return () => (
                <OrthographicCamera
                    makeDefault
                    near={cameraConfig.orthographic.near}
                    far={cameraConfig.orthographic.far}
                    zoom={cameraConfig.orthographic.zoom}          // puoi aumentare/diminuire per avere lo stesso “ingrandimento”
                    position={cameraConfig.orthographic.position}  // frontale rispetto alla scena (0,0,0)
                />
            );
        }
    }, [cameraType]);

    return (
        <CameraContext.Provider value={{ cameraType, toggleCamera, Camera }}>
            {children}
        </CameraContext.Provider>
    );
}

export const useCameraContext = () => React.useContext(CameraContext);
