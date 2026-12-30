import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Upload a 3D model file (.glb or .gltf)
const uploadModel = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(
      400,
      "No model file uploaded. Attach a .glb or .gltf file under field 'model'",
    );
  }

  const baseUrl = (
    process.env.BASE_URL?.trim() || `${req.protocol}://${req.get("host")}`
  ).replace(/\/+$/, "");

  const modelUrl = `${baseUrl}/uploads/${encodeURIComponent(req.file.filename)}`;

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        modelUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
      },
      "Model uploaded successfully",
    ),
  );
});

export { uploadModel };
