import { Router } from "express";
import { UserController } from "../controllers/user.controller";

const userController = new UserController();
const router = Router();

router.post("/register", (req, res) => userController.createUser(req, res));
router.post("/login", (req, res) => userController.loginUser(req, res));

export { router as userRouter };
