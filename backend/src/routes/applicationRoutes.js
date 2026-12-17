import { Router } from "express";
import {
  createApplication,
  listApplications,
  rescoreApplication,
  updateApplicationStage,
} from "../controllers/applicationController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.route("/").get(listApplications).post(createApplication);
router.patch("/:id/stage", updateApplicationStage);
router.post("/:id/rescore", rescoreApplication);

export default router;
