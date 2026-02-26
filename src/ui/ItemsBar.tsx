import {
    ArrowDownwardStroke,
    CameraMovie1Outlined,
    Cart1Bulk,
    Cart2Stroke,
    ChevronDownBulk,
    ChevronDownStroke,
    Layout26Stroke,
    Link2AngularRightStroke,
    MinusOutlined,
    MoonHalfRight5Stroke,
    PlusOutlined,
    Sun1Bulk,
    Unlink2AngularEftStroke
} from "@lineiconshq/free-icons";
import { useMemo, useRef, useState } from "react";

import Lineicons, {

} from "@lineiconshq/react-lineicons"
import { useCameraContext } from "../context/CameraContext"
import { useCustomization } from "../context/CustomizationContext"
import { useItems } from "../context/ItemsContext";

const ItemsBar = () => {


    const { items } = useItems();

    const [open, setOpen] = useState(false);

    const cart = useMemo(() => {

        const getListFrom = (items: Partial<Item>[]): Partial<Item>[] => {
            let list: Partial<Item>[] = [];
            items.forEach(item => {
                if (item.model && item.type !== "object" && !item.hideFromCart) {
                    list.push(item);
                }
                if (item.items && item.type === "object") {
                    list = list.concat(getListFrom(item.items));
                }
            })
            return list;
        }

        const allItems = getListFrom(items);



        const grouped = allItems.reduce((acc, item) => {
            const existing = acc.find(i => i.model === item.model);
            if (existing) {
                existing.quantity += 1;
            } else {
                acc.push({ ...item, quantity: 1 });
            }
            return acc;
        }, []);
        return grouped;
    }, [items]);


    const [itemsOwned, setItemsOwned] = useState(new Map<string, number>());


    const addItemOwned = (model: string, needed: number) => {
        const current = itemsOwned.get(model) || 0;
        itemsOwned.set(model, Math.min(current + 1, needed));
        setItemsOwned(new Map(itemsOwned));
    }
    const removeItemOwned = (model: string) => {
        const current = itemsOwned.get(model) || 0;
        itemsOwned.set(model, Math.max(current - 1, 0));
        setItemsOwned(new Map(itemsOwned));
    }

    return (
        <>

            <div className='fixed gap-3 flex flex-row top-18 right-6 text-black z-10  '>
                <div className='bg-gray-200 h-10 aspect-square rounded-4xl items-center justify-center flex cursor-pointer shadow-2xl' onClick={() => {
                    setOpen(!open);
                }}>
                    {open ? <Lineicons className="rotate-270" size={20} icon={ChevronDownStroke} color={"#000000"} /> : (
                        <>
                            <Lineicons size={20} icon={Cart2Stroke} color={"#000000"} />
                            {/* <Lineicons className="rotate-90" size={20} icon={ChevronDownStroke} color={"#000000"} /> */}
                        </>
                    )}
                </div>
                {open && (
                    <div className="w-100 bg-white/50 flex-1 rounded-xl border-2 border-gray-200 p-2 flex flex-col shadow-2xl">
                        <div className="  space-y-2 p-2">
                            <h2 className="font-bold">Ecco gli oggetti che ti serviranno per questa configurazione</h2>
                            <p className="text-sm rounded-xl bg-white/50 p-3 border-brand">Se hai già alcuni di questi oggetti, indica qua il numero che vuoi utilizzare per questa configurazione:</p>
                            <Lineicons className="ml-auto mr-11" size={20} icon={ArrowDownwardStroke} color={"#000000"} />
                        </div>

                        <div className="bg-white/50 p-3 rounded-2xl gap-4 flex flex-col select-none">
                            {cart.map((item) => (
                                <div className="flex flex-1 flex-row items-center gap-2" key={item.id}>
                                    <span>x{item.quantity}</span>
                                    <div className="flex toolbar-item  bg-white rounded-full shadow hover:shadow-2xl cursor-pointer aspect-square h-8 overflow-hidden">
                                        <img src={`/assets/thumbs/${item.model}.png`} alt={item.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="text-xs">
                                        {item.name}
                                    </div>


                                    <div className="bg-white border border-white hover:border-brand rounded-2xl flex items-center gap-2 p-0 ml-auto">
                                        <div className="hover:bg-brand/70 rounded-full cursor-pointer p-1" onClick={() => removeItemOwned(item.model)}>
                                            <Lineicons className=" " size={20} icon={MinusOutlined} color={"#000000"} />
                                        </div>
                                        {itemsOwned.get(item.model) || 0}
                                        <div className="hover:bg-brand/70 rounded-full cursor-pointer p-1" onClick={() => addItemOwned(item.model, item.quantity)}>
                                            <Lineicons size={20} icon={PlusOutlined} color={"#000000"} />
                                        </div>

                                    </div>

                                </div>
                            ))}
                        </div>
                    </div>

                )}




            </div>


        </>
    )

}


export default ItemsBar