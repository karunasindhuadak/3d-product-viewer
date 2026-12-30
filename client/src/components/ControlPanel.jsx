import React, { useContext, useRef, useState } from "react";
import {
  Grid3X3,
  Loader2,
  MapPin,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ViewerContext } from "../context/ViewerContext.jsx";
import { formatFileSize } from "../lib/format.js";
import SavedConfigs from "./SavedConfigs.jsx";

const BG_PRESETS = [
  { label: "Deep Slate", hex: "#0f172a" },
  { label: "Charcoal", hex: "#18181b" },
  { label: "Graphite", hex: "#27272a" },
  { label: "Soft Gray", hex: "#e2e8f0" },
  { label: "Studio White", hex: "#f8fafc" },
];

const ControlPanel = ({ onResetCamera, isOpen, onClose }) => {
  const {
    modelName,
    modelSize,
    backgroundColor,
    wireframeMode,
    materialOptions,
    environmentMode,
    hotspots,
    showHotspots,
    isAddingHotspot,
    selectedHotspotId,
    isUploading,
    isSaving,
    setBackgroundColor,
    setWireframeMode,
    updateMaterialOption,
    resetMaterialOptions,
    setEnvironmentMode,
    setShowHotspots,
    setIsAddingHotspot,
    setSelectedHotspotId,
    removeHotspot,
    uploadModel,
    saveConfig,
  } = useContext(ViewerContext);

  const fileInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [configName, setConfigName] = useState("");

  const hasMaterialOverrides =
    materialOptions.tint !== null ||
    materialOptions.metalness !== null ||
    materialOptions.roughness !== null;

  const handleFiles = async (fileList) => {
    const file = fileList?.[0];
    if (!file) return;
    await uploadModel(file);
  };

  const handleFileChange = async (event) => {
    await handleFiles(event.target.files);
    event.target.value = "";
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    await handleFiles(event.dataTransfer?.files);
  };

  const handleSaveSubmit = async (event) => {
    event.preventDefault();
    const saved = await saveConfig(configName);
    if (saved) {
      setConfigName("");
    }
  };

  const handleToggleAddHotspot = () => {
    const next = !isAddingHotspot;
    setIsAddingHotspot(next);
    if (next) {
      setShowHotspots(true);
      onClose?.();
    }
  };

  const normalizedBg = backgroundColor.toLowerCase();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-80 max-w-[90vw] shrink-0 flex-col border-l border-slate-800/80 bg-slate-900/95 backdrop-blur-md transition-transform duration-200 ease-out lg:static lg:z-auto lg:translate-x-0 lg:bg-slate-900/85 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Viewer controls"
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3 lg:hidden">
          <h2 className="text-sm font-semibold text-slate-100">Controls</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close controls"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Upload 3D Model */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-indigo-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Upload 3D Model
              </h3>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              onChange={handleFileChange}
              className="hidden"
              disabled={isUploading}
            />

            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setIsDragOver(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setIsDragOver(false);
              }}
              onDrop={handleDrop}
              className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                isDragOver
                  ? "border-indigo-400 bg-indigo-500/15"
                  : "border-slate-700 bg-slate-950/40 hover:border-indigo-500/60 hover:bg-slate-800/40"
              }`}
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                  <span className="mt-2 text-xs font-medium text-slate-200">
                    Uploading model...
                  </span>
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 text-slate-400" />
                  <span className="mt-2 text-xs font-medium text-slate-200">
                    Click to browse or drag &amp; drop
                  </span>
                  <span className="mt-1 text-[11px] text-slate-500">
                    .glb or .gltf · max 25MB
                  </span>
                </>
              )}
            </button>

            <p className="text-[11px] leading-relaxed text-slate-500">
              Self-contained <code className="text-slate-400">.glb</code> is
              recommended for embedded textures and buffers.
            </p>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-[11px]">
              <span
                className="truncate font-medium text-slate-200"
                title={modelName}
              >
                {modelName}
              </span>
              {modelSize !== null ? (
                <span className="shrink-0 text-slate-400">
                  {formatFileSize(modelSize)}
                </span>
              ) : null}
            </div>
          </section>

          <hr className="border-slate-800/80" />

          {/* Background Color */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-indigo-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Background Color
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <label className="relative h-9 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-700 cursor-pointer">
                <input
                  type="color"
                  aria-label="Background color picker"
                  value={backgroundColor}
                  onChange={(event) => setBackgroundColor(event.target.value)}
                  className="absolute -inset-2 h-14 w-16 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
              <div className="flex-1 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 font-mono text-xs text-slate-200">
                {backgroundColor.toUpperCase()}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {BG_PRESETS.map((preset) => {
                const isSelected = normalizedBg === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    title={`${preset.label} (${preset.hex.toUpperCase()})`}
                    aria-label={`Set background to ${preset.label}`}
                    onClick={() => setBackgroundColor(preset.hex)}
                    className={`h-7 flex-1 rounded-lg border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                      isSelected
                        ? "border-indigo-400 ring-2 ring-indigo-500/40"
                        : "border-white/15 hover:border-white/40"
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
            </div>
          </section>

          <hr className="border-slate-800/80" />

          {/* Wireframe & Camera */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Grid3X3 className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Wireframe Mode
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={wireframeMode}
                aria-label="Toggle wireframe mode"
                onClick={() => setWireframeMode(!wireframeMode)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                  wireframeMode ? "bg-indigo-600" : "bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                    wireframeMode ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onResetCamera?.()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Camera
            </button>
          </section>

          <hr className="border-slate-800/80" />

          {/* Material / Texture Controls */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-indigo-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Material Controls
                </h3>
              </div>
              {hasMaterialOverrides ? (
                <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                  Modified
                </span>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Tint Color</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-slate-300">
                    {materialOptions.tint
                      ? materialOptions.tint.toUpperCase()
                      : "Original"}
                  </span>
                  {materialOptions.tint ? (
                    <button
                      type="button"
                      onClick={() => updateMaterialOption("tint", null)}
                      className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 transition hover:bg-slate-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>
              <label className="relative flex h-8 w-full items-center overflow-hidden rounded-lg border border-slate-700 cursor-pointer">
                <input
                  type="color"
                  aria-label="Material tint color picker"
                  value={materialOptions.tint || "#6366f1"}
                  onChange={(event) =>
                    updateMaterialOption("tint", event.target.value)
                  }
                  className="absolute -inset-2 h-12 w-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="metalness-slider" className="text-slate-400">
                  Metalness
                </label>
                <span className="font-mono text-slate-300">
                  {materialOptions.metalness !== null
                    ? materialOptions.metalness.toFixed(2)
                    : "Original"}
                </span>
              </div>
              <input
                id="metalness-slider"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={materialOptions.metalness ?? 0.5}
                onChange={(event) =>
                  updateMaterialOption("metalness", Number(event.target.value))
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="roughness-slider" className="text-slate-400">
                  Roughness
                </label>
                <span className="font-mono text-slate-300">
                  {materialOptions.roughness !== null
                    ? materialOptions.roughness.toFixed(2)
                    : "Original"}
                </span>
              </div>
              <input
                id="roughness-slider"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={materialOptions.roughness ?? 0.5}
                onChange={(event) =>
                  updateMaterialOption("roughness", Number(event.target.value))
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-indigo-500"
              />
            </div>

            <button
              type="button"
              disabled={!hasMaterialOverrides}
              onClick={resetMaterialOptions}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Materials
            </button>
          </section>

          <hr className="border-slate-800/80" />

          {/* Environment Toggle */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Environment
              </h3>
            </div>

            <div
              role="group"
              aria-label="Lighting environment"
              className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-1"
            >
              <button
                type="button"
                aria-pressed={environmentMode === "minimal"}
                onClick={() => setEnvironmentMode("minimal")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                  environmentMode === "minimal"
                    ? "bg-indigo-600 text-white shadow"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Minimal
              </button>
              <button
                type="button"
                aria-pressed={environmentMode === "studio"}
                onClick={() => setEnvironmentMode("studio")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                  environmentMode === "studio"
                    ? "bg-indigo-600 text-white shadow"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Studio HDRI
              </button>
            </div>
          </section>

          <hr className="border-slate-800/80" />

          {/* Interactive Hotspots */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Hotspots
                </h3>
                {hotspots.length > 0 ? (
                  <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                    {hotspots.length}
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={showHotspots}
                aria-label="Toggle hotspot visibility"
                onClick={() => setShowHotspots(!showHotspots)}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                  showHotspots ? "bg-indigo-600" : "bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition ${
                    showHotspots ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleAddHotspot}
              className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                isAddingHotspot
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                  : "border-slate-700 bg-slate-800/70 text-slate-100 hover:bg-slate-800"
              }`}
            >
              {isAddingHotspot ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Cancel Placement
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Add Hotspot
                </>
              )}
            </button>

            {hotspots.length > 0 ? (
              <ul className="space-y-1.5">
                {hotspots.map((hotspot, index) => {
                  const isSelected = selectedHotspotId === hotspot.id;
                  return (
                    <li
                      key={hotspot.id}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                        isSelected
                          ? "border-indigo-500/60 bg-indigo-500/10"
                          : "border-slate-800 bg-slate-950/40 hover:border-slate-700"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowHotspots(true);
                          setSelectedHotspotId(isSelected ? null : hotspot.id);
                          onClose?.();
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[10px] font-semibold text-indigo-300">
                          {index + 1}
                        </span>
                        <span className="truncate text-slate-200">
                          {hotspot.label}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove hotspot ${hotspot.label}`}
                        onClick={() => removeHotspot(hotspot.id)}
                        className="shrink-0 rounded p-1 text-slate-500 transition hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[11px] text-slate-500">
                Click &ldquo;Add Hotspot&rdquo; then tap the 3D model to pin a
                note.
              </p>
            )}
          </section>

          <hr className="border-slate-800/80" />

          {/* Save Configuration */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Save className="h-4 w-4 text-indigo-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Save Configuration
              </h3>
            </div>

            <form onSubmit={handleSaveSubmit} className="space-y-2.5">
              <input
                type="text"
                value={configName}
                onChange={(event) => setConfigName(event.target.value)}
                placeholder="Preset name (optional)"
                maxLength={80}
                className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={isSaving}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {isSaving ? "Saving..." : "Save Configuration"}
              </button>
            </form>
          </section>

          <hr className="border-slate-800/80" />

          {/* Saved Configs */}
          <SavedConfigs onApply={() => onClose?.()} />
        </div>
      </aside>
    </>
  );
};

export default ControlPanel;
