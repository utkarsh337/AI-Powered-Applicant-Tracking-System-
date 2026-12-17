import os
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.schemas.models import (
    InterviewQuestionsRequest,
    InterviewQuestionsResponse,
    MatchRequest,
    MatchResponse,
    ParseTextRequest,
    ParsedResumeResponse,
    RankRequest,
    RankResponse,
)
from app.services.matcher import (
    generate_interview_questions,
    match_candidate_to_job,
    rank_candidates_for_job,
)
from app.services.nlp_utils import get_openai_client
from app.services.resume_parser import extract_text_from_file, parse_resume_text

load_dotenv()

app = FastAPI(
    title="AI-Powered ATS — NLP & OpenAI Microservice",
    version="1.0.0",
    description="Resume parsing, candidate-job semantic matching, ranking, and interview question generation.",
)

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5000,http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_EXTENSIONS = (".pdf", ".docx", ".txt")


@app.get("/health")
def health_check():
    """Service liveness and OpenAI configuration readiness endpoint."""
    return {
        "status": "ok",
        "service": "ai-service",
        "openai_configured": get_openai_client() is not None,
    }


@app.post("/api/ai/parse-resume", response_model=ParsedResumeResponse)
async def parse_resume_file(file: UploadFile = File(...)):
    """Extract and structure candidate details from an uploaded PDF, DOCX, or TXT resume."""
    filename = file.filename or "resume.txt"
    if not filename.lower().endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format. Allowed formats: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    raw_text = extract_text_from_file(filename, content)
    if len(raw_text) < 10:
        raise HTTPException(
            status_code=422,
            detail="Could not extract sufficient text from the uploaded resume.",
        )

    return parse_resume_text(raw_text)


@app.post("/api/ai/parse-text", response_model=ParsedResumeResponse)
def parse_resume_raw_text(payload: ParseTextRequest):
    """Parse plain-text resume content into structured fields."""
    return parse_resume_text(payload.text)


@app.post("/api/ai/match-candidate", response_model=MatchResponse)
def match_candidate(payload: MatchRequest):
    """Score a single candidate against a job description."""
    return match_candidate_to_job(payload.candidate, payload.job)


@app.post("/api/ai/rank-candidates", response_model=RankResponse)
def rank_candidates(payload: RankRequest):
    """Rank multiple candidates against a job description."""
    ranked = rank_candidates_for_job(payload.job, payload.candidates)
    return RankResponse(
        job_id=payload.job.job_id,
        job_title=payload.job.title,
        total_candidates=len(ranked),
        ranked_candidates=ranked,
    )


@app.post("/api/ai/generate-questions", response_model=InterviewQuestionsResponse)
def create_interview_questions(payload: InterviewQuestionsRequest):
    """Generate tailored interview questions for a job and optional candidate profile."""
    return generate_interview_questions(payload)
