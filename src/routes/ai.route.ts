import { Router } from "express";
import { AiController } from "../controllers/ai.controller";
import { authorizedMiddleware } from "../middleware/authorized.middleware";

const router = Router();
const aiController = new AiController();

router.use(authorizedMiddleware);
router.post("/chat", aiController.chat);

export { router as aiRouter };
