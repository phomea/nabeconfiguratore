import './index.css'

import App from './App.jsx'
import { CameraProvider } from './context/CameraContext.js'
import { ControlsProvider } from './context/ControlsContext.js'
import { CustomizationProvider } from './context/CustomizationContext.js'
import { ItemsProvider } from './context/ItemsContext.js'
import { MatrixProvider } from './context/MatrixContext.js'
import { PerformanceDebugProvider } from './context/PerformanceDebugContext.js'
import { PreloadContext } from './context/PreloadContext.js'
import { WindowMessageProvider } from './context/WindowMessageContext.js'
import Searchbar from './ui/Searchbar.js'
import { StrictMode } from 'react'
import UiMain from './ui/UiMain.js'
import { createRoot } from 'react-dom/client'

window.$_GET = {};

document.location.search.replace(/\??(?:([^=]+)=([^&]*)&?)/g, function () {
  function decode(s) {
    return decodeURIComponent(s.split("+").join(" "));
  }

  window.$_GET[decode(arguments[1])] = decode(arguments[2]);
});




createRoot(document.getElementById('root')).render(
  // <StrictMode>

  <CustomizationProvider>
    <ControlsProvider>
      <CameraProvider>
        <ItemsProvider>
          <WindowMessageProvider>
          <PreloadContext>
            <PerformanceDebugProvider>
              {/* <App /> */}
              {/* <MatrixProvider>  */}
              {/* <App /> */}


              <App />
              <UiMain />
            </PerformanceDebugProvider>

            {/* <div className='flex flex-1'>
              <div className='flex flex-row flex-1'>
                <div className='flex flex-1'>

                  <div className='fixed bottom-2 md:top-20 left-4 text-black z-10 w-full md:w-auto'>
                    <Toolbar />
                  </div>

                  

                  <BottomBar />


                </div>
                <div className='w-1/4 flex'>
                  <Sidebar />
                </div>
              </div>
            </div> */}
            {/* </MatrixProvider> */}
          </PreloadContext>
          </WindowMessageProvider>
        </ItemsProvider>
      </CameraProvider>
    </ControlsProvider>
  </CustomizationProvider>

  // </StrictMode>
)
