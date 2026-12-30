export const TOAST_IDS = {
  upload: "model-upload",
  uploadValidation: "model-upload-validation",
  save: "config-save",
  delete: "config-delete",
  loadConfigs: "configs-load",
  applyConfig: "config-apply",
  hotspot: "hotspot-action",
  unavailable: "service-unavailable",
};

export const TOAST_MESSAGES = {
  serviceUnavailable:
    "Saving and uploads are temporarily unavailable. You can still preview local controls.",
  serverUnreachable:
    "Unable to reach the server right now. Please try again in a moment.",
  unexpectedResponse:
    "Something went wrong while talking to the server. Please try again.",
  serverError:
    "The server ran into a problem. Please try again in a moment.",

  // Upload
  uploadLoading: "Uploading your 3D model…",
  uploadSuccess: "Model uploaded and ready to view.",
  uploadInvalidType:
    "Unsupported file. Please upload a .glb or .gltf 3D model.",
  uploadTooLarge:
    "This file is larger than 25 MB. Try a smaller .glb file.",
  uploadError:
    "Could not upload your 3D model. Please check the file and try again.",

  // Save configuration
  saveLoading: "Saving your configuration…",
  saveSuccess: "Configuration saved to your library.",
  saveInvalidColor:
    "Please choose a valid background color and try saving again.",
  saveError:
    "Could not save this configuration. Please try again in a moment.",

  // Load configurations
  fetchError:
    "Could not load your saved configurations. Please try again in a moment.",
  slowLoadHint:
    "Taking a bit longer than usual. Connecting to your library…",

  // Apply configuration
  applySuccess: (label) => `Applied "${label}".`,

  // Delete configuration
  deleteLoading: "Removing configuration…",
  deleteSuccess: "Configuration removed.",
  deleteAlreadyGone:
    "This configuration was already removed. Try refreshing your library.",
  deleteError:
    "Could not remove this configuration. Please try again in a moment.",

  // Hotspots / annotations
  hotspotAdded: (label) => `Annotation "${label}" added.`,
  hotspotRemoved: (label) =>
    label ? `Annotation "${label}" removed.` : "Annotation removed.",
};

export function getFriendlyErrorMessage(
  error,
  { hasBackend = true, fallback = TOAST_MESSAGES.unexpectedResponse } = {},
) {
  if (!hasBackend) {
    return TOAST_MESSAGES.serviceUnavailable;
  }

  if (error?.code === "ECONNABORTED" || !error?.response) {
    return TOAST_MESSAGES.serverUnreachable;
  }

  const status = error.response.status;
  const serverMessage =
    typeof error.response.data?.message === "string"
      ? error.response.data.message.toLowerCase()
      : "";

  if (status === 413 || serverMessage.includes("too large")) {
    return TOAST_MESSAGES.uploadTooLarge;
  }

  if (
    status === 400 &&
    (serverMessage.includes("file type") ||
      serverMessage.includes(".glb") ||
      serverMessage.includes("no model file"))
  ) {
    return TOAST_MESSAGES.uploadInvalidType;
  }

  if (status === 400 && serverMessage.includes("hex color")) {
    return TOAST_MESSAGES.saveInvalidColor;
  }

  if (status === 404 && serverMessage.includes("setting")) {
    return TOAST_MESSAGES.deleteAlreadyGone;
  }

  if (status === 404) {
    return TOAST_MESSAGES.unexpectedResponse;
  }

  if (status >= 500) {
    return TOAST_MESSAGES.serverError;
  }

  return fallback;
}
