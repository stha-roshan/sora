import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import { updateProfileSchema, updateSkillsSchema, addSkillsSchema } from "./freelancer.validation.js";
import * as freelancerController from "./freelancer.controller.js";

const router = Router();

// every route here is freelancer-only
router.use(authenticate, authorize("FREELANCER"));

router.get("/me/profile", freelancerController.getProfile);
router.put("/me/profile", validate(updateProfileSchema), freelancerController.updateProfile);
router.put("/me/skills", validate(updateSkillsSchema), freelancerController.updateSkills);
router.post("/me/skills", validate(addSkillsSchema), freelancerController.addSkills);
router.delete("/me/skills/:skillId", freelancerController.removeSkill);

export default router;