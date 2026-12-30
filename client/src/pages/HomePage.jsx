import React, { useContext, useRef, useState } from "react";
import { Box, SlidersHorizontal } from "lucide-react";
import ViewerCanvas from "../components/ViewerCanvas.jsx";
import ControlPanel from "../components/ControlPanel.jsx";
import { ViewerContext } from "../context/ViewerContext.jsx";

const HomePage = () => {
  const { modelUrl, modelName, backgroundColor, wireframeMode } =
    useContext(ViewerContext);
  const viewerRef = useRef(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-900/70 px-4 sm:px-5 py-3 shrink-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Box className="h-4 w-4" />
          </div>
          <h1 className="shrink-0 text-base font-semibold tracking-tight">
            3D Product Viewer
          </h1>
          <span
            className="hidden sm:inline-block truncate max-w-[220px] rounded-full border border-slate-700/80 bg-slate-800/60 px-2.5 py-0.5 text-xs text-slate-300"
            title={modelName}
          >
            {modelName}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <p className="hidden xl:block text-xs text-slate-400">
            Drag to rotate · Scroll to zoom · Right-click to pan
          </p>
          <button
            type="button"
            onClick={() => setIsPanelOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-800 lg:hidden cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Controls
          </button>
        </div>
      </header>

      <main className="relative flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 min-h-0">
          <ViewerCanvas
            ref={viewerRef}
            modelUrl={modelUrl}
            backgroundColor={backgroundColor}
            wireframe={wireframeMode}
          />
        </div>

        <ControlPanel
          onResetCamera={() => viewerRef.current?.resetCamera()}
          isOpen={isPanelOpen}
          onClose={() => setIsPanelOpen(false)}
        />
      </main>
    </div>
  );
};

export default HomePage;
