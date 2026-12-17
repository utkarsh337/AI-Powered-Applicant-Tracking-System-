# AI-Powered Applicant Tracking System (ATS)

An intelligent recruitment management platform that automates resume parsing, candidate-job matching, resume ranking, application tracking, and interview scheduling using NLP, Python, React.js, Node.js, MongoDB, and OpenAI API.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Main Features](#main-features)
3. [Technology Stack](#technology-stack)
4. [Project Architecture](#project-architecture)
5. [Folder Structure](#folder-structure)
6. [Installation Instructions](#installation-instructions)
7. [Environment Variable Configuration](#environment-variable-configuration)
8. [Frontend Setup](#frontend-setup)
9. [Backend Setup](#backend-setup)
10. [Python AI Service Setup](#python-ai-service-setup)
11. [MongoDB Configuration](#mongodb-configuration)
12. [OpenAI API Configuration](#openai-api-configuration)
13. [How to Run the Application](#how-to-run-the-application)
14. [API Endpoints](#api-endpoints)
15. [Screenshots](#screenshots)
16. [Future Improvements](#future-improvements)
17. [Author](#author)

---

## Project Overview

Traditional Applicant Tracking Systems rely on rigid keyword filters that overlook qualified candidates and create manual screening bottlenecks. **AI-Powered Applicant Tracking System (ATS)** solves this by combining a full-stack recruitment workflow with an automated NLP + OpenAI microservice:

- **Parse resumes** uploaded in PDF, DOCX, or TXT formats into structured profiles (contact details, skills, years of experience, education, and executive summary).
- **Score and rank candidates** against job requisitions using weighted skill overlap, TF-IDF semantic similarity, experience alignment, and optional OpenAI recruiter rationale.
- **Manage hiring pipelines** from `Applied` through `Hired` or `Rejected` with stage history.
- **Schedule interviews** with auto-generated role-specific technical and behavioral interview questions.

---

## Main Features

- **JWT Authentication & Role Support**: Secure recruiter, hiring manager, and admin login/registration.
- **Automated Resume Parsing**: Upload `.pdf`, `.docx`, or `.txt` resumes; extract structured JSON via Python FastAPI (`pypdf`, `python-docx`, NLP extractors, and OpenAI structured outputs).
- **AI Candidate-Job Matching & Ranking**: Hybrid scoring engine combining skill match (50%), TF-IDF cosine semantic similarity (30%), and experience alignment (20%), plus AI-generated match rationale.
- **Application Pipeline Management**: Track candidates across `Applied`, `Screening`, `Shortlisted`, `Interview`, `Offer`, `Hired`, and `Rejected` stages with full audit history and one-click AI re-scoring.
- **Interview Scheduling & Question Generation**: Schedule Video, Phone, Technical, or Onsite interviews and auto-generate tailored interview questions.
- **Recruiter Analytics Dashboard**: Live counts for open jobs, candidates, applications, upcoming interviews, pipeline stage breakdown, and top AI-matched candidates.
- **Dockerized Deployment**: Production-ready `Dockerfile` definitions and `docker-compose.yml` orchestration.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js 18, Vite, React Router v6, Tailwind CSS, Axios, Lucide Icons |
| **Backend API** | Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `multer`, Helmet, Morgan |
| **AI / NLP Service** | Python, FastAPI, Uvicorn, Pydantic v2, Scikit-learn (TF-IDF + Cosine Similarity), `pypdf`, `python-docx`, OpenAI Python SDK |
| **Database** | MongoDB (Local or MongoDB Atlas) |
| **Testing & Tooling** | Pytest, Node.js Test Runner (`node:test`), Supertest, Vite Build |
| **Deployment** | Docker, Docker Compose, Nginx |

---

## Project Architecture

```mermaid
flowchart LR
    User["Recruiter / Hiring Manager (React + Vite UI)"] -->|REST JSON + JWT| Backend["Node.js / Express Backend (:5000)"]
    Backend -->|Mongoose ODM| MongoDB[("MongoDB (:27017)")]
    Backend -->|HTTP / Multipart| AIService["Python FastAPI AI Service (:8000)"]
    AIService -->|NLP + TF-IDF| Engine["Local NLP & Ranking Engine"]
    AIService -->|Optional Semantic Enhancement| OpenAI["OpenAI API"]
```

---

## Folder Structure

```text
ai-powered-ats/
├── ai-service/                     # Python FastAPI NLP & OpenAI microservice
│   ├── app/
│   │   ├── schemas/models.py       # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── nlp_utils.py        # Skill taxonomy, regex & OpenAI client helpers
│   │   │   ├── resume_parser.py    # PDF/DOCX/TXT extraction & structured parsing
│   │   │   └── matcher.py          # Candidate scoring, ranking & question generation
│   │   └── main.py                 # FastAPI endpoints & CORS configuration
│   ├── tests/test_ai_service.py    # Automated FastAPI/Pytest suite
│   ├── .env.example
│   ├── Dockerfile
│   └── requirements.txt
├── backend/                        # Node.js + Express + MongoDB REST API
│   ├── src/
│   │   ├── config/                 # Environment & Mongoose database connection
│   │   ├── controllers/            # Auth, Jobs, Candidates, Applications, Interviews, Dashboard
│   │   ├── middleware/             # JWT auth, Multer upload, error handling
│   │   ├── models/                 # User, Job, Candidate, Application, Interview schemas
│   │   ├── routes/                 # Modular Express routers
│   │   ├── services/aiClient.js    # Resilient HTTP client for Python AI service
│   │   ├── app.js                  # Express app configuration
│   │   └── server.js               # Server entry point
│   ├── tests/api.test.js           # Node test runner + Supertest API tests
│   ├── uploads/.gitkeep            # Local resume storage directory (ignored by Git)
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/                       # React.js + Tailwind CSS SPA
│   ├── src/
│   │   ├── api/client.js           # Axios client with JWT interceptor
│   │   ├── components/Layout.jsx   # App sidebar & layout shell
│   │   ├── context/AuthContext.jsx # Authentication state provider
│   │   ├── pages/                  # Dashboard, Jobs, Candidates, Pipeline, Interviews, Auth
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── tailwind.config.js
│   └── package.json
├── .env.example
├── .gitignore
├── docker-compose.yml
├── package.json
└── README.md
```

---

## Installation Instructions

### Prerequisites

- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- **Python** `>= 3.11` and **pip**
- **MongoDB** `>= 6.x` (local installation, Docker container, or MongoDB Atlas URI)
- **OpenAI API Key** (optional for basic NLP mode; required for OpenAI GPT-enhanced parsing, rationales, and question generation)

### Clone the Repository

```bash
git clone https://github.com/utkarsh337/AI-Powered-Applicant-Tracking-System-.git
cd AI-Powered-Applicant-Tracking-System-
```

---

## Environment Variable Configuration

Create `.env` files from the provided templates before running each service. Never commit `.env` files to version control.

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp ai-service/.env.example ai-service/.env
cp frontend/.env.example frontend/.env
```

Key environment variables:

| Variable | Service | Description | Example |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Backend | MongoDB connection string | `mongodb://localhost:27017/ai_powered_ats` |
| `JWT_SECRET` | Backend | Secret key for signing JWT tokens | `your_super_secret_jwt_key` |
| `AI_SERVICE_URL` | Backend | URL of the Python FastAPI service | `http://localhost:8000` |
| `OPENAI_API_KEY` | AI Service | OpenAI API secret key | `your_openai_api_key_here` |
| `OPENAI_MODEL` | AI Service | OpenAI chat model | `gpt-4o-mini` |
| `VITE_API_BASE_URL` | Frontend | Backend API base URL | `http://localhost:5000/api` |

---

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

To build for production:

```bash
npm run build
```

---

## Backend Setup

```bash
cd backend
npm install
npm run dev
```

To run backend unit tests:

```bash
npm test
```

---

## Python AI Service Setup

```bash
cd ai-service
python3 -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

To run AI service tests:

```bash
pytest -v
```

---

## MongoDB Configuration

1. **Local MongoDB**: Start `mongod` on port `27017` and set `MONGODB_URI=mongodb://localhost:27017/ai_powered_ats` in `backend/.env`.
2. **MongoDB Atlas**: Create a free cluster in MongoDB Atlas, allow your IP address, create a database user, and set `MONGODB_URI` in `backend/.env` to your SRV connection string.
3. **Docker**: Use the included `mongodb` service in `docker-compose.yml`.

---

## OpenAI API Configuration

1. Create an API key in the OpenAI platform dashboard.
2. Add `OPENAI_API_KEY=<your-key>` and `OPENAI_MODEL=gpt-4o-mini` inside `ai-service/.env`.
3. If no OpenAI key is configured (or the placeholder remains), the AI service automatically falls back to its built-in deterministic NLP + TF-IDF scoring engine so the platform remains testable offline.

---

## How to Run the Application

### Option A: Run Services Locally (3 Terminals)

1. **Terminal 1 — Python AI Service**:
   ```bash
   cd ai-service && source .venv/bin/activate && uvicorn app.main:app --reload --port 8000
   ```
2. **Terminal 2 — Node.js Backend**:
   ```bash
   cd backend && npm run dev
   ```
3. **Terminal 3 — React Frontend**:
   ```bash
   cd frontend && npm run dev
   ```

Access the application at `http://localhost:5173`.

### Option B: Run with Docker Compose

```bash
docker compose up --build
```

---

## API Endpoints

### Node.js Backend (`/api`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Backend, MongoDB, and AI service health status |
| `POST` | `/api/auth/register` | Public | Register a recruiter/hiring manager account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT token |
| `GET` | `/api/auth/me` | Bearer | Retrieve current authenticated user profile |
| `GET` | `/api/dashboard/stats` | Bearer | Pipeline metrics, stage breakdown, and top matches |
| `GET` | `/api/jobs` | Bearer | List and search job requisitions |
| `POST` | `/api/jobs` | Bearer | Create a new job requisition |
| `POST` | `/api/jobs/:id/rank` | Bearer | Rank candidates against a specific job using AI |
| `GET` | `/api/candidates` | Bearer | List and filter candidates |
| `POST` | `/api/candidates` | Bearer | Create candidate manually or from raw text |
| `POST` | `/api/candidates/upload-resume` | Bearer | Upload PDF/DOCX/TXT resume and parse via AI service |
| `GET` | `/api/applications` | Bearer | List applications filtered by job or stage |
| `POST` | `/api/applications` | Bearer | Apply candidate to a job with automatic AI scoring |
| `PATCH` | `/api/applications/:id/stage` | Bearer | Move application to a new hiring stage |
| `POST` | `/api/applications/:id/rescore` | Bearer | Recalculate AI compatibility score |
| `GET` | `/api/interviews` | Bearer | List scheduled interviews |
| `POST` | `/api/interviews` | Bearer | Schedule an interview and generate AI questions |

### Python AI Microservice (`/api/ai`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | AI service readiness and OpenAI configuration check |
| `POST` | `/api/ai/parse-resume` | Multipart file upload resume parser (`.pdf`, `.docx`, `.txt`) |
| `POST` | `/api/ai/parse-text` | Structured extraction from plain resume text |
| `POST` | `/api/ai/match-candidate` | Score one candidate against a job description |
| `POST` | `/api/ai/rank-candidates` | Rank a list of candidates for a job requisition |
| `POST` | `/api/ai/generate-questions` | Generate tailored interview questions |

---

## Screenshots

> Add screenshots of your running application to `docs/screenshots/` and link them below:

- **Recruiter Dashboard**: `![Dashboard](docs/screenshots/dashboard.png)` *(Placeholder)*
- **AI Candidate Ranking**: `![AI Ranking](docs/screenshots/ai-ranking.png)` *(Placeholder)*
- **Resume Upload & Parsing**: `![Resume Parser](docs/screenshots/resume-parser.png)` *(Placeholder)*
- **Application Pipeline**: `![Pipeline](docs/screenshots/pipeline.png)` *(Placeholder)*

---

## Future Improvements

- Drag-and-drop Kanban board for application stages
- Automated email/calendar invites (Google Calendar & SMTP integration)
- Role-based access control UI for multi-tenant hiring teams
- Vector database embeddings (pgvector / Pinecone / Atlas Vector Search) for large-scale talent pool retrieval
- Candidate self-service application portal

---

## Author

**Utkarsh Chaurasiya**
- GitHub: [@utkarsh337](https://github.com/utkarsh337)
- Repository: [AI-Powered-Applicant-Tracking-System-](https://github.com/utkarsh337/AI-Powered-Applicant-Tracking-System-)
