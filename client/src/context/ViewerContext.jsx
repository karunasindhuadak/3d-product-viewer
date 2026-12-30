import { createContext, useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  getFriendlyErrorMessage,
  TOAST_IDS,
  TOAST_MESSAGES,
} from "../lib/toastMessages.js";

const backendUrl = (import.meta.env.VITE_BACKEND_URL || "")
  .trim()
  .replace(/\/+$/, "");
const hasBackend = Boolean(backendUrl);
axios.defaults.baseURL = backendUrl;
axios.defaults.withCredentials = true;
axios.defaults.timeout = 65000;

const isValidApiEnvelope = (data) =>
  Boolean(data && typeof data === "object" && "success" in data);

const DEFAULT_MODEL_URL = "/models/sample-product.glb";
const DEFAULT_MODEL_NAME = "sample-product.glb";
const DEFAULT_BG_COLOR = "#0f172a";
const DEFAULT_MATERIAL_OPTIONS = {
  tint: null,
  metalness: null,
  roughness: null,
};
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".glb", ".gltf"];

const serializeMaterialOptions = (options) => {
  if (!options || typeof options !== "object") {
    return undefined;
  }

  const cleaned = {};
  if (typeof options.tint === "string" && options.tint.trim()) {
    cleaned.tint = options.tint.trim();
  }
  if (
    typeof options.metalness === "number" &&
    Number.isFinite(options.metalness)
  ) {
    cleaned.metalness = options.metalness;
  }
  if (
    typeof options.roughness === "number" &&
    Number.isFinite(options.roughness)
  ) {
    cleaned.roughness = options.roughness;
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
};

const normalizeMaterialOptions = (options) => ({
  tint:
    typeof options?.tint === "string" && options.tint.trim()
      ? options.tint.trim()
      : null,
  metalness:
    typeof options?.metalness === "number" &&
    Number.isFinite(options.metalness)
      ? options.metalness
      : null,
  roughness:
    typeof options?.roughness === "number" &&
    Number.isFinite(options.roughness)
      ? options.roughness
      : null,
});

const generateHotspotId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `hs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

// eslint-disable-next-line react-refresh/only-export-components
export const ViewerContext = createContext();

export const ViewerProvider = ({ children }) => {
  const [modelUrl, setModelUrl] = useState(DEFAULT_MODEL_URL);
  const [modelName, setModelName] = useState(DEFAULT_MODEL_NAME);
  const [modelSize, setModelSize] = useState(null);
  const [backgroundColor, setBackgroundColor] = useState(DEFAULT_BG_COLOR);
  const [wireframeMode, setWireframeMode] = useState(false);

  const [materialOptions, setMaterialOptions] = useState(
    DEFAULT_MATERIAL_OPTIONS,
  );
  const [environmentMode, setEnvironmentMode] = useState("minimal");
  const [hotspots, setHotspots] = useState([]);
  const [showHotspots, setShowHotspots] = useState(true);
  const [isAddingHotspot, setIsAddingHotspot] = useState(false);
  const [selectedHotspotId, setSelectedHotspotId] = useState(null);

  const [savedConfigs, setSavedConfigs] = useState([]);
  const [activeConfigId, setActiveConfigId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingConfigs, setIsLoadingConfigs] = useState(true);
  const [configsError, setConfigsError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const updateMaterialOption = useCallback((key, value) => {
    setMaterialOptions((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const resetMaterialOptions = useCallback(() => {
    setMaterialOptions({ ...DEFAULT_MATERIAL_OPTIONS });
  }, []);

  const addHotspot = useCallback(({ label, description, position }) => {
    if (!label?.trim() || !position) return null;

    const newHotspot = {
      id: generateHotspotId(),
      label: label.trim(),
      description: typeof description === "string" ? description.trim() : "",
      position: {
        x: position.x,
        y: position.y,
        z: position.z,
      },
    };

    setHotspots((prev) => [...prev, newHotspot]);
    setShowHotspots(true);
    setIsAddingHotspot(false);
    setSelectedHotspotId(newHotspot.id);
    toast.success(TOAST_MESSAGES.hotspotAdded(newHotspot.label), {
      id: TOAST_IDS.hotspot,
    });
    return newHotspot;
  }, []);

  const removeHotspot = useCallback(
    (id) => {
      if (!id) return;
      const target = hotspots.find((item) => item.id === id);
      setHotspots((prev) => prev.filter((item) => item.id !== id));
      setSelectedHotspotId((prev) => (prev === id ? null : prev));
      toast.success(TOAST_MESSAGES.hotspotRemoved(target?.label), {
        id: TOAST_IDS.hotspot,
      });
    },
    [hotspots],
  );

  const fetchConfigs = useCallback(async ({ showErrorToast = true } = {}) => {
    if (!hasBackend) {
      setConfigsError(TOAST_MESSAGES.serviceUnavailable);
      setIsLoadingConfigs(false);
      if (showErrorToast) {
        toast.error(TOAST_MESSAGES.serviceUnavailable, {
          id: TOAST_IDS.unavailable,
        });
      }
      return;
    }

    setIsLoadingConfigs(true);
    setConfigsError(null);
    try {
      const { data } = await axios.get("/api/settings");
      if (!isValidApiEnvelope(data)) {
        setConfigsError(TOAST_MESSAGES.unexpectedResponse);
        if (showErrorToast) {
          toast.error(TOAST_MESSAGES.unexpectedResponse, {
            id: TOAST_IDS.loadConfigs,
          });
        }
        return;
      }
      if (data.success) {
        setSavedConfigs(Array.isArray(data.data) ? data.data : []);
        toast.dismiss(TOAST_IDS.loadConfigs);
      } else {
        setConfigsError(TOAST_MESSAGES.fetchError);
        if (showErrorToast) {
          toast.error(TOAST_MESSAGES.fetchError, {
            id: TOAST_IDS.loadConfigs,
          });
        }
      }
    } catch (error) {
      const message = getFriendlyErrorMessage(error, {
        hasBackend,
        fallback: TOAST_MESSAGES.fetchError,
      });
      setConfigsError(message);
      if (showErrorToast) {
        toast.error(message, { id: TOAST_IDS.loadConfigs });
      }
    } finally {
      setIsLoadingConfigs(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadInitialConfigs = async () => {
      if (!hasBackend) {
        setConfigsError(TOAST_MESSAGES.serviceUnavailable);
        setIsLoadingConfigs(false);
        toast.error(TOAST_MESSAGES.serviceUnavailable, {
          id: TOAST_IDS.unavailable,
        });
        return;
      }

      try {
        const { data } = await axios.get("/api/settings");
        if (cancelled) return;
        if (!isValidApiEnvelope(data)) {
          setConfigsError(TOAST_MESSAGES.unexpectedResponse);
          toast.error(TOAST_MESSAGES.unexpectedResponse, {
            id: TOAST_IDS.loadConfigs,
          });
          return;
        }
        if (data.success) {
          setSavedConfigs(Array.isArray(data.data) ? data.data : []);
          setConfigsError(null);
        } else {
          setConfigsError(TOAST_MESSAGES.fetchError);
          toast.error(TOAST_MESSAGES.fetchError, {
            id: TOAST_IDS.loadConfigs,
          });
        }
      } catch (error) {
        if (cancelled) return;
        const message = getFriendlyErrorMessage(error, {
          hasBackend,
          fallback: TOAST_MESSAGES.fetchError,
        });
        setConfigsError(message);
        toast.error(message, { id: TOAST_IDS.loadConfigs });
      } finally {
        if (!cancelled) setIsLoadingConfigs(false);
      }
    };

    loadInitialConfigs();
    return () => {
      cancelled = true;
    };
  }, []);

  const uploadModel = useCallback(async (file) => {
    if (!file) return null;

    if (!hasBackend) {
      toast.error(TOAST_MESSAGES.serviceUnavailable, {
        id: TOAST_IDS.unavailable,
      });
      return null;
    }

    const lowerName = (file.name || "").toLowerCase();
    const isValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext),
    );
    if (!isValidExt) {
      toast.error(TOAST_MESSAGES.uploadInvalidType, {
        id: TOAST_IDS.uploadValidation,
      });
      return null;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error(TOAST_MESSAGES.uploadTooLarge, {
        id: TOAST_IDS.uploadValidation,
      });
      return null;
    }

    const formData = new FormData();
    formData.append("model", file);

    setIsUploading(true);
    toast.loading(TOAST_MESSAGES.uploadLoading, { id: TOAST_IDS.upload });
    try {
      const { data } = await axios.post("/api/models/upload", formData);
      if (isValidApiEnvelope(data) && data.success && data.data?.modelUrl) {
        setModelUrl(data.data.modelUrl);
        setModelName(data.data.originalName || data.data.filename || file.name);
        setModelSize(data.data.size ?? file.size);
        setMaterialOptions({ ...DEFAULT_MATERIAL_OPTIONS });
        setHotspots([]);
        setIsAddingHotspot(false);
        setSelectedHotspotId(null);
        setActiveConfigId(null);
        toast.success(TOAST_MESSAGES.uploadSuccess, { id: TOAST_IDS.upload });
        return data.data;
      }
      toast.error(TOAST_MESSAGES.uploadError, { id: TOAST_IDS.upload });
      return null;
    } catch (error) {
      toast.error(
        getFriendlyErrorMessage(error, {
          hasBackend,
          fallback: TOAST_MESSAGES.uploadError,
        }),
        { id: TOAST_IDS.upload },
      );
      return null;
    } finally {
      setIsUploading(false);
    }
  }, []);

  const saveConfig = useCallback(
    async (name) => {
      if (!hasBackend) {
        toast.error(TOAST_MESSAGES.serviceUnavailable, {
          id: TOAST_IDS.unavailable,
        });
        return null;
      }

      setIsSaving(true);
      toast.loading(TOAST_MESSAGES.saveLoading, { id: TOAST_IDS.save });
      try {
        const trimmedName = typeof name === "string" ? name.trim() : "";
        const payload = {
          name: trimmedName || undefined,
          modelName,
          modelUrl,
          backgroundColor,
          wireframeMode,
          environmentMode,
          materialOptions: serializeMaterialOptions(materialOptions),
          hotspots,
        };

        const { data } = await axios.post("/api/settings", payload);
        if (isValidApiEnvelope(data) && data.success && data.data) {
          setSavedConfigs((prev) => [data.data, ...prev]);
          setActiveConfigId(data.data._id);
          toast.success(TOAST_MESSAGES.saveSuccess, { id: TOAST_IDS.save });
          return data.data;
        }
        toast.error(TOAST_MESSAGES.saveError, { id: TOAST_IDS.save });
        return null;
      } catch (error) {
        toast.error(
          getFriendlyErrorMessage(error, {
            hasBackend,
            fallback: TOAST_MESSAGES.saveError,
          }),
          { id: TOAST_IDS.save },
        );
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [
      modelName,
      modelUrl,
      backgroundColor,
      wireframeMode,
      environmentMode,
      materialOptions,
      hotspots,
    ],
  );

  const applyConfig = useCallback((config) => {
    if (!config) return;
    const restoredHotspots = Array.isArray(config.hotspots)
      ? config.hotspots
      : [];

    setModelUrl(config.modelUrl);
    setModelName(config.modelName);
    setModelSize(null);
    setBackgroundColor(config.backgroundColor);
    setWireframeMode(Boolean(config.wireframeMode));
    setEnvironmentMode(
      config.environmentMode === "studio" ? "studio" : "minimal",
    );
    setMaterialOptions(normalizeMaterialOptions(config.materialOptions));
    setHotspots(restoredHotspots);
    setIsAddingHotspot(false);
    setSelectedHotspotId(null);
    if (restoredHotspots.length > 0) {
      setShowHotspots(true);
    }
    setActiveConfigId(config._id || null);
    toast.success(
      TOAST_MESSAGES.applySuccess(config.name || config.modelName),
      { id: TOAST_IDS.applyConfig },
    );
  }, []);

  const deleteConfig = useCallback(async (id) => {
    if (!id) return false;
    if (!hasBackend) {
      toast.error(TOAST_MESSAGES.serviceUnavailable, {
        id: TOAST_IDS.unavailable,
      });
      return false;
    }
    setDeletingId(id);
    toast.loading(TOAST_MESSAGES.deleteLoading, { id: TOAST_IDS.delete });
    try {
      const { data } = await axios.delete(`/api/settings/${id}`);
      if (isValidApiEnvelope(data) && data.success) {
        setSavedConfigs((prev) => prev.filter((item) => item._id !== id));
        setActiveConfigId((prev) => (prev === id ? null : prev));
        toast.success(TOAST_MESSAGES.deleteSuccess, { id: TOAST_IDS.delete });
        return true;
      }
      toast.error(TOAST_MESSAGES.deleteError, { id: TOAST_IDS.delete });
      return false;
    } catch (error) {
      toast.error(
        getFriendlyErrorMessage(error, {
          hasBackend,
          fallback: TOAST_MESSAGES.deleteError,
        }),
        { id: TOAST_IDS.delete },
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }, []);

  const value = {
    modelUrl,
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
    savedConfigs,
    activeConfigId,
    isUploading,
    isSaving,
    isLoadingConfigs,
    configsError,
    deletingId,
    setBackgroundColor,
    setWireframeMode,
    updateMaterialOption,
    resetMaterialOptions,
    setEnvironmentMode,
    setShowHotspots,
    setIsAddingHotspot,
    setSelectedHotspotId,
    addHotspot,
    removeHotspot,
    uploadModel,
    saveConfig,
    fetchConfigs,
    applyConfig,
    deleteConfig,
  };

  return (
    <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>
  );
};
