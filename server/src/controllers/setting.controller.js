import { Setting } from "../models/setting.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

// Save a new viewer configuration
const createSetting = asyncHandler(async (req, res) => {
  const {
    name,
    modelName,
    modelUrl,
    backgroundColor,
    wireframeMode,
    materialOptions,
    environmentMode,
    hotspots,
  } = req.body || {};

  const errors = [];

  if (typeof modelName !== "string" || !modelName.trim()) {
    errors.push("modelName is required");
  }

  if (typeof modelUrl !== "string" || !modelUrl.trim()) {
    errors.push("modelUrl is required");
  }

  if (typeof backgroundColor !== "string" || !backgroundColor.trim()) {
    errors.push("backgroundColor is required");
  } else if (!HEX_COLOR_REGEX.test(backgroundColor.trim())) {
    errors.push("backgroundColor must be a valid #RRGGBB hex color");
  }

  if (
    environmentMode !== undefined &&
    environmentMode !== "minimal" &&
    environmentMode !== "studio"
  ) {
    errors.push('environmentMode must be either "minimal" or "studio"');
  }

  if (materialOptions !== undefined) {
    if (
      typeof materialOptions !== "object" ||
      materialOptions === null ||
      Array.isArray(materialOptions)
    ) {
      errors.push("materialOptions must be an object");
    } else {
      const { metalness, roughness } = materialOptions;
      if (
        metalness !== undefined &&
        (typeof metalness !== "number" ||
          !Number.isFinite(metalness) ||
          metalness < 0 ||
          metalness > 1)
      ) {
        errors.push("materialOptions.metalness must be a number between 0 and 1");
      }
      if (
        roughness !== undefined &&
        (typeof roughness !== "number" ||
          !Number.isFinite(roughness) ||
          roughness < 0 ||
          roughness > 1)
      ) {
        errors.push("materialOptions.roughness must be a number between 0 and 1");
      }
    }
  }

  if (hotspots !== undefined && !Array.isArray(hotspots)) {
    errors.push("hotspots must be an array");
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0], errors);
  }

  const setting = await Setting.create({
    name: typeof name === "string" && name.trim() ? name.trim() : undefined,
    modelName: modelName.trim(),
    modelUrl: modelUrl.trim(),
    backgroundColor: backgroundColor.trim(),
    wireframeMode,
    materialOptions,
    environmentMode,
    hotspots,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, setting, "Setting saved successfully"));
});

// Get all saved viewer configurations (newest first)
const getSettings = asyncHandler(async (req, res) => {
  const settings = await Setting.find().sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, settings, "Settings fetched successfully"));
});

// Delete a saved viewer configuration by ID
const deleteSetting = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!OBJECT_ID_REGEX.test(id)) {
    throw new ApiError(400, "Invalid setting ID");
  }

  const deletedSetting = await Setting.findByIdAndDelete(id);

  if (!deletedSetting) {
    throw new ApiError(404, "Setting not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, deletedSetting, "Setting deleted successfully"),
    );
});

export { createSetting, getSettings, deleteSetting };
