import { Router } from "express";
import { ChatController } from "../controllers/chat.controller";
import { authorizedMiddleware } from "../middleware/authorized.middleware";

const router = Router();
const chatController = new ChatController();

router.use(authorizedMiddleware);

router.post("/direct", chatController.createDirectChat);
router.post("/group", chatController.createGroupChat);
router.get("/", chatController.getUserChats);
router.get("/:id", chatController.getChatById);
router.put("/:id/group", chatController.updateGroupChat);
router.post("/:id/members", chatController.addGroupMembers);
router.delete("/:id/members", chatController.removeGroupMember);
router.post("/:id/leave", chatController.leaveGroupChat);

export { router as chatRouter };
