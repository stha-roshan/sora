import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import userRoutes from "../modules/user/user.routes.js";
import categoryRoutes from "../modules/category/category.routes.js";
import skillRoutes from "../modules/skill/skill.routes.js";
import freelancerRoutes from "../modules/freelancer/freelancer.routes.js";
import jobRoutes from "../modules/job/job.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/categories", categoryRoutes);
router.use("/skills", skillRoutes);
router.use("/freelancers", freelancerRoutes);
router.use("/jobs", jobRoutes);
// later:
// router.use("/freelancers", freelancerRoutes);

export default router;