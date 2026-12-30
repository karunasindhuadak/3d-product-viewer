import { Router } from "express";
import { uploadModel } from "../controllers/model.controller.js";
import { upload } from "../middlewares/multer.middleware.js";

const modelRouter = Router();

modelRouter.post("/upload", upload.single("model"), uploadModel);

export default modelRouter;
