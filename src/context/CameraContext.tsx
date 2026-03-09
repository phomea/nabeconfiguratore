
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

const PerspCamera = React.memo(function PerspCamera() {
    return (
        <>
            <PerspectiveCamera
                makeDefault
                position={cameraConfig.perspective.position}
                fov={cameraConfig.perspective.fov}
            />
            <CameraSetup />
        </>
    );
});

const OrthoCamera = React.memo(function OrthoCamera() {
    return (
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
});

export const CameraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cameraType, setCameraType] = React.useState<CameraTypes>(cameraConfig.defaultType);

    const toggleCamera = () => {
        setCameraType((prevType) => (prevType === "perspective" ? "orthographic" : "perspective"));
    };

    const Camera = cameraType === "perspective" ? PerspCamera : OrthoCamera;

    return (
        <CameraContext.Provider value={{ cameraType, toggleCamera, Camera }}>
            {children}
        </CameraContext.Provider>
    );
}

export const useCameraContext = () => React.useContext(CameraContext);
