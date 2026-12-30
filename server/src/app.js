import express from "express";
import cors from "cors";
import path from "path";
import multer from "multer";
import { UPLOAD_DIR } from "./middlewares/multer.middleware.js";
import { ApiError } from "./utils/ApiError.js";
import { ApiResponse } from "./utils/ApiResponse.js";

const app = express();

// Trust first reverse proxy (e.g., Render) so req.protocol respects X-Forwarded-Proto
app.set("trust proxy", 1);

// Middleware setup
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",")
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean),
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded 3D models statically with proper MIME types
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    setHeaders: (res, filePath) => {
      const ext = path.extname(filePath).toLowerCase();
      if (ext === ".glb") {
        res.setHeader("Content-Type", "model/gltf-binary");
      } else if (ext === ".gltf") {
        res.setHeader("Content-Type", "model/gltf+json");
      }
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);

// Health check route
app.get("/api/health", (req, res) => {
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { status: "ok", timestamp: new Date().toISOString() },
        "Server is running",
      ),
    );
});

// routes import
import modelRouter from "./routes/model.routes.js";
import settingRouter from "./routes/setting.routes.js";

// routes declaration
app.use("/api/models", modelRouter);
app.use("/api/settings", settingRouter);

// 404 handler for unmatched routes
app.use((req, res, next) => {
  next(new ApiError(404, "Route not found"));
});

// Global error handler — catches ApiError and other thrown errors
app.use((err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";
  let errors = err.errors || [];

  if (err instanceof multer.MulterError) {
    statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File too large. Maximum allowed size is 25MB"
        : err.message;
    errors = [];
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    errors = Object.values(err.errors || {}).map((e) => e.message);
    message = errors[0] || "Validation failed";
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors,
  });
});

export default app;
