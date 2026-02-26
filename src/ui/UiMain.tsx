import BottomBar from "./BottomBar";
import ItemsBar from "./ItemsBar";
import Searchbar from "./Searchbar";
import Sidebar from "./Sidebar";
import Toolbar from "./Toolbar";

const UiMain = () => {

    const embed = window.$_GET['embed'] === 'true';
    return (

        <>
            {!embed && <Searchbar />}

            {/* <div className="fixed left-0 top-1/2 -translate-y-1/2 flex"> */}
            {!embed && <Toolbar />}
            {/* </div> */}

            <BottomBar />

            <ItemsBar />
        </>

        // <div className='flex flex-1'>
        //     <div className='flex flex-row flex-1'>
        //         <div className='flex flex-1'>

        //             <div className='fixed bottom-2 md:top-20 left-4 text-black z-10 w-full md:w-auto'>
        //                 <Toolbar />
        //             </div>



        //             <BottomBar />


        //         </div>
        //         <div className='w-1/4 flex'>
        //             <Sidebar />
        //         </div>
        //     </div>
        // </div>
    );


}
export default UiMain;

