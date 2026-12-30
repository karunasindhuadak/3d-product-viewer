import React from "react";
import { Box } from "lucide-react";

const HomePage = () => {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
          <Box className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          3D Product Viewer
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Vite, React, and Tailwind CSS are configured and ready.
        </p>
      </div>
    </main>
  );
};

export default HomePage;
