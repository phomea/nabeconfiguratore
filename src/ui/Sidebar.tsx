import Button from "./components/Button";
import { useCustomization } from "../context/CustomizationContext";

const Sidebar = () => {

    const { setSelectedLibrary, selectedLibrary, lightingPreset, setLightingPreset, showQuotes, setShowQuotes, color, setColor } = useCustomization();
    return (
        <div className="flex-1 bg-white text-gray-600 p-8 space-y-4 flex flex-col rounded-l-2xl shadow-2xl fixed top-0 right-0 h-screen w-120">
            <div>
                <h2 className="text-2xl font-bold">Libreria evolutiva</h2>
                <p className="text-gray-500">Il design modulare di Nabè permette di adattare la libreria per bambini a ogni fase della crescita.</p>
            </div>
            {/*
            <span className="text-xs font-bold text-brand">Scegli la tipologia</span>
              <div>
                <div className="grid grid-cols-3 gap-2">
                    <TypeChoice img="S" selected={selectedLibrary == "small"} onClick={() => {
                        setSelectedLibrary("small");
                    }} />
                    <TypeChoice img="M" selected={selectedLibrary == "medium"} onClick={() => {
                        setSelectedLibrary("medium");
                    }} />
                    <TypeChoice img="L" selected={selectedLibrary == "large"} onClick={() => {
                        setSelectedLibrary("large");
                    }} />
                </div>

                <div className="grid grid-cols-3 gap-2">
                    <div className="items-center flex flex-col">
                        {selectedLibrary == "small" && <div className="w-1 bg-fuchsia-200 h-6"></div>}
                    </div>
                    <div className="items-center flex flex-col">
                        {selectedLibrary == "medium" && <div className="w-1 bg-fuchsia-200 h-6"></div>}

                    </div>
                    <div className="items-center flex flex-col">
                        {selectedLibrary == "large" && <div className="w-1 bg-fuchsia-200 h-6"></div>}
                    </div>

                </div>

                <div className="rounded bg-fuchsia-50 border-fuchsia-200 border-4 p-4">
                    <Descriptions />
                </div>
            </div> */}

            <span className="text-gray-400 text-xs font-bold">Colore</span>
            <div className="grid grid-cols-3 gap-2">
                <LightChoice img="" selected={color == "wood"} onClick={() => {
                    setColor("wood");
                }} />
                <LightChoice img="/assets/img/light-day.png" selected={color == "white"} onClick={() => {
                    setColor("white");
                }} />

            </div>
            <span className="text-gray-400 text-xs font-bold mt-auto">Visualizzazione</span>
            <div className="grid grid-cols-3 gap-2">
                <LightChoice img="" selected={lightingPreset == "none"} onClick={() => {
                    setLightingPreset("none");
                }} />
                <LightChoice img="/assets/img/light-day.png" selected={lightingPreset == "daylight"} onClick={() => {
                    setLightingPreset("daylight");
                }} />
                <LightChoice img="/assets/img/light-night.png" selected={lightingPreset == "nightlight"} onClick={() => {
                    setLightingPreset("nightlight");
                }} />
            </div>

            <div className={`bg-gray-100 rounded-lg p-1 text-center text-xs text-gray-500 hover:bg-gray-200 hover:cursor-pointer mt-4 border-4 border-gray-100 hover:border-gray-200 ${showQuotes ? "border-brand border-4" : ""}`} onClick={() => setShowQuotes(!showQuotes)}>
                <span>Visualizza misure</span>
            </div>

            {/* <p className="text-xs ">
                Proprio come i nostri letti, segue un percorso in tre tappe: Small (fino a 3 anni), Medium (3-6 anni) e Large (oltre i 6 anni). Inoltre, grazie al kit evolutivo puoi riutilizzare le sponde del letto Nabè e ampliare la libreria nel tempo aggiungendo nuovi moduli, passando dalla Small alla Medium e poi alla Large.
            </p> */}
            <p className="text-xs rounded-xl bg-amber-50 p-4  mt-4">
                Se possiedi un letto zero+, puoi riutilizzare le sponde per ampliare la tua libreria montessoriana. <b>Ti basta acquistare la configurazione Small e il Kit Evolutivo per trasformarla facilmente nelle versioni Medium o Large</b>, ottimizzando il tuo arredo.
            </p>

            <div className="grid grid-cols-2 gap-2">
                <Button />
                <Button />
            </div>
        </div>
    )
}



const TypeChoice = ({ selected, onClick, img }: LightChoiceProps) => {
    return (
        <div onClick={onClick} className={`text-center items-center justify-center flex aspect-square bg-gray-100 rounded opacity-50 hover:opacity-100 hover:cursor-pointer ${selected ? "opacity-100 border-fuchsia-200 border-2" : ""}`}>
            <span className="text-5xl text-gray-300">{img}</span>
        </div>
    );
}
const LightChoice = ({ selected, onClick, img }: LightChoiceProps) => {
    return (
        <div onClick={onClick} className={`text-center items-center justify-center flex ${img ? '' : "bg-gray-100 mt-2.5"} rounded opacity-30 hover:opacity-100 hover:cursor-pointer ${selected ? "opacity-100" : ""}`}>
            {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <span className="font-bold text-xs">NONE</span>}
        </div>
    );
}


type TypeChoiceProps = {
    selected: boolean;
    onClick: () => void;
}
type LightChoiceProps = {
    img: string;
} & TypeChoiceProps;

export default Sidebar;