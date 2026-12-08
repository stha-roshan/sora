import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import * as userController from "./user.controller.js";

const router = Router();

router.get("/me", authenticate, userController.getMe);
router.get("/authenticate", authenticate, (req, res) => {
  res.status(200).json({ success: true, message:"valid user", data: req.user });
});

export default router;
