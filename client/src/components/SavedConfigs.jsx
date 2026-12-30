import React, { useContext, useEffect, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Loader2,
  MapPin,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { ViewerContext } from "../context/ViewerContext.jsx";
import { formatTimestamp } from "../lib/format.js";
import { TOAST_MESSAGES } from "../lib/toastMessages.js";

const LoadingConfigsNotice = () => {
  const [showWakeHint, setShowWakeHint] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowWakeHint(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-6 text-center text-xs text-slate-400">
      <div className="flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
        Loading saved configs...
      </div>
      {showWakeHint ? (
        <p className="text-[11px] text-slate-500">
          {TOAST_MESSAGES.slowLoadHint}
        </p>
      ) : null}
    </div>
  );
};

const SavedConfigs = ({ onApply }) => {
  const {
    savedConfigs,
    activeConfigId,
    isLoadingConfigs,
    configsError,
    deletingId,
    fetchConfigs,
    applyConfig,
    deleteConfig,
  } = useContext(ViewerContext);

  const handleRestore = (config) => {
    applyConfig(config);
    onApply?.(config);
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bookmark className="h-4 w-4 text-indigo-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Saved Configurations
          </h3>
          {!isLoadingConfigs && !configsError ? (
            <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
              {savedConfigs.length}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => fetchConfigs()}
          disabled={isLoadingConfigs}
          title="Refresh saved configurations"
          aria-label="Refresh saved configurations"
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoadingConfigs ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      {isLoadingConfigs && <LoadingConfigsNotice />}

      {!isLoadingConfigs && configsError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div className="min-w-0 flex-1">
              <p className="break-words">{configsError}</p>
              <button
                type="button"
                onClick={() => fetchConfigs()}
                className="mt-2 inline-flex items-center gap-1 rounded-md bg-red-500/20 px-2.5 py-1 text-[11px] font-medium text-red-100 transition hover:bg-red-500/30 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {!isLoadingConfigs && !configsError && savedConfigs.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/30 px-4 py-6 text-center text-xs text-slate-500">
          No saved configurations yet.
        </div>
      )}

      {!isLoadingConfigs && !configsError && savedConfigs.length > 0 && (
        <ul className="space-y-2">
          {savedConfigs.map((config) => {
            const isActive = activeConfigId === config._id;
            const isDeleting = deletingId === config._id;
            const hotspotCount = Array.isArray(config.hotspots)
              ? config.hotspots.length
              : 0;
            const hasMaterial = Boolean(
              config.materialOptions &&
                (config.materialOptions.tint ||
                  typeof config.materialOptions.metalness === "number" ||
                  typeof config.materialOptions.roughness === "number"),
            );

            return (
              <li
                key={config._id}
                className={`group flex items-start gap-2 rounded-xl border p-2.5 transition ${
                  isActive
                    ? "border-indigo-500/60 bg-indigo-500/10"
                    : "border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-800/40"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleRestore(config)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg cursor-pointer"
                >
                  <span
                    className="mt-0.5 h-6 w-6 shrink-0 rounded-md border border-white/25 shadow-inner"
                    style={{ backgroundColor: config.backgroundColor }}
                    title={config.backgroundColor}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-100">
                      {config.name || "Untitled Configuration"}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {config.modelName}
                    </p>

                    {(config.wireframeMode ||
                      config.environmentMode === "studio" ||
                      hasMaterial ||
                      hotspotCount > 0) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {config.wireframeMode ? (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                            Wireframe
                          </span>
                        ) : null}
                        {config.environmentMode === "studio" ? (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                            Studio
                          </span>
                        ) : null}
                        {hasMaterial ? (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">
                            Material
                          </span>
                        ) : null}
                        {hotspotCount > 0 ? (
                          <span className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                            <MapPin className="h-2.5 w-2.5 text-indigo-400" />
                            {hotspotCount}
                          </span>
                        ) : null}
                      </div>
                    )}

                    {config.createdAt ? (
                      <p className="mt-1 text-[10px] text-slate-500">
                        {formatTimestamp(config.createdAt)}
                      </p>
                    ) : null}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    deleteConfig(config._id);
                  }}
                  disabled={isDeleting}
                  aria-label={`Delete ${config.name || config.modelName}`}
                  title="Delete configuration"
                  className="shrink-0 rounded-md p-1.5 text-slate-500 transition hover:bg-red-500/15 hover:text-red-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 cursor-pointer"
                >
                  {isDeleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default SavedConfigs;
