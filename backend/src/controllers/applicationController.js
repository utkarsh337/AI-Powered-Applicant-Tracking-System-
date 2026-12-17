import { APPLICATION_STAGES, Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { Job } from "../models/Job.js";
import { matchCandidateWithAI } from "../services/aiClient.js";

export async function listApplications(req, res, next) {
  try {
    const { jobId, stage } = req.query;
    const filter = {};
    if (jobId) filter.job = jobId;
    if (stage) filter.stage = stage;

    const applications = await Application.find(filter)
      .populate("job", "title department status requiredSkills")
      .populate("candidate", "name email skills experienceYears summary")
      .sort({ aiScore: -1, createdAt: -1 });

    res.json({ applications, stages: APPLICATION_STAGES });
  } catch (err) {
    next(err);
  }
}

export async function createApplication(req, res, next) {
  try {
    const { jobId, candidateId, notes } = req.body;
    if (!jobId || !candidateId) {
      return res.status(400).json({ message: "jobId and candidateId are required." });
    }

    const [job, candidate] = await Promise.all([
      Job.findById(jobId),
      Candidate.findById(candidateId),
    ]);
    if (!job) return res.status(404).json({ message: "Job not found." });
    if (!candidate) return res.status(404).json({ message: "Candidate not found." });

    const existing = await Application.findOne({ job: jobId, candidate: candidateId });
    if (existing) {
      return res.status(409).json({ message: "Candidate has already applied for this job." });
    }

    const match = await matchCandidateWithAI(candidate, job);

    const application = await Application.create({
      job: job._id,
      candidate: candidate._id,
      stage: "Applied",
      aiScore: match.overall_score,
      skillScore: match.skill_score,
      semanticScore: match.semantic_score,
      experienceScore: match.experience_score,
      matchedSkills: match.matched_skills,
      missingSkills: match.missing_skills,
      aiRationale: match.rationale,
      notes: notes || "",
      history: [{ stage: "Applied", note: "Application created and scored by AI engine." }],
    });

    const populated = await application.populate([
      { path: "job", select: "title department status" },
      { path: "candidate", select: "name email skills experienceYears" },
    ]);

    res.status(201).json({ application: populated, match });
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStage(req, res, next) {
  try {
    const { stage, note } = req.body;
    if (stage && !APPLICATION_STAGES.includes(stage)) {
      return res.status(400).json({
        message: `Invalid stage. Allowed stages: ${APPLICATION_STAGES.join(", ")}`,
      });
    }

    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ message: "Application not found." });

    if (stage) {
      application.stage = stage;
      application.history.push({ stage, note: note || `Moved to ${stage}` });
    }
    if (note !== undefined) {
      application.notes = note;
    }

    await application.save();
    const populated = await application.populate([
      { path: "job", select: "title department" },
      { path: "candidate", select: "name email skills" },
    ]);
    res.json({ application: populated });
  } catch (err) {
    next(err);
  }
}

export async function rescoreApplication(req, res, next) {
  try {
    const application = await Application.findById(req.params.id)
      .populate("job")
      .populate("candidate");
    if (!application) return res.status(404).json({ message: "Application not found." });

    const match = await matchCandidateWithAI(application.candidate, application.job);
    application.aiScore = match.overall_score;
    application.skillScore = match.skill_score;
    application.semanticScore = match.semantic_score;
    application.experienceScore = match.experience_score;
    application.matchedSkills = match.matched_skills;
    application.missingSkills = match.missing_skills;
    application.aiRationale = match.rationale;
    await application.save();

    res.json({ application, match });
  } catch (err) {
    next(err);
  }
}
