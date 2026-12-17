import fs from "node:fs";
import axios from "axios";
import FormData from "form-data";
import { env } from "../config/env.js";

const client = axios.create({
  baseURL: env.aiServiceUrl,
  timeout: 15000,
});

export async function checkAiHealth() {
  try {
    const { data } = await client.get("/health", { timeout: 3000 });
    return { reachable: true, ...data };
  } catch {
    return { reachable: false, status: "unavailable" };
  }
}

export async function parseResumeFileWithAI(filePath, originalName) {
  const form = new FormData();
  form.append("file", fs.createReadStream(filePath), originalName);

  const { data } = await client.post("/api/ai/parse-resume", form, {
    headers: form.getHeaders(),
  });
  return data;
}

export async function parseResumeTextWithAI(text) {
  const { data } = await client.post("/api/ai/parse-text", { text });
  return data;
}

export function localFallbackMatch(candidate, job) {
  const reqSkills = (job.requiredSkills || []).map((s) => s.toLowerCase());
  const candSkills = new Set((candidate.skills || []).map((s) => s.toLowerCase()));
  const matched = reqSkills.filter((s) => candSkills.has(s));
  const missing = reqSkills.filter((s) => !candSkills.has(s));
  const skillScore = reqSkills.length ? (matched.length / reqSkills.length) * 100 : 75;
  const minExp = job.minExperienceYears || 0;
  const expScore =
    minExp <= 0 ? 100 : Math.min(((candidate.experienceYears || 0) / minExp) * 100, 100);
  const overall = Number((0.65 * skillScore + 0.35 * expScore).toFixed(2));

  return {
    candidate_id: String(candidate._id || candidate.id || ""),
    candidate_name: candidate.name,
    overall_score: overall,
    skill_score: Number(skillScore.toFixed(2)),
    semantic_score: Number(skillScore.toFixed(2)),
    experience_score: Number(expScore.toFixed(2)),
    matched_skills: matched,
    missing_skills: missing,
    rationale: `Fallback scoring: ${overall}% match (${matched.length}/${reqSkills.length} required skills).`,
    scoring_mode: "fallback",
  };
}

export async function matchCandidateWithAI(candidate, job) {
  try {
    const { data } = await client.post("/api/ai/match-candidate", {
      candidate: {
        candidate_id: String(candidate._id || ""),
        name: candidate.name,
        skills: candidate.skills || [],
        experience_years: candidate.experienceYears || 0,
        resume_text: candidate.resumeText || "",
        summary: candidate.summary || "",
      },
      job: {
        job_id: String(job._id || ""),
        title: job.title,
        description: job.description,
        required_skills: job.requiredSkills || [],
        min_experience_years: job.minExperienceYears || 0,
      },
    });
    return data;
  } catch {
    return localFallbackMatch(candidate, job);
  }
}

export async function rankCandidatesWithAI(job, candidates) {
  try {
    const { data } = await client.post("/api/ai/rank-candidates", {
      job: {
        job_id: String(job._id || ""),
        title: job.title,
        description: job.description,
        required_skills: job.requiredSkills || [],
        min_experience_years: job.minExperienceYears || 0,
      },
      candidates: candidates.map((c) => ({
        candidate_id: String(c._id || ""),
        name: c.name,
        skills: c.skills || [],
        experience_years: c.experienceYears || 0,
        resume_text: c.resumeText || "",
        summary: c.summary || "",
      })),
    });
    return data;
  } catch {
    const ranked = candidates
      .map((c) => localFallbackMatch(c, job))
      .sort((a, b) => b.overall_score - a.overall_score);
    return {
      job_id: String(job._id || ""),
      job_title: job.title,
      total_candidates: ranked.length,
      ranked_candidates: ranked,
    };
  }
}

export async function generateQuestionsWithAI(job, candidate = null, numQuestions = 5) {
  try {
    const { data } = await client.post("/api/ai/generate-questions", {
      job: {
        job_id: String(job._id || ""),
        title: job.title,
        description: job.description,
        required_skills: job.requiredSkills || [],
        min_experience_years: job.minExperienceYears || 0,
      },
      candidate: candidate
        ? {
            candidate_id: String(candidate._id || ""),
            name: candidate.name,
            skills: candidate.skills || [],
            experience_years: candidate.experienceYears || 0,
            summary: candidate.summary || "",
          }
        : null,
      num_questions: numQuestions,
    });
    return data;
  } catch {
    return {
      questions: [
        `Describe a challenging project related to ${job.title}.`,
        `How have you used ${(job.requiredSkills || ["core engineering tools"])[0]} in production?`,
        "Walk through how you debug performance or reliability issues.",
      ].slice(0, numQuestions),
      source: "fallback",
    };
  }
}
