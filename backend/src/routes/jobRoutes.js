import { Router } from "express";
import {
  createJob,
  deleteJob,
  getJobById,
  listJobs,
  rankCandidatesForJob,
  updateJob,
} from "../controllers/jobController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.route("/").get(listJobs).post(createJob);
router.route("/:id").get(getJobById).put(updateJob).delete(deleteJob);
router.post("/:id/rank", rankCandidatesForJob);

export default router;
