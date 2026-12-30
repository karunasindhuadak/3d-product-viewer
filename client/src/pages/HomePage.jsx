import React from "react";
import { Box } from "lucide-react";
import ViewerCanvas from "../components/ViewerCanvas.jsx";

const HomePage = () => {
  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/70 px-5 py-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Box className="h-4 w-4" />
          </div>
          <h1 className="text-base font-semibold tracking-tight">
            3D Product Viewer
          </h1>
        </div>
        <p className="hidden sm:block text-xs text-slate-400">
          Drag to rotate · Scroll to zoom · Right-click to pan
        </p>
      </header>

      <main className="flex-1 min-h-0">
        <ViewerCanvas
          modelUrl="/models/sample-product.glb"
          backgroundColor="#0f172a"
        />
      </main>
    </div>
  );
};

export default HomePage;
