import { useEffect } from "react";
import { useState } from "react";

type SearchbarProps = {
    isVisible?: boolean;
}

const Searchbar = ({ isVisible = true }: SearchbarProps) => {
    const [search, setSearch] = useState("");

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                const input = document.getElementById("search-input");
                if (input) {
                    input.focus();
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    if (!isVisible) {
        return null;
    }
    return (
        <>
            <div className="fixed top-0 right-0 left-0 z-50">
                <div className="flex items-center justify-center p-4">
                    <input id="search-input" value={search} onChange={(e) => setSearch(e.target.value)} className="w-[min(22.5rem,calc(100vw-2rem))] bg-white/50 text-black rounded-4xl border-2 border-gray-200 focus:border-brand focus:outline-none px-4 py-1" placeholder="[k] Cerca..." />
                </div>
            </div>
        </>
    );

}

export default Searchbar;
