import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import { createJobSchema } from "./job.validation.js";
import * as jobController from "./job.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", jobController.list);
router.get("/mine", authorize("CLIENT"), jobController.listMine); // must come before "/:id"
router.post("/", authorize("CLIENT"), validate(createJobSchema), jobController.create);
router.get("/:id", jobController.getOne);

export default router;