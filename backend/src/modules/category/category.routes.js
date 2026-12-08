import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import { createCategorySchema, updateCategorySchema } from "./category.validation.js";
import * as categoryController from "./category.controller.js";

const router = Router();

router.get("/", authenticate, categoryController.list);

router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  validate(createCategorySchema),
  categoryController.create
);

router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate(updateCategorySchema),
  categoryController.update
);

export default router;