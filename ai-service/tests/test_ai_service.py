from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "ai-service"


def test_parse_text_endpoint():
    sample_resume = """
    Priya Sharma
    priya.sharma@example.com | +1 415-555-0192
    Senior Full Stack Engineer with 5 years of experience building scalable web platforms.
    Skills: Python, FastAPI, React, Node.js, MongoDB, Docker, AWS.
    Education: B.Tech in Computer Science, IIT Delhi
    """
    response = client.post("/api/ai/parse-text", json={"text": sample_resume})
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "priya.sharma@example.com"
    assert "Python" in data["skills"]
    assert "MongoDB" in data["skills"]
    assert data["experience_years"] == 5.0


def test_rank_candidates_endpoint():
    payload = {
        "job": {
            "job_id": "job-1",
            "title": "Senior Backend Engineer",
            "description": "Build microservices with Python, FastAPI, MongoDB, and Docker.",
            "required_skills": ["Python", "FastAPI", "MongoDB", "Docker"],
            "min_experience_years": 3,
        },
        "candidates": [
            {
                "candidate_id": "c-low",
                "name": "Junior Designer",
                "skills": ["HTML", "CSS"],
                "experience_years": 1,
                "resume_text": "UI designer focusing on landing pages and CSS layouts.",
            },
            {
                "candidate_id": "c-high",
                "name": "Backend Specialist",
                "skills": ["Python", "FastAPI", "MongoDB", "Docker", "AWS"],
                "experience_years": 5,
                "resume_text": "5 years building Python FastAPI microservices on MongoDB and Docker.",
            },
        ],
    }
    response = client.post("/api/ai/rank-candidates", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["total_candidates"] == 2
    assert data["ranked_candidates"][0]["candidate_id"] == "c-high"
    assert data["ranked_candidates"][0]["overall_score"] > data["ranked_candidates"][1]["overall_score"]


def test_generate_questions_endpoint():
    payload = {
        "job": {
            "title": "ML Engineer",
            "description": "Deploy NLP models with Python and FastAPI.",
            "required_skills": ["Python", "NLP", "FastAPI"],
            "min_experience_years": 2,
        },
        "num_questions": 3,
    }
    response = client.post("/api/ai/generate-questions", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert len(data["questions"]) == 3
