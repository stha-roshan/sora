import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";

const router = Router();

router.use("/auth", authRoutes);
// later:
// router.use("/users", userRoutes);
// router.use("/freelancers", freelancerRoutes);

export default router;