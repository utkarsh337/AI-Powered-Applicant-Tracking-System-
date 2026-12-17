import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { Job } from "../models/Job.js";
import { rankCandidatesWithAI } from "../services/aiClient.js";

export async function listJobs(req, res, next) {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
        { requiredSkills: { $regex: search, $options: "i" } },
      ];
    }
    const jobs = await Job.find(filter).sort({ createdAt: -1 });
    res.json({ jobs });
  } catch (err) {
    next(err);
  }
}

export async function createJob(req, res, next) {
  try {
    const { title, department, location, employmentType, description, requiredSkills, minExperienceYears, salaryRange } = req.body;
    if (!title || !description) {
      return res.status(400).json({ message: "Job title and description are required." });
    }
    const normalizedSkills = Array.isArray(requiredSkills)
      ? requiredSkills
      : String(requiredSkills || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const job = await Job.create({
      title,
      department,
      location,
      employmentType,
      description,
      requiredSkills: normalizedSkills,
      minExperienceYears: Number(minExperienceYears) || 0,
      salaryRange,
      createdBy: req.user?._id,
    });
    res.status(201).json({ job });
  } catch (err) {
    next(err);
  }
}

export async function getJobById(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found." });
    const applications = await Application.find({ job: job._id })
      .populate("candidate")
      .sort({ aiScore: -1 });
    res.json({ job, applications });
  } catch (err) {
    next(err);
  }
}

export async function updateJob(req, res, next) {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!job) return res.status(404).json({ message: "Job not found." });
    res.json({ job });
  } catch (err) {
    next(err);
  }
}

export async function deleteJob(req, res, next) {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found." });
    await Application.deleteMany({ job: job._id });
    res.json({ message: "Job and associated applications removed." });
  } catch (err) {
    next(err);
  }
}

export async function rankCandidatesForJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found." });

    const candidateIds = req.body?.candidateIds;
    const filter = Array.isArray(candidateIds) && candidateIds.length
      ? { _id: { $in: candidateIds } }
      : {};
    const candidates = await Candidate.find(filter);

    if (!candidates.length) {
      return res.json({
        job_id: String(job._id),
        job_title: job.title,
        total_candidates: 0,
        ranked_candidates: [],
      });
    }

    const ranking = await rankCandidatesWithAI(job, candidates);
    res.json(ranking);
  } catch (err) {
    next(err);
  }
}
