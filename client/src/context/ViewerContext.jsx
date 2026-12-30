import { createContext, useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

const backendUrl = import.meta.env.VITE_BACKEND_URL;
axios.defaults.baseURL = backendUrl;
axios.defaults.withCredentials = true;

const DEFAULT_MODEL_URL = "/models/sample-product.glb";
const DEFAULT_MODEL_NAME = "sample-product.glb";
const DEFAULT_BG_COLOR = "#0f172a";
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".glb", ".gltf"];

// eslint-disable-next-line react-refresh/only-export-components
export const ViewerContext = createContext();

export const ViewerProvider = ({ children }) => {
  const [modelUrl, setModelUrl] = useState(DEFAULT_MODEL_URL);
  const [modelName, setModelName] = useState(DEFAULT_MODEL_NAME);
  const [modelSize, setModelSize] = useState(null);
  const [backgroundColor, setBackgroundColor] = useState(DEFAULT_BG_COLOR);
  const [wireframeMode, setWireframeMode] = useState(false);

  const [savedConfigs, setSavedConfigs] = useState([]);
  const [activeConfigId, setActiveConfigId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingConfigs, setIsLoadingConfigs] = useState(true);
  const [configsError, setConfigsError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchConfigs = useCallback(async ({ showErrorToast = true } = {}) => {
    setIsLoadingConfigs(true);
    setConfigsError(null);
    try {
      const { data } = await axios.get("/api/settings");
      if (data.success) {
        setSavedConfigs(Array.isArray(data.data) ? data.data : []);
      } else {
        const message = data.message || "Failed to load saved configurations";
        setConfigsError(message);
        if (showErrorToast) toast.error(message);
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to load saved configurations";
      setConfigsError(message);
      if (showErrorToast) toast.error(message);
    } finally {
      setIsLoadingConfigs(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadInitialConfigs = async () => {
      try {
        const { data } = await axios.get("/api/settings");
        if (cancelled) return;
        if (data.success) {
          setSavedConfigs(Array.isArray(data.data) ? data.data : []);
          setConfigsError(null);
        } else {
          setConfigsError(
            data.message || "Failed to load saved configurations",
          );
        }
      } catch (error) {
        if (cancelled) return;
        const message =
          error.response?.data?.message ||
          error.message ||
          "Failed to load saved configurations";
        setConfigsError(message);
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

    const lowerName = (file.name || "").toLowerCase();
    const isValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext),
    );
    if (!isValidExt) {
      toast.error("Invalid file type. Please choose a .glb or .gltf file.");
      return null;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("File too large. Maximum allowed size is 25MB.");
      return null;
    }

    const formData = new FormData();
    formData.append("model", file);

    setIsUploading(true);
    try {
      const { data } = await axios.post("/api/models/upload", formData);
      if (data.success && data.data?.modelUrl) {
        setModelUrl(data.data.modelUrl);
        setModelName(data.data.originalName || data.data.filename || file.name);
        setModelSize(data.data.size ?? file.size);
        setActiveConfigId(null);
        toast.success(data.message || "Model uploaded successfully");
        return data.data;
      }
      toast.error(data.message || "Failed to upload model");
      return null;
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to upload model",
      );
      return null;
    } finally {
      setIsUploading(false);
    }
  }, []);

  const saveConfig = useCallback(
    async (name) => {
      setIsSaving(true);
      try {
        const trimmedName = typeof name === "string" ? name.trim() : "";
        const payload = {
          name: trimmedName || undefined,
          modelName,
          modelUrl,
          backgroundColor,
          wireframeMode,
        };

        const { data } = await axios.post("/api/settings", payload);
        if (data.success && data.data) {
          setSavedConfigs((prev) => [data.data, ...prev]);
          setActiveConfigId(data.data._id);
          toast.success(data.message || "Configuration saved");
          return data.data;
        }
        toast.error(data.message || "Failed to save configuration");
        return null;
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            error.message ||
            "Failed to save configuration",
        );
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [modelName, modelUrl, backgroundColor, wireframeMode],
  );

  const applyConfig = useCallback((config) => {
    if (!config) return;
    setModelUrl(config.modelUrl);
    setModelName(config.modelName);
    setModelSize(null);
    setBackgroundColor(config.backgroundColor);
    setWireframeMode(Boolean(config.wireframeMode));
    setActiveConfigId(config._id || null);
    toast.success(`Loaded "${config.name || config.modelName}"`);
  }, []);

  const deleteConfig = useCallback(async (id) => {
    if (!id) return false;
    setDeletingId(id);
    try {
      const { data } = await axios.delete(`/api/settings/${id}`);
      if (data.success) {
        setSavedConfigs((prev) => prev.filter((item) => item._id !== id));
        setActiveConfigId((prev) => (prev === id ? null : prev));
        toast.success(data.message || "Configuration deleted");
        return true;
      }
      toast.error(data.message || "Failed to delete configuration");
      return false;
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete configuration",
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
    savedConfigs,
    activeConfigId,
    isUploading,
    isSaving,
    isLoadingConfigs,
    configsError,
    deletingId,
    setBackgroundColor,
    setWireframeMode,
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
