import { Router } from "express";
import { ConfigController } from "../controllers/config.controller";
import { authorizedMiddleware } from "../middleware/authorized.middleware";

const router = Router();
const configController = new ConfigController();

router.use(authorizedMiddleware);

router.get("/ice-servers", configController.getIceServers);

export { router as configRouter };
