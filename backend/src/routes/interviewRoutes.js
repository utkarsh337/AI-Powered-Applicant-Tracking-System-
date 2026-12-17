import { Router } from "express";
import {
  deleteInterview,
  listInterviews,
  scheduleInterview,
  updateInterview,
} from "../controllers/interviewController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.route("/").get(listInterviews).post(scheduleInterview);
router.route("/:id").patch(updateInterview).delete(deleteInterview);

export default router;
