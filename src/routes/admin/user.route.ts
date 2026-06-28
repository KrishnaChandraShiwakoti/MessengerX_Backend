import { Router } from "express";
import { AdminUserController } from "../../controllers/admin/user.controller";
import {
  authorizedMiddleware,
  adminMiddleware,
} from "../../middleware/authorized.middleware";

const router = Router();
const adminUserController = new AdminUserController();

router.use(authorizedMiddleware, adminMiddleware);

router.get("/users", adminUserController.getAllUsers);

export { router as adminRouter };
