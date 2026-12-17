import { Router } from "express";
import {
  createCandidate,
  deleteCandidate,
  getCandidateById,
  listCandidates,
  updateCandidate,
  uploadCandidateResume,
} from "../controllers/candidateController.js";
import { protect } from "../middleware/auth.js";
import { resumeUpload } from "../middleware/upload.js";

const router = Router();

router.use(protect);
router.route("/").get(listCandidates).post(createCandidate);
router.post("/upload-resume", resumeUpload.single("resume"), uploadCandidateResume);
router.route("/:id").get(getCandidateById).put(updateCandidate).delete(deleteCandidate);

export default router;
