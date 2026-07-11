import { Router } from "express";
import { UserController } from "../controllers/user.controller";
import { authorizedMiddleware } from "../middleware/authorized.middleware";
import { uploads } from "../middleware/upload.middleware";

const userController = new UserController();
const router = Router();

router.post("/register", userController.createUser);
router.post("/login", userController.loginUser);
router.get("/whoami", authorizedMiddleware, userController.whoami);
router.get("/search", authorizedMiddleware, userController.searchUsers);
router.put(
  "/update",
  authorizedMiddleware,
  uploads.single("profileImage"),
  userController.updateUser,
);
router.put(
  "/change-password",
  authorizedMiddleware,
  userController.changePassword,
);

export { router as userRouter };
