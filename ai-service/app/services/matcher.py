import json
import os
from typing import List, Optional, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.schemas.models import (
    CandidateProfile,
    InterviewQuestionsRequest,
    InterviewQuestionsResponse,
    JobProfile,
    MatchResponse,
)
from app.services.nlp_utils import extract_skills, get_openai_client


def _normalize_skill(skill: str) -> str:
    return skill.strip().lower()


def _compute_skill_overlap(
    candidate_skills: List[str],
    candidate_text: str,
    required_skills: List[str],
    job_description: str,
) -> Tuple[float, List[str], List[str]]:
    effective_required = required_skills or extract_skills(job_description)
    if not effective_required:
        return 75.0, [], []

    cand_skill_set = {_normalize_skill(s) for s in candidate_skills}
    if candidate_text:
        cand_skill_set.update(_normalize_skill(s) for s in extract_skills(candidate_text))

    matched: List[str] = []
    missing: List[str] = []
    for req in effective_required:
        norm = _normalize_skill(req)
        if norm in cand_skill_set or (candidate_text and norm in candidate_text.lower()):
            matched.append(req)
        else:
            missing.append(req)

    score = (len(matched) / len(effective_required)) * 100.0
    return round(score, 2), matched, missing


def _compute_semantic_similarity(candidate_text: str, job_text: str) -> float:
    if not candidate_text.strip() or not job_text.strip():
        return 0.0
    try:
        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        matrix = vectorizer.fit_transform([candidate_text, job_text])
        sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        return round(min(max(sim * 140.0, 0.0), 100.0), 2)
    except ValueError:
        return 0.0


def _compute_experience_score(candidate_years: float, min_years: float) -> float:
    if min_years <= 0:
        return 100.0 if candidate_years >= 0 else 80.0
    if candidate_years >= min_years:
        return 100.0
    ratio = candidate_years / min_years
    return round(max(ratio * 100.0, 10.0), 2)


def _openai_rationale(
    candidate: CandidateProfile,
    job: JobProfile,
    overall_score: float,
    matched: List[str],
    missing: List[str],
) -> Optional[str]:
    client = get_openai_client()
    if client is None:
        return None

    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    prompt = (
        f"Job Title: {job.title}\n"
        f"Required Skills: {', '.join(job.required_skills)}\n"
        f"Candidate Skills: {', '.join(candidate.skills)}\n"
        f"Candidate Experience: {candidate.experience_years} years (min {job.min_experience_years})\n"
        f"Matched Skills: {', '.join(matched)}\n"
        f"Missing Skills: {', '.join(missing)}\n"
        f"Computed Match Score: {overall_score}/100\n\n"
        "Write a concise 2-sentence recruiter evaluation explaining strengths and gaps."
    )
    try:
        resp = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": "You are a senior technical recruiter."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
            max_tokens=140,
        )
        return (resp.choices[0].message.content or "").strip() or None
    except Exception:
        return None


def match_candidate_to_job(candidate: CandidateProfile, job: JobProfile) -> MatchResponse:
    """Compute weighted skill, semantic, and experience compatibility score."""
    candidate_corpus = " ".join(
        filter(None, [candidate.summary, candidate.resume_text, " ".join(candidate.skills)])
    )
    job_corpus = " ".join(
        filter(None, [job.title, job.description, " ".join(job.required_skills)])
    )

    skill_score, matched, missing = _compute_skill_overlap(
        candidate.skills, candidate_corpus, job.required_skills, job.description
    )
    semantic_score = _compute_semantic_similarity(candidate_corpus, job_corpus)
    experience_score = _compute_experience_score(
        candidate.experience_years, job.min_experience_years
    )

    overall = round(
        (0.50 * skill_score) + (0.30 * semantic_score) + (0.20 * experience_score),
        2,
    )

    ai_rationale = _openai_rationale(candidate, job, overall, matched, missing)
    if ai_rationale:
        rationale = ai_rationale
        mode = "openai+nlp"
    else:
        matched_str = ", ".join(matched) if matched else "none identified"
        missing_str = ", ".join(missing) if missing else "none"
        rationale = (
            f"Overall fit {overall:.1f}%. Matched skills: {matched_str}. "
            f"Missing skills: {missing_str}. "
            f"Experience: {candidate.experience_years:g} yrs vs {job.min_experience_years:g} yrs required."
        )
        mode = "nlp"

    return MatchResponse(
        candidate_id=candidate.candidate_id,
        candidate_name=candidate.name,
        overall_score=overall,
        skill_score=skill_score,
        semantic_score=semantic_score,
        experience_score=experience_score,
        matched_skills=matched,
        missing_skills=missing,
        rationale=rationale,
        scoring_mode=mode,
    )


def rank_candidates_for_job(job: JobProfile, candidates: List[CandidateProfile]) -> List[MatchResponse]:
    """Score and sort candidates in descending order of overall compatibility."""
    scored = [match_candidate_to_job(candidate, job) for candidate in candidates]
    scored.sort(key=lambda item: (item.overall_score, item.skill_score), reverse=True)
    return scored


def generate_interview_questions(payload: InterviewQuestionsRequest) -> InterviewQuestionsResponse:
    """Generate role-specific interview questions using OpenAI if configured, or NLP templates."""
    client = get_openai_client()
    job = payload.job
    candidate = payload.candidate
    count = payload.num_questions

    if client is not None:
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        cand_context = (
            f"Candidate skills: {', '.join(candidate.skills)}; summary: {candidate.summary}"
            if candidate
            else "No specific candidate profile provided."
        )
        prompt = (
            f"Generate {count} concise technical and behavioral interview questions for '{job.title}'.\n"
            f"Required skills: {', '.join(job.required_skills)}\n"
            f"Job description: {job.description[:1500]}\n"
            f"{cand_context}\n"
            "Return JSON with key 'questions' as an array of strings."
        )
        try:
            resp = client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "Return strict JSON only."},
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.4,
            )
            data = json.loads(resp.choices[0].message.content or "{}")
            questions = [str(q).strip() for q in data.get("questions", []) if str(q).strip()]
            if questions:
                return InterviewQuestionsResponse(questions=questions[:count], source="openai")
        except Exception:
            pass

    skills = job.required_skills or extract_skills(job.description) or ["system design"]
    questions = [
        f"Walk us through a production project where you applied {skills[0]} for a role similar to {job.title}.",
        f"How do you ensure reliability, testing, and maintainability when working with {skills[min(1, len(skills)-1)]}?",
        "Describe a challenging technical bottleneck you diagnosed and resolved under tight deadlines.",
        f"What architectural trade-offs would you consider when scaling systems related to {job.title}?",
        "Tell us about a time you collaborated across product and engineering teams to ship an ambiguous requirement.",
    ]
    if candidate and candidate.skills:
        questions.append(
            f"Given your background in {', '.join(candidate.skills[:3])}, how would you ramp up on any unfamiliar stack requirements?"
        )

    return InterviewQuestionsResponse(questions=questions[:count], source="nlp")
