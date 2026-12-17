from typing import List, Optional
from pydantic import BaseModel, Field


class ParsedResumeResponse(BaseModel):
    """Structured data extracted from a candidate resume."""

    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    experience_years: float = 0.0
    education: List[str] = Field(default_factory=list)
    summary: str = ""
    raw_text: str = ""
    extraction_method: str = "nlp"


class ParseTextRequest(BaseModel):
    """Request payload for parsing raw resume text."""

    text: str = Field(..., min_length=10, description="Plain text content of the resume")


class CandidateProfile(BaseModel):
    """Candidate representation for matching and ranking."""

    candidate_id: Optional[str] = None
    name: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    experience_years: float = 0.0
    resume_text: str = ""
    summary: str = ""


class JobProfile(BaseModel):
    """Job description representation for matching and ranking."""

    job_id: Optional[str] = None
    title: str
    description: str
    required_skills: List[str] = Field(default_factory=list)
    min_experience_years: float = 0.0


class MatchRequest(BaseModel):
    """Request to evaluate a single candidate against a job."""

    candidate: CandidateProfile
    job: JobProfile


class MatchResponse(BaseModel):
    """Detailed candidate-job compatibility score and rationale."""

    candidate_id: Optional[str] = None
    candidate_name: Optional[str] = None
    overall_score: float = Field(..., ge=0.0, le=100.0)
    skill_score: float = Field(..., ge=0.0, le=100.0)
    semantic_score: float = Field(..., ge=0.0, le=100.0)
    experience_score: float = Field(..., ge=0.0, le=100.0)
    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    rationale: str
    scoring_mode: str = "nlp"


class RankRequest(BaseModel):
    """Request to rank multiple candidates for a single job."""

    job: JobProfile
    candidates: List[CandidateProfile] = Field(default_factory=list)


class RankResponse(BaseModel):
    """Ranked list of candidates ordered from highest to lowest score."""

    job_id: Optional[str] = None
    job_title: str
    total_candidates: int
    ranked_candidates: List[MatchResponse] = Field(default_factory=list)


class InterviewQuestionsRequest(BaseModel):
    """Request to generate tailored interview questions."""

    job: JobProfile
    candidate: Optional[CandidateProfile] = None
    num_questions: int = Field(default=5, ge=1, le=15)


class InterviewQuestionsResponse(BaseModel):
    """Generated interview questions tailored to the role and candidate."""

    questions: List[str]
    source: str = "nlp"
