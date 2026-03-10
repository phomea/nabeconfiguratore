import { useItems } from "../context/ItemsContext";

type ToolbarProps = {
    isVisible?: boolean;
}

const Toolbar = ({ isVisible = true }: ToolbarProps) => {

    const handleDragStart = (e, data) => {
        if (data.variants) {

            const { variants, ...rest } = data;
            e.dataTransfer.setData('application/json', JSON.stringify({
                ...rest,
                ...variants[0]
            }));
        } else {
            e.dataTransfer.setData('application/json', JSON.stringify(data));
        }

        // opzionale: tipo testuale
        e.dataTransfer.setData('text/plain', 'Spalliera');
    };




    const { addItem, getAvailableItems } = useItems();
    if (!isVisible) {
        return null;
    }

    return (
        <div className=" fixed   bottom-0
        toolbar flex gap-2 max-h-[60vh] overflow-y-auto
        flex-row md:flex-col md:max-h-[80vh]
        scroll-auto w-full
        p-4
        md:p-0
        md:w-auto md:top-auto md:translate-y-0 md:bottom-20 md:overflow-visible md:left-6">
            {getAvailableItems().map((item, index) => item.name.includes("Connettore") ? null : (
                <div key={item.id + "-" + index} className="relative group">
                    <div key={item.id} draggable={item.variants && item.variantLocked ? false : true}

                        onClick={(e) => {
                            if (item.variants && item.variantLocked) {
                                return;
                            }
                            e.preventDefault();
                            addItem(item);
                        }}
                        onDragStart={(e) => {
                            if (item.variants && item.variantLocked) {
                                return;
                            }
                            handleDragStart(e, item);
                        }} style={{
                            touchAction: "none"
                        }} className=" relative border-2 border-white group-hover:border-brand toolbar-item bg-white rounded-full shadow hover:shadow-2xl cursor-pointer aspect-square w-14 h-14 overflow-hidden z-10">
                        <img src={`/assets/thumbs/${item.model}.png`} alt={item.name} className="object-cover p-2 w-full h-full" />
                    </div>


                    {item.variants && item.variantLocked && (
                        <div className="flex hidden flex-row gap-1 mt-2 group-active:flex">
                            {item.variants.map((variant, variantIndex) => (
                                <div
                                    key={`${item.id}-mobile-variant-${variantIndex}`}
                                    onClick={() => {
                                        addItem({
                                            ...item,
                                            ...variant,
                                            variant: variantIndex
                                        });
                                    }}
                                    className="px-2 py-0.5 rounded-full text-[11px] bg-white/90 border border-gray-200 shadow text-black"
                                >
                                    {variant.name}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="absolute flex-row items-center text-xs opacity-0 hidden group-hover:flex group-hover:opacity-100 group-hover:pointer-events-auto left-0 pl-16 top-1/2 -translate-y-1/2 transition-opacity whitespace-nowrap">
                        {item.variants && item.variantLocked && (
                            <div className=" flex flex-row gap-1">
                                {item.variants.map((variant, index) => (
                                    <div key={index} draggable="true"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            addItem({
                                                ...item,
                                                ...variant,
                                                variant: index
                                            });
                                        }}
                                        onDragStart={(e) => {
                                            handleDragStart(e, {
                                                ...item,
                                                ...variant,
                                                variant: index
                                            });
                                        }} style={{
                                            touchAction: "none"
                                        }} className="flex items-center justify-center relative border-2 border-white group-hover:border-brand toolbar-item bg-white rounded-full shadow hover:shadow-2xl cursor-pointer aspect-square w-12 h-12 overflow-hidden">
                                        <span className="text-black text-xs font-bold">
                                            {variant.name}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}


                        <div className="bg-brand h-2 w-2 aspect-square rounded-4xl"></div>
                        <div className="bg-brand h-0.5 w-4"></div>
                        <div className="bg-brand text-white p-2 rounded ">
                            <div className="font-bold">{item.name}</div>
                            <div className="text-xs">{item.description}</div>
                        </div>




                    </div>

                </div>
            ))}

            <div className="h-1 rounded bg-brand mt-2 mb-2 ml-2 mr-2"></div>
        </div>
    );
};

export default Toolbar;
