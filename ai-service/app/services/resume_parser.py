import io
import json
import os
from typing import Optional
from docx import Document
from pypdf import PdfReader

from app.schemas.models import ParsedResumeResponse
from app.services.nlp_utils import (
    build_summary,
    extract_education,
    extract_email,
    extract_experience_years,
    extract_name,
    extract_phone,
    extract_skills,
    get_openai_client,
)


def extract_text_from_file(filename: str, content: bytes) -> str:
    """Extract raw text from PDF, DOCX, or plain-text resume bytes."""
    lower_name = (filename or "").lower()

    if lower_name.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(content))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()

    if lower_name.endswith(".docx"):
        doc = Document(io.BytesIO(content))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n".join(paragraphs).strip()

    return content.decode("utf-8", errors="ignore").strip()


def _enhance_with_openai(raw_text: str, baseline: ParsedResumeResponse) -> Optional[ParsedResumeResponse]:
    """Use OpenAI structured JSON extraction when an API key is configured."""
    client = get_openai_client()
    if client is None:
        return None

    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    prompt = (
        "Extract structured resume fields as strict JSON with keys: "
        "name (string|null), email (string|null), phone (string|null), "
        "skills (array of strings), experience_years (number), "
        "education (array of strings), summary (string).\n\n"
        f"Resume:\n{raw_text[:8000]}"
    )

    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": "You are an expert ATS resume parser. Output valid JSON only."},
                {"role": "user", "content": prompt},
            ],
            response_format={"type": "json_object"},
            temperature=0.1,
        )
        content = response.choices[0].message.content or "{}"
        data = json.loads(content)
        return ParsedResumeResponse(
            name=data.get("name") or baseline.name,
            email=data.get("email") or baseline.email,
            phone=data.get("phone") or baseline.phone,
            skills=data.get("skills") or baseline.skills,
            experience_years=float(data.get("experience_years") or baseline.experience_years),
            education=data.get("education") or baseline.education,
            summary=data.get("summary") or baseline.summary,
            raw_text=raw_text,
            extraction_method="openai+nlp",
        )
    except Exception:
        # Fall back to deterministic NLP output if the OpenAI request fails or is unavailable.
        return None


def parse_resume_text(raw_text: str) -> ParsedResumeResponse:
    """Parse resume text using deterministic NLP, optionally enhanced by OpenAI."""
    cleaned = raw_text.strip()
    skills = extract_skills(cleaned)
    experience_years = extract_experience_years(cleaned)

    baseline = ParsedResumeResponse(
        name=extract_name(cleaned),
        email=extract_email(cleaned),
        phone=extract_phone(cleaned),
        skills=skills,
        experience_years=experience_years,
        education=extract_education(cleaned),
        summary=build_summary(cleaned, skills, experience_years),
        raw_text=cleaned,
        extraction_method="nlp",
    )

    enhanced = _enhance_with_openai(cleaned, baseline)
    return enhanced if enhanced is not None else baseline
