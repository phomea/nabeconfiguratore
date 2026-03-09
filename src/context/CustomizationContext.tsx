import * as THREE from "three";

import React from "react";

export interface CustomizationContextType {

    movingObject?: string | null;
    setMovingObject: (moving: string | null) => void;
    startMovingPosition?: THREE.Vector3;
    offsetMovingPosition?: THREE.Vector3;

    setStartMovingPosition: (position: THREE.Vector3 | undefined) => void;

    selectedLibrary: "small" | "medium" | "large";
    setSelectedLibrary: (library: "small" | "medium" | "large") => void;

    lightingPreset: "none" | "studio" | "daylight" | "nightlight";
    setLightingPreset: (preset: "none" | "daylight" | "nightlight") => void;

    showQuotes: boolean;
    setShowQuotes: (show: boolean) => void;

    color: "wood" | "white";
    setColor: (color: "wood" | "white") => void;

}


const CustomizationContext = React.createContext<CustomizationContextType | undefined>(undefined);


export const CustomizationProvider: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
    const [selectedLibrary, setSelectedLibrary] = React.useState<"small" | "medium" | "large">("medium");
    const [lightingPreset, setLightingPreset] = React.useState<"none" | "studio" | "daylight" | "nightlight">("none");
    const [showQuotes, setShowQuotes] = React.useState<boolean>(false);
    const [color, setColor] = React.useState<"wood" | "white">("wood");

    const [movingObject, setMovingObject] = React.useState<string | null>(null);


    const contextValue = React.useMemo<CustomizationContextType>(() => ({
        selectedLibrary,
        setSelectedLibrary,
        lightingPreset,
        setLightingPreset,
        showQuotes,
        setShowQuotes,
        color,
        setColor,
        movingObject,
        setMovingObject,
    }), [selectedLibrary, lightingPreset, showQuotes, color, movingObject]);

    return (
        <CustomizationContext.Provider value={contextValue}>
            {children}
        </CustomizationContext.Provider>
    );
};

export const useCustomization = (): CustomizationContextType => {
    const context = React.useContext(CustomizationContext);
    if (!context) {
        throw new Error("useCustomization must be used within a CustomizationProvider");
    }
    return context;
};