import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { AlertCircle, Loader2, RotateCw } from "lucide-react";
import { useThreeViewer } from "../hooks/useThreeViewer.js";

const ViewerCanvas = forwardRef(function ViewerCanvas(
  {
    modelUrl = "/models/sample-product.glb",
    backgroundColor = "#0f172a",
    wireframe = false,
    className = "",
  },
  ref,
) {
  const containerRef = useRef(null);
  const {
    isLoading,
    progress,
    error,
    resetCamera,
    setBackgroundColor,
    setWireframe,
    loadModel,
  } = useThreeViewer(containerRef, {
    initialModelUrl: modelUrl,
    initialBackgroundColor: backgroundColor,
    initialWireframe: wireframe,
  });

  useImperativeHandle(
    ref,
    () => ({
      resetCamera,
      setBackgroundColor,
      setWireframe,
      loadModel,
    }),
    [resetCamera, setBackgroundColor, setWireframe, loadModel],
  );

  useEffect(() => {
    setBackgroundColor(backgroundColor);
  }, [backgroundColor, setBackgroundColor]);

  useEffect(() => {
    setWireframe(wireframe);
  }, [wireframe, setWireframe]);

  useEffect(() => {
    loadModel(modelUrl);
  }, [modelUrl, loadModel]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-slate-950 ${className}`}
    >
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-sm text-slate-100"
        >
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <p className="mt-3 text-sm font-medium">Loading 3D model...</p>
          {typeof progress === "number" ? (
            <div className="mt-2 w-48">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1 text-center text-xs text-slate-400">
                {progress}%
              </p>
            </div>
          ) : null}
        </div>
      )}

      {!isLoading && error && (
        <div
          role="alert"
          className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-6"
        >
          <div className="max-w-sm w-full rounded-2xl border border-red-500/30 bg-slate-900/95 p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-100">
              Unable to load model
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">{error}</p>
            <button
              type="button"
              onClick={() => loadModel(modelUrl)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default ViewerCanvas;
