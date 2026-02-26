

type CameraContextType = {
    cameraType: "perspective" | "orthographic";
    toggleCamera: () => void;
    Camera: React.ComponentType;
}

import { OrthographicCamera, PerspectiveCamera } from "@react-three/drei";

import React from "react";

export const CameraContext = React.createContext<CameraContextType>({
    cameraType: "perspective",
    toggleCamera: () => { },
    Camera: () => null
});


export const CameraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cameraType, setCameraType] = React.useState<"perspective" | "orthographic">("perspective");

    const toggleCamera = () => {
        setCameraType((prevType) => (prevType === "perspective" ? "orthographic" : "perspective"));
    };

    const Camera = React.useMemo(() => {
        if (cameraType === "perspective") {
            return () => (
                <PerspectiveCamera
                    makeDefault
                    position={[-2, 1, 3]}
                    fov={50}
                />
            );
        } else {
            return () => (
                <OrthographicCamera
                    makeDefault
                    near={0.001}
                    far={100}
                    zoom={200}          // puoi aumentare/diminuire per avere lo stesso “ingrandimento”
                    position={[0, 0, 3]}  // frontale rispetto alla scena (0,0,0)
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
