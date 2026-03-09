
type CameraContextType = {
    cameraType: CameraTypes;
    toggleCamera: () => void;
    Camera: React.ComponentType;
}

import { CameraTypes, cameraConfig } from "../config/camera";
import { OrthographicCamera, PerspectiveCamera } from "@react-three/drei";

import React from "react";
import { useThree } from "@react-three/fiber";

export const CameraContext = React.createContext<CameraContextType>({
    cameraType: cameraConfig.defaultType,
    toggleCamera: () => { },
    Camera: () => null
});

function CameraSetup() {
    const camera = useThree((s) => s.camera);
    React.useEffect(() => {
        if (!camera) return;
        camera.layers.enable(0);
        camera.layers.enable(1);
        camera.layers.enable(10);
    }, [camera]);
    return null;
}

export const CameraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cameraType, setCameraType] = React.useState<CameraTypes>(cameraConfig.defaultType);

    const toggleCamera = () => {
        setCameraType((prevType) => (prevType === "perspective" ? "orthographic" : "perspective"));
    };

    const Camera = React.useMemo(() => {
        if (cameraType === "perspective") {
            return () => (
                <>
                    <PerspectiveCamera
                        makeDefault
                        position={cameraConfig.perspective.position}
                        fov={cameraConfig.perspective.fov}
                    />
                    <CameraSetup />
                </>
            );
        } else {
            return () => (
                <>
                    <OrthographicCamera
                        makeDefault
                        near={cameraConfig.orthographic.near}
                        far={cameraConfig.orthographic.far}
                        zoom={cameraConfig.orthographic.zoom}
                        position={cameraConfig.orthographic.position}
                    />
                    <CameraSetup />
                </>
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
