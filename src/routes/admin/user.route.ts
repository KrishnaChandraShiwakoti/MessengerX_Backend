import { Router } from "express";
import { AdminUserController } from "../../controllers/admin/user.controller";
import {
  authorizedMiddleware,
  adminMiddleware,
} from "../../middleware/authorized.middleware";

const router = Router();
const adminUserController = new AdminUserController();

router.use(authorizedMiddleware, adminMiddleware);

router.get("/", adminUserController.getAllUsers);
router.post("/", adminUserController.createUser);
router.get("/:id", adminUserController.viewUser);
router.put("/:id", adminUserController.updateUser);

export { router as adminRouter };
