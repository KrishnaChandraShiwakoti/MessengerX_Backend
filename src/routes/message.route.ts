import { Router } from "express";
import { MessageController } from "../controllers/message.controller";
import { authorizedMiddleware } from "../middleware/authorized.middleware";

const router = Router();
const messageController = new MessageController();

router.use(authorizedMiddleware);

router.post("/", messageController.sendMessage);
router.put("/read", messageController.markAsRead);
// Must be registered before "/:chatId" so "calls" isn't swallowed as a chatId.
router.get("/calls/history", messageController.getCallHistory);
router.get("/:chatId", messageController.getMessages);
router.delete("/:id", messageController.deleteMessage);

export { router as messageRouter };
