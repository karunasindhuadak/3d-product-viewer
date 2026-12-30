import React, { useContext, useRef, useState } from "react";
import {
  Grid3X3,
  Loader2,
  Palette,
  RotateCcw,
  Save,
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
    isUploading,
    isSaving,
    setBackgroundColor,
    setWireframeMode,
    uploadModel,
    saveConfig,
  } = useContext(ViewerContext);

  const fileInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [configName, setConfigName] = useState("");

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
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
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
              className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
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
              <span className="truncate font-medium text-slate-200" title={modelName}>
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
                    className={`h-7 flex-1 rounded-lg border transition cursor-pointer ${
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
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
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
              onClick={() => {
                onResetCamera?.();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Camera
            </button>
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
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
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
