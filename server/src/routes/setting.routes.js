import { Router } from "express";
import {
  createSetting,
  deleteSetting,
  getSettings,
} from "../controllers/setting.controller.js";

const settingRouter = Router();

settingRouter.post("/", createSetting);
settingRouter.get("/", getSettings);
settingRouter.delete("/:id", deleteSetting);

export default settingRouter;
