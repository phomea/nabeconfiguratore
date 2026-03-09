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
        <div className="fixed left-4 md:left-6 top-1/2 -translate-y-1/2 md:top-auto md:translate-y-0 md:bottom-20 toolbar flex flex-col gap-2 p-0 max-h-[60vh] overflow-y-auto md:overflow-visible">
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
                        }} className="relative border-2 border-white group-hover:border-brand toolbar-item bg-white rounded-full shadow hover:shadow-2xl cursor-pointer aspect-square w-11 h-11 overflow-hidden z-10">
                        <img src={`/assets/thumbs/${item.model}.png`} alt={item.name} className="w-full h-full object-cover" />
                    </div>

                    {item.variants && item.variantLocked && (
                        <div className="flex md:hidden flex-row gap-1 mt-1">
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

                    <div className="absolute flex-row items-center text-xs opacity-0 hidden group-hover:flex group-hover:opacity-100 group-hover:pointer-events-auto left-0 pl-12 top-1/2 -translate-y-1/2 transition-opacity whitespace-nowrap">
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
