import express from "express";
import cors from "cors";
import { ApiError } from "./utils/ApiError.js";
import { ApiResponse } from "./utils/ApiResponse.js";

const app = express();

// Middleware setup
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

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

// 404 handler for unmatched routes
app.use((req, res, next) => {
  next(new ApiError(404, "Route not found"));
});

// Global error handler — catches ApiError and other thrown errors
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: err.errors || [],
  });
});

export default app;
