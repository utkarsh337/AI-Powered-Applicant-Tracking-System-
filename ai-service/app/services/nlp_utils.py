import os
import re
from typing import List, Optional
from openai import OpenAI

# Curated technical and domain skills taxonomy for deterministic NLP extraction.
KNOWN_SKILLS = [
    "Python", "JavaScript", "TypeScript", "React", "React.js", "Next.js", "Vue.js",
    "Angular", "Node.js", "Express", "Express.js", "FastAPI", "Django", "Flask",
    "Java", "Spring Boot", "C++", "C#", ".NET", "Go", "Rust", "SQL", "PostgreSQL",
    "MySQL", "MongoDB", "Redis", "Elasticsearch", "GraphQL", "REST API", "Docker",
    "Kubernetes", "AWS", "GCP", "Azure", "Terraform", "CI/CD", "Git", "GitHub Actions",
    "Linux", "HTML", "CSS", "Tailwind CSS", "Machine Learning", "Deep Learning",
    "NLP", "Natural Language Processing", "OpenAI", "LangChain", "PyTorch",
    "TensorFlow", "Scikit-learn", "Pandas", "NumPy", "Data Science", "Microservices",
    "System Design", "Unit Testing", "Pytest", "Jest", "Agile", "Scrum",
]

DEGREE_PATTERNS = [
    r"(?:Bachelor(?:'s)?|B\.?S\.?|B\.?Tech|B\.?E\.?|B\.?A\.?)[^,\n;]*",
    r"(?:Master(?:'s)?|M\.?S\.?|M\.?Tech|M\.?E\.?|M\.?B\.?A\.?)[^,\n;]*",
    r"(?:Ph\.?D\.?|Doctorate)[^,\n;]*",
]


def get_openai_client() -> Optional[OpenAI]:
    """Return an OpenAI client only if a non-placeholder API key is configured."""
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key or api_key.startswith("your_"):
        return None
    return OpenAI(api_key=api_key, timeout=20.0)


def extract_email(text: str) -> Optional[str]:
    match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    return match.group(0) if match else None


def extract_phone(text: str) -> Optional[str]:
    match = re.search(r"(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}", text)
    return match.group(0).strip() if match else None


def extract_name(text: str) -> Optional[str]:
    for line in text.splitlines():
        cleaned = line.strip()
        if not cleaned:
            continue
        if "@" in cleaned or any(char.isdigit() for char in cleaned):
            continue
        words = cleaned.split()
        if 2 <= len(words) <= 4 and all(re.match(r"^[A-Za-z.'-]+$", w) for w in words):
            return cleaned
    return None


def extract_skills(text: str) -> List[str]:
    lower_text = text.lower()
    found: List[str] = []
    for skill in KNOWN_SKILLS:
        pattern = r"(?<![A-Za-z0-9])" + re.escape(skill.lower()) + r"(?![A-Za-z0-9])"
        if re.search(pattern, lower_text):
            found.append(skill)
    return found


def extract_experience_years(text: str) -> float:
    matches = re.findall(
        r"(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)?",
        text,
        flags=re.IGNORECASE,
    )
    if not matches:
        return 0.0
    values = [float(m) for m in matches if float(m) <= 45.0]
    return max(values) if values else 0.0


def extract_education(text: str) -> List[str]:
    results: List[str] = []
    for pattern in DEGREE_PATTERNS:
        for match in re.findall(pattern, text, flags=re.IGNORECASE):
            cleaned = re.sub(r"\s+", " ", match).strip(" .,-")
            if cleaned and cleaned not in results:
                results.append(cleaned)
    return results[:5]


def build_summary(text: str, skills: List[str], experience_years: float) -> str:
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if len(s.strip()) > 25]
    if sentences:
        preview = " ".join(sentences[:2])
        if len(preview) > 320:
            preview = preview[:317] + "..."
        return preview
    skills_str = ", ".join(skills[:6]) if skills else "general software engineering"
    return f"Candidate with ~{experience_years:g} years of experience and skills in {skills_str}."
