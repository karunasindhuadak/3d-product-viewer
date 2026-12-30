import React, { useState } from "react";
import { MapPin, Trash2, X } from "lucide-react";

const HotspotOverlay = ({
  hotspots,
  showHotspots,
  isAddingHotspot,
  pendingPosition,
  selectedHotspotId,
  onSelectHotspot,
  onCancelAdd,
  onConfirmAdd,
  onCancelPending,
  onDeleteHotspot,
  registerHotspotElement,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const activeHotspot =
    showHotspots && selectedHotspotId
      ? hotspots.find((item) => item.id === selectedHotspotId) || null
      : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !pendingPosition) return;

    onConfirmAdd({
      label: trimmedTitle,
      description: description.trim(),
      position: pendingPosition,
    });
    setTitle("");
    setDescription("");
  };

  const handleCancelModal = () => {
    setTitle("");
    setDescription("");
    onCancelPending();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Placement Mode Banner */}
      {isAddingHotspot && !pendingPosition && (
        <div className="pointer-events-auto absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-3 rounded-full border border-indigo-400/50 bg-slate-900/90 px-4 py-2 text-xs font-medium text-slate-100 shadow-lg backdrop-blur-md">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          <span className="whitespace-nowrap">
            Click on the model to pin a hotspot
          </span>
          <button
            type="button"
            onClick={onCancelAdd}
            className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-200 transition hover:bg-slate-700 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Projected 2D Hotspot Badges */}
      {hotspots.map((hotspot, index) => {
        const isSelected = selectedHotspotId === hotspot.id && showHotspots;

        return (
          <button
            key={hotspot.id}
            ref={(el) => registerHotspotElement(hotspot.id, el)}
            type="button"
            aria-label={`Hotspot ${index + 1}: ${hotspot.label}`}
            title={hotspot.label}
            onClick={() => onSelectHotspot(isSelected ? null : hotspot.id)}
            style={{ opacity: 0, pointerEvents: "none" }}
            className={`absolute left-0 top-0 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold shadow-lg backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
              isSelected
                ? "z-20 border-white bg-indigo-600 text-white"
                : "border-indigo-300/70 bg-slate-900/90 text-slate-100 hover:bg-indigo-600"
            }`}
          >
            {index + 1}
          </button>
        );
      })}

      {/* Selected Hotspot Detail Card */}
      {activeHotspot && !pendingPosition && (
        <div
          role="dialog"
          aria-label={activeHotspot.label}
          className="pointer-events-auto absolute bottom-4 left-1/2 w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 rounded-2xl border border-white/15 bg-slate-900/92 p-4 text-slate-100 shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-sm font-semibold leading-snug text-white">
                {activeHotspot.label}
              </h4>
              <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                x:{activeHotspot.position.x} · y:{activeHotspot.position.y} · z:
                {activeHotspot.position.z}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectHotspot(null)}
              aria-label="Close hotspot details"
              className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeHotspot.description ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {activeHotspot.description}
            </p>
          ) : null}

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onDeleteHotspot(activeHotspot.id);
                onSelectHotspot(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/15 px-2.5 py-1 text-[11px] font-medium text-red-200 transition hover:bg-red-500/25 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Delete Pin
            </button>
          </div>
        </div>
      )}

      {/* New Hotspot Form Modal */}
      {pendingPosition && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/95 p-5 text-slate-100 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-400" />
                <h3 className="text-sm font-semibold">Add Hotspot</h3>
              </div>
              <button
                type="button"
                onClick={handleCancelModal}
                aria-label="Cancel hotspot"
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1 font-mono text-[11px] text-slate-400">
              Anchor: ({pendingPosition.x}, {pendingPosition.y},{" "}
              {pendingPosition.z})
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="hotspot-title"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  id="hotspot-title"
                  type="text"
                  autoFocus
                  required
                  maxLength={60}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g., Rotary Volume Dial"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="hotspot-description"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Description
                </label>
                <textarea
                  id="hotspot-description"
                  rows={3}
                  maxLength={240}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Optional details about this feature..."
                  className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCancelModal}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim()}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Pin Hotspot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default HotspotOverlay;
