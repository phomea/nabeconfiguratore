import { Brush1RotatedBulk, Brush2Stroke, CameraMovie1Outlined, Download1Bulk, Eraser1Stroke, Layout26Stroke, Link2AngularRightStroke, MoonHalfRight5Stroke, Sun1Bulk, Unlink2AngularEftStroke } from "@lineiconshq/free-icons";

import Lineicons, {

} from "@lineiconshq/react-lineicons"
import { useCameraContext } from "../context/CameraContext"
import { useCustomization } from "../context/CustomizationContext"
import { useItems } from "../context/ItemsContext";
import { useThree } from "@react-three/fiber";

const BottomBar = () => {
    // const { gl, scene, camera } = useThree();

    const { toggleCamera, cameraType } = useCameraContext()
    const { setLightingPreset, color, setColor } = useCustomization()


    const switchCamera = () => {
        if (cameraType === "perspective") {
            setLightingPreset("none")
        }
        toggleCamera()
    }
    const { getAvailableItems, groupItems, selectedItems, ungroupItems, prevState, undo, items } = useItems();




    const isGroupSelected = items.filter(item => selectedItems.includes(item.id)).some(item => item.items?.length! > 0);



    // const download = () => {
    //     gl.render(scene, camera);

    //     // ottieni il canvas
    //     const canvas = gl.domElement;

    //     // qualità 1.0 (massima) per PNG non serve, per JPEG sì
    //     const dataURL = canvas.toDataURL("image/png");

    //     // crea link temporaneo per download
    //     const link = document.createElement("a");
    //     link.href = dataURL;
    //     link.download = "render.png"; // nome file
    //     document.body.appendChild(link);
    //     link.click();
    //     document.body.removeChild(link);
    // }
    return (
        <>



            <div
                className='fixed gap-2 md:gap-3 flex flex-col md:flex-row bottom-20 md:bottom-6 right-4 md:right-6 text-black z-10 items-end'
                style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0px)' }}
            >

                <div className='bg-gray-200 rounded-4xl items-center justify-center flex gap-1 px-1 py-1 shadow-2xl'>

                    <div onClick={() => setColor("wood")} className={`py-2 rounded-4xl cursor-pointer flex gap-2 px-2 items-center  flex-1 hover:bg-brand flex-row ${color === "wood" ? "bg-brand text-white px-4" : ""}`}>
                        Legno

                    </div>
                    <div onClick={() => setColor("white")} className={`py-2 rounded-4xl cursor-pointer flex gap-2 px-2 items-center  flex-1 hover:bg-brand flex-row ${color === "white" ? "bg-brand text-white px-4" : ""}`}>
                        Bianco
                    </div>
                </div>
                <SwitchComponent />


                <div className='flex flex-col items-end gap-2'>
                    <div className='bg-gray-200 h-10 aspect-square rounded-4xl items-center justify-center flex' onClick={switchCamera}>
                        <Lineicons size={20} icon={cameraType === "perspective" ? CameraMovie1Outlined : Layout26Stroke} color={"#000000"} />
                    </div>
                </div>

                {/* <div className='flex flex-col items-end gap-2'>
                    <div className='bg-gray-200 h-10 aspect-square rounded-4xl items-center justify-center flex' onClick={download}>
                        <Lineicons size={20} icon={Download1Bulk} color={"#000000"} />
                    </div>
                </div> */}


            </div>




            <div
                className='fixed gap-3 flex flex-row bottom-6 left-4 md:left-6 text-black z-10'
                style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0px)' }}
            >
                <div onClick={() => {
                    undo();
                }} className="items-center justify-center flex toolbar-item p-2 bg-white/50 rounded-full shadow hover:shadow-2xl cursor-pointer aspect-square h-11 overflow-hidden">

                    <Lineicons size={20} icon={Eraser1Stroke} color={prevState.length > 0 ? "#000000" : "#aaaaaa"} />
                </div>


                <div onClick={() => {
                    if (selectedItems.length > 1) {
                        groupItems(selectedItems[0], selectedItems.slice(1));
                    }
                }} className="items-center justify-center flex toolbar-item p-2 bg-white/50 rounded-full shadow hover:shadow-2xl cursor-pointer aspect-square h-11 overflow-hidden">

                    <Lineicons size={20} icon={Link2AngularRightStroke} color={selectedItems.length > 1 ? "#000000" : "#aaaaaa"} />
                </div>

                <div onClick={() => {
                    if (selectedItems.length === 0) return;
                    if (selectedItems.length > 0 && isGroupSelected) {
                        ungroupItems(selectedItems[0]);
                    }
                }} className="items-center justify-center flex toolbar-item p-2 bg-white/50 rounded-full shadow hover:shadow-2xl cursor-pointer aspect-square overflow-hidden h-11">
                    <Lineicons size={20} icon={Unlink2AngularEftStroke} color={isGroupSelected ? "#000000" : "#aaaaaa"} />
                </div>


            </div>
        </>
    )

}

const SwitchComponent = () => {
    const { toggleCamera, cameraType } = useCameraContext()
    const { setLightingPreset, lightingPreset } = useCustomization()

    const switchCamera = () => {
        if (cameraType === "perspective") {
            setLightingPreset("none")
        }
        toggleCamera()
    }

    return (
        <div className='bg-gray-200 rounded-4xl items-center justify-center flex gap-1 px-1 py-1 shadow-2xl'>

            <div onClick={() => setLightingPreset("none")} className={`py-2 rounded-4xl cursor-pointer flex gap-2 px-2 items-center  flex-1 hover:bg-brand flex-row ${lightingPreset === "none" ? "bg-brand text-white px-4" : ""}`}>
                <Lineicons size={14} icon={Brush2Stroke} color={lightingPreset === "none" ? "#FFFFFF" : "#000000"} />
                {lightingPreset === "none" && <span className="text-sm">Modellazione</span>}
            </div>
            <div onClick={() => setLightingPreset("studio")} className={`py-2 rounded-4xl cursor-pointer flex gap-2 px-2 items-center  flex-1 hover:bg-brand flex-row ${lightingPreset === "studio" ? "bg-brand text-white px-4" : ""}`}>
                <Lineicons size={14} icon={Brush1RotatedBulk} color={lightingPreset === "studio" ? "#FFFFFF" : "#000000"} />
                {lightingPreset === "studio" && <span className="text-sm">Studio</span>}
            </div>
            <div onClick={() => setLightingPreset("daylight")} className={`py-2 rounded-4xl cursor-pointer flex gap-2 px-2 items-center  flex-1 hover:bg-brand flex-row ${lightingPreset === "daylight" ? "bg-brand text-white px-4" : ""}`}>
                <Lineicons size={14} icon={Sun1Bulk} color={lightingPreset === "daylight" ? "#FFFFFF" : "#000000"} />
                {lightingPreset === "daylight" && <span className="text-sm">Giorno</span>}
            </div>
            <div onClick={() => setLightingPreset("nightlight")} className={`py-2 rounded-4xl cursor-pointer flex gap-2 px-2 items-center  flex-1 hover:bg-brand flex-row ${lightingPreset === "nightlight" ? "bg-brand text-white px-4" : ""}`}>
                <Lineicons size={14} icon={MoonHalfRight5Stroke} color={lightingPreset === "nightlight" ? "#FFFFFF" : "#000000"} />
                {lightingPreset === "nightlight" && <span className="text-sm">Notte</span>}
            </div>
        </div>
    )
}

export default BottomBar
