import { Candidate } from "../models/Candidate.js";
import { parseResumeFileWithAI, parseResumeTextWithAI } from "../services/aiClient.js";

export async function listCandidates(req, res, next) {
  try {
    const { search, skill } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { summary: { $regex: search, $options: "i" } },
      ];
    }
    if (skill) {
      filter.skills = { $regex: skill, $options: "i" };
    }
    const candidates = await Candidate.find(filter).sort({ createdAt: -1 });
    res.json({ candidates });
  } catch (err) {
    next(err);
  }
}

export async function createCandidate(req, res, next) {
  try {
    const { name, email, phone, skills, experienceYears, education, summary, resumeText, source } = req.body;
    let parsed = null;

    if (resumeText && (!skills || !skills.length)) {
      try {
        parsed = await parseResumeTextWithAI(resumeText);
      } catch {
        parsed = null;
      }
    }

    const finalName = name || parsed?.name;
    const finalEmail = email || parsed?.email;
    if (!finalName || !finalEmail) {
      return res.status(400).json({ message: "Candidate name and email are required." });
    }

    const candidate = await Candidate.create({
      name: finalName,
      email: finalEmail,
      phone: phone || parsed?.phone || "",
      skills: Array.isArray(skills) && skills.length ? skills : parsed?.skills || [],
      experienceYears: Number(experienceYears ?? parsed?.experience_years ?? 0),
      education: Array.isArray(education) && education.length ? education : parsed?.education || [],
      summary: summary || parsed?.summary || "",
      resumeText: resumeText || parsed?.raw_text || "",
      extractionMethod: parsed ? parsed.extraction_method : "manual",
      source: source || "Manual Entry",
    });

    res.status(201).json({ candidate });
  } catch (err) {
    next(err);
  }
}

export async function uploadCandidateResume(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Resume file (PDF, DOCX, or TXT) is required." });
    }

    let parsed = {};
    try {
      parsed = await parseResumeFileWithAI(req.file.path, req.file.originalname);
    } catch {
      parsed = {
        extraction_method: "upload_only",
        skills: [],
        education: [],
        experience_years: 0,
        summary: "Resume uploaded; AI parser unavailable.",
        raw_text: "",
      };
    }

    const name = req.body.name || parsed.name || req.file.originalname.replace(/\.[^.]+$/, "");
    const email = req.body.email || parsed.email || `pending-${Date.now()}@example.com`;

    const candidate = await Candidate.create({
      name,
      email,
      phone: req.body.phone || parsed.phone || "",
      skills: parsed.skills || [],
      experienceYears: Number(req.body.experienceYears ?? parsed.experience_years ?? 0),
      education: parsed.education || [],
      summary: parsed.summary || "",
      resumeText: parsed.raw_text || "",
      resumeFileName: req.file.originalname,
      resumeFilePath: req.file.filename,
      extractionMethod: parsed.extraction_method || "nlp",
      source: "Resume Upload",
    });

    res.status(201).json({ candidate, parsed });
  } catch (err) {
    next(err);
  }
}

export async function getCandidateById(req, res, next) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ message: "Candidate not found." });
    res.json({ candidate });
  } catch (err) {
    next(err);
  }
}

export async function updateCandidate(req, res, next) {
  try {
    const candidate = await Candidate.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!candidate) return res.status(404).json({ message: "Candidate not found." });
    res.json({ candidate });
  } catch (err) {
    next(err);
  }
}

export async function deleteCandidate(req, res, next) {
  try {
    const candidate = await Candidate.findByIdAndDelete(req.params.id);
    if (!candidate) return res.status(404).json({ message: "Candidate not found." });
    res.json({ message: "Candidate removed." });
  } catch (err) {
    next(err);
  }
}
