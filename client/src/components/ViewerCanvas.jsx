import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { AlertCircle, Loader2, RotateCw } from "lucide-react";
import { useThreeViewer } from "../hooks/useThreeViewer.js";
import HotspotOverlay from "./HotspotOverlay.jsx";

const ViewerCanvas = forwardRef(function ViewerCanvas(
  {
    modelUrl = "/models/sample-product.glb",
    backgroundColor = "#0f172a",
    wireframe = false,
    environmentMode = "minimal",
    materialOptions = null,
    hotspots = [],
    showHotspots = true,
    isAddingHotspot = false,
    selectedHotspotId = null,
    onSelectHotspot,
    onAddHotspot,
    onRemoveHotspot,
    onCancelAddHotspot,
    className = "",
  },
  ref,
) {
  const containerRef = useRef(null);
  const [pendingState, setPendingState] = useState(null);

  const handleHotspotPlace = useCallback(
    (position) => {
      setPendingState({ url: modelUrl, position });
    },
    [modelUrl],
  );

  const pendingPosition =
    pendingState && pendingState.url === modelUrl
      ? pendingState.position
      : null;

  const {
    isLoading,
    progress,
    error,
    resetCamera,
    setBackgroundColor,
    setWireframe,
    setMaterialOptions,
    setEnvironmentMode,
    setHotspots,
    setShowHotspots,
    setHotspotPlacementMode,
    registerHotspotElement,
    loadModel,
  } = useThreeViewer(containerRef, {
    initialModelUrl: modelUrl,
    initialBackgroundColor: backgroundColor,
    initialWireframe: wireframe,
    initialEnvironmentMode: environmentMode,
    initialMaterialOptions: materialOptions,
    onHotspotPlace: handleHotspotPlace,
  });

  useImperativeHandle(
    ref,
    () => ({
      resetCamera,
      setBackgroundColor,
      setWireframe,
      setMaterialOptions,
      setEnvironmentMode,
      loadModel,
    }),
    [
      resetCamera,
      setBackgroundColor,
      setWireframe,
      setMaterialOptions,
      setEnvironmentMode,
      loadModel,
    ],
  );

  useEffect(() => {
    setBackgroundColor(backgroundColor);
  }, [backgroundColor, setBackgroundColor]);

  useEffect(() => {
    setWireframe(wireframe);
  }, [wireframe, setWireframe]);

  useEffect(() => {
    setMaterialOptions(materialOptions);
  }, [materialOptions, setMaterialOptions]);

  useEffect(() => {
    setEnvironmentMode(environmentMode);
  }, [environmentMode, setEnvironmentMode]);

  useEffect(() => {
    setHotspots(hotspots);
  }, [hotspots, setHotspots]);

  useEffect(() => {
    setShowHotspots(showHotspots);
  }, [showHotspots, setShowHotspots]);

  useEffect(() => {
    setHotspotPlacementMode(isAddingHotspot && !pendingPosition);
  }, [isAddingHotspot, pendingPosition, setHotspotPlacementMode]);

  useEffect(() => {
    loadModel(modelUrl);
  }, [modelUrl, loadModel]);

  const handleConfirmHotspot = (hotspotData) => {
    onAddHotspot?.(hotspotData);
    setPendingState(null);
  };

  const handleCancelPending = () => {
    setPendingState(null);
  };

  const handleCancelAdd = () => {
    setPendingState(null);
    onCancelAddHotspot?.();
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-slate-950 ${className}`}
    >
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {!isLoading && !error && (
        <HotspotOverlay
          hotspots={hotspots}
          showHotspots={showHotspots}
          isAddingHotspot={isAddingHotspot}
          pendingPosition={pendingPosition}
          selectedHotspotId={selectedHotspotId}
          onSelectHotspot={(id) => onSelectHotspot?.(id)}
          onCancelAdd={handleCancelAdd}
          onConfirmAdd={handleConfirmHotspot}
          onCancelPending={handleCancelPending}
          onDeleteHotspot={(id) => onRemoveHotspot?.(id)}
          registerHotspotElement={registerHotspotElement}
        />
      )}

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-sm text-slate-100"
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
          className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-6"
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
