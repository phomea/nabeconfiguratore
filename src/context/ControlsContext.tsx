import React, { useEffect, useMemo } from "react";

type ControlsContextType = {
    modifier: "none" | "shift" | "ctrl" | "alt";
    setModifier: React.Dispatch<React.SetStateAction<"none" | "shift" | "ctrl" | "alt">>;
}

const ControlsContext = React.createContext<ControlsContextType>({} as ControlsContextType);

export const ControlsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [modifier, setModifier] = React.useState<"none" | "shift" | "ctrl" | "alt">("none");

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.shiftKey) setModifier("shift");
            else if (event.ctrlKey) setModifier("ctrl");
            else if (event.altKey) setModifier("alt");
        };

        const handleKeyUp = () => {
            setModifier("none");
        };



        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);



        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
        };
    }, []);

    const value = useMemo(() => ({ modifier, setModifier }), [modifier]);

    return (
        <ControlsContext.Provider value={value}>
            {children}
        </ControlsContext.Provider>
    );
};

export const useControls = () => React.useContext(ControlsContext);