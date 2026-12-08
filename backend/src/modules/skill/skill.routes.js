import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import { createSkillSchema, updateSkillSchema } from "./skill.validation.js";
import * as skillController from "./skill.controller.js";

const router = Router();

router.get("/", authenticate, skillController.list);

router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  validate(createSkillSchema),
  skillController.create
);

router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate(updateSkillSchema),
  skillController.update
);

export default router;