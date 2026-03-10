import { OrthographicCamera, PerspectiveCamera } from "@react-three/drei";
import React, { useCallback } from "react";

import { useMemo } from "react";

const useCamera = () => {
    // In questo hook puoi gestire la logica per il controllo della camera, se necessario
    // Ad esempio, potresti voler aggiungere un effetto di zoom o di rotazione basato sull'input dell'utente


    const [cameraType, setCameraType] = React.useState("orthographic");

    const toggleCamera = () => {
        setCameraType((prevType) => (prevType === "perspective" ? "orthographic" : "perspective"));
    };

    const Camera = useCallback(() => {
        if (cameraType === "perspective") {
            return (
                <PerspectiveCamera
                    makeDefault
                    position={[0, 0, 3]}
                    fov={50}
                    near={0.001}
                    far={100}
                />
            );
        } else {
            return (
                <OrthographicCamera
                    makeDefault

                    left={0}
                    right={0}
                    top={0}
                    bottom={0}
                    near={0.001}
                    far={100}
                    zoom={200}          // puoi aumentare/diminuire per avere lo stesso “ingrandimento”
                    position={[0, 0, 3]}  // frontale rispetto alla scena (0,0,0)
                />
            );
        }
    }, [cameraType]);

    return { cameraType, toggleCamera, Camera };
}
export default useCamera;