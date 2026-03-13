import { useMemo, useState } from "react";

import BottomBar from "./BottomBar";
import ItemsBar from "./ItemsBar";
import PerformanceDebugPanel from "./PerformanceDebugPanel";
import Searchbar from "./Searchbar";
import Toolbar from "./Toolbar";
import useDevice from "../hooks/useDevice";
import { useItems } from "../context/ItemsContext";

type MobilePanels = {
    search: boolean;
    tools: boolean;
    visuals: boolean;
    actions: boolean;
    cart: boolean;
}

const defaultMobilePanels: MobilePanels = {
    search: false,
    tools: true,
    visuals: true,
    actions: false,
    cart: false,
}

const UiMain = () => {
    const embed = window.$_GET['embed'] === 'true';
    const canShowDebug = import.meta.env.DEV || window.$_GET['debug'] === 'true';
    const { isMobile } = useDevice()
    const { isObjectEditModeActive, objectEditModeParentId, exitObjectEditMode, items } = useItems()
    const [mobilePanels, setMobilePanels] = useState<MobilePanels>(defaultMobilePanels)
    const activeObjectName = useMemo(
        () => items.find((item) => item.id === objectEditModeParentId)?.name ?? "Oggetto",
        [items, objectEditModeParentId]
    )

    const canShowSearch = !embed
    const canShowToolbar = !embed
    const canShowCart = !embed
    const canShowBottomBar = !embed;

    const showSearch = canShowSearch && (!isMobile || mobilePanels.search)
    const showToolbar = canShowToolbar && (!isMobile || mobilePanels.tools)
    const showMainControls = !isMobile || mobilePanels.visuals
    const showEditControls = !isMobile || mobilePanels.actions
    const showCart = !isMobile || mobilePanels.cart

    const mobileSwitches = useMemo(() => {
        if (!isMobile) return []

        const entries = [
            canShowSearch ? { key: 'search' as const, label: 'Cerca' } : null,
            canShowToolbar ? { key: 'tools' as const, label: 'Tool' } : null,
            { key: 'visuals' as const, label: 'Vista' },
            { key: 'actions' as const, label: 'Azioni' },
            { key: 'cart' as const, label: 'Carrello' },
        ]

        return entries.filter(Boolean)
    }, [canShowSearch, canShowToolbar, isMobile])

    return (
        <>
            {/* {isMobile && mobileSwitches.length > 0 && (
                <div
                    className="fixed left-4 top-4 z-20 flex max-w-[75vw] flex-wrap gap-2 md:hidden"
                    style={{ paddingTop: 'max(env(safe-area-inset-top), 0px)' }}
                >
                    {mobileSwitches.map((entry) => {
                        if (!entry) return null
                        const active = mobilePanels[entry.key]

                        return (
                            <button
                                key={entry.key}
                                type="button"
                                onClick={() => {
                                    setMobilePanels((current) => ({
                                        ...current,
                                        [entry.key]: !current[entry.key],
                                    }))
                                }}
                                className={`rounded-full border px-3 py-1 text-xs shadow ${active ? 'bg-brand text-white border-brand' : 'bg-white/90 text-black border-gray-200'}`}
                            >
                                {entry.label}
                            </button>
                        )
                    })}
                </div>
            )} */}

            {isObjectEditModeActive && (
                <div className="fixed top-6 left-1/2 -translate-x-1/2 z-30">
                    <div className="flex items-center gap-2 rounded-full bg-white/95 border border-gray-200 shadow-2xl px-3 py-2">
                        <span className="text-xs text-gray-700 whitespace-nowrap">Modalita modifica: {activeObjectName}</span>
                        <button
                            type="button"
                            onClick={exitObjectEditMode}
                            className="px-3 py-1.5 rounded-full bg-brand text-white text-xs hover:opacity-90 cursor-pointer"
                        >
                            Esci
                        </button>
                    </div>
                </div>
            )}

            {!embed && (
                <>



                    {/* <Searchbar /> */}

                    <Toolbar isVisible={showToolbar} />
                    <BottomBar showMainControls={showMainControls} showEditControls={showEditControls} />

                    <ItemsBar isVisible={showCart} />

                </>
            )}

            {canShowDebug && <PerformanceDebugPanel />}
        </>
    );
}

export default UiMain;
