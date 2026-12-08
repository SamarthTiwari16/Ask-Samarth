# Ask Samarth — Grounded AI Portfolio & Job-Fit Evaluation Engine

<p align="center">
  <strong>An interactive AI digital twin and automated HR screening platform built for technical recruiters.</strong><br/>
  Instead of scanning a static PDF resume, recruiters can chat in real time with a zero-hallucination AI representative or paste any Job Description to get a structured suitability scorecard.
</p>

<p align="center">
  <a href="https://ask-samarth.vercel.app"><strong>Live Demo (Vercel)</strong></a> &nbsp;&middot;&nbsp;
  <a href="https://ask-samarth.onrender.com/docs"><strong>Backend API Docs (Render)</strong></a> &nbsp;&middot;&nbsp;
  <a href="https://github.com/SamarthTiwari16/Ask-Samarth"><strong>GitHub Repo</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-Streaming-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Groq-LLM_API-F55036?style=flat-square" alt="Groq API" />
  <img src="https://img.shields.io/badge/Pydantic-Structured_Output-E92063?style=flat-square" alt="Pydantic" />
</p>

---

## Live Deployment

| Component | Platform | URL |
| --- | --- | --- |
| **Frontend (React + Vite)** | Vercel | https://ask-samarth.vercel.app |
| **Backend API (FastAPI)** | Render | https://ask-samarth.onrender.com/docs |

> **Note:** The backend runs on Render's free tier, so the first request after an idle period may take ~30–50 seconds for cold start before streaming begins.

---

## Engineering Highlights (Resume Summary)

* **Zero-Hallucination Candidate Grounding:** Built an automated PDF-to-JSON ingestion pipeline (`res_parser.py`) using `pypdf`, Groq structured JSON mode, and Pydantic validation (`resume.model_validate_json`) to anchor all LLM responses strictly to verified profile facts (`profiles.json`).
* **Real-Time Token Streaming:** Implemented end-to-end streaming from Groq through FastAPI `StreamingResponse` to a React frontend consuming `fetch()` + `ReadableStream` + UTF-8 `TextDecoder`, complete with `AbortController` stream cancellation.
* **Multi-Turn Conversational Memory:** Engineered stateful per-thread chat history in `localStorage` with a sliding-window context (`messages[-20:]`) and `Literal["user", "assistant"]` role validation on the backend to block system-prompt injection.
* **Structured Job Description Matcher:** Designed a dedicated `/match` endpoint using prompt engineering + Pydantic (`JobMatchResult`) to evaluate candidate fit against any pasted Job Description and return validated JSON (`match_score`, `suitable`, `should_interview`, `strengths`, `missing_skills`, `summary`).
* **Production-Polished UI:** Built a responsive ChatGPT-style interface featuring Dark/Light mode persistence, starter recruiter prompts, auto-scroll, typing indicators, one-click copy, `Enter`-to-send, clear chat, and mobile drawer navigation.

---

## System Architecture

```mermaid
flowchart LR
    PDF["Resume PDF"] --> Parser["res_parser.py<br/>(pypdf + Groq JSON + Pydantic)"]
    Parser --> Profile["profiles.json<br/>(Verified Candidate Data)"]
    Profile --> FastAPI["FastAPI Backend (main.py)"]
    UI["React Chat UI (Vercel)"] -- "POST /chat (history)" --> FastAPI
    FastAPI -- "StreamingResponse" --> UI
    UI -- "POST /match (JD)" --> FastAPI
    FastAPI -- "Pydantic JobMatchResult JSON" --> UI
    FastAPI <--> Groq["Groq LLM API"]
```

---

## UI Showcase

### 1. Recruiter Chat Interface & Live Grounded Responses
Recruiters can click starter prompts or ask follow-up questions with multi-turn memory, streaming output, and conversation history management.

<p align="center">
  <img src="UI_Screenshots/Screenshot%202026-12-08%20185623.png" alt="Ask Samarth Welcome Screen" width="49%" />
  <img src="UI_Screenshots/Screenshot%202026-12-08%20185745.png" alt="Ask Samarth Streaming Chat Response" width="49%" />
</p>

### 2. HR Job Description Matcher & Fit Scorecard
HR teams can paste any Job Description (or load a sample JD) to get an objective, evidence-backed compatibility score, strengths, gaps, and interview recommendation.

<p align="center">
  <img src="UI_Screenshots/Screenshot%202026-12-08%20185640.png" alt="Job Description Matcher Input" width="49%" />
  <img src="UI_Screenshots/Screenshot%202026-12-08%20185658.png" alt="Job Description Evaluation Scorecard" width="49%" />
</p>

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **LLM & Inference** | Groq API (`openai/gpt-oss-120b`), JSON Object Mode, Prompt Engineering |
| **Backend** | Python, FastAPI, Uvicorn, Pydantic v2, `pypdf`, `python-dotenv` |
| **Frontend** | React 19, Vite, JavaScript (ES6+), CSS3 (Custom Properties / Dark & Light Theme) |
| **Streaming & State** | Fetch API, `ReadableStream`, `TextDecoder`, `AbortController`, `localStorage` |
| **Deployment** | Vercel (Frontend), Render (FastAPI Backend) |

---

## API Endpoints

### `POST /chat` — Streaming Multi-Turn Q&A
Accepts conversation history (`user` and `assistant` turns) and streams plain-text tokens grounded strictly in `profiles.json`.

```json
{
  "messages": [
    { "role": "user", "content": "Tell me about his projects." },
    { "role": "assistant", "content": "..." },
    { "role": "user", "content": "Which one uses RAG and Pinecone?" }
  ]
}
```

### `POST /match` — Structured Job Description Evaluation
Accepts a raw Job Description and returns a Pydantic-validated JSON scorecard.

```json
{
  "job_description": "AI / Backend Engineer with Python, FastAPI, RAG, and AWS experience..."
}
```

**Response Schema (`JobMatchResult`):**
```json
{
  "suitable": true,
  "match_score": 85,
  "strengths": ["..."],
  "missing_skills": ["..."],
  "should_interview": true,
  "summary": "..."
}
```

---

## Project Structure

```text
Ask-Samarth/
├── main.py                  # FastAPI server (/chat streaming + /match JSON evaluation)
├── res_parser.py            # PDF resume parser -> Pydantic-validated profiles.json
├── profiles.json            # Structured candidate profile data
├── requirements.txt         # Python backend dependencies
├── My_Resume/               # Source resume PDF
├── UI_Screenshots/          # Application screenshots
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── App.jsx          # Chat state, conversation history, theme & mode switcher
        ├── App.css          # Responsive ChatGPT-style dark/light theme styles
        ├── index.css        # Theme CSS variables & scrollbar styling
        ├── api/chat.js      # Fetch + ReadableStream client & JD match API helper
        └── components/
            ├── Sidebar.jsx      # Collapsible conversation history & candidate badge
            ├── ChatMessage.jsx  # Message bubbles, typing indicator, streaming cursor, copy
            ├── ChatInput.jsx    # Auto-resizing composer, Enter-to-send, stop streaming
            └── JobMatchView.jsx # HR Job Description Matcher & scorecard UI
```

---

## Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/SamarthTiwari16/Ask-Samarth.git
cd Ask-Samarth
```

### 2. Backend Setup (FastAPI)
```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in the root directory:
```env
GROQ_API_KEY=your_groq_api_key_here
```

*(Optional)* Regenerate `profiles.json` from the PDF in `My_Resume/`:
```bash
python res_parser.py
```

Start the backend server:
```bash
uvicorn main:app --reload
```

### 3. Frontend Setup (React + Vite)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```

*(For local testing, point `API_BASE` in `frontend/src/api/chat.js` to `http://127.0.0.1:8000`.)*

---

## About the Candidate

**Samarth Tiwari** — B.Tech in Computer Science & Engineering (Cloud Computing & Automation), Vellore Institute of Technology (May 2027, CGPA: **8.66**)
* **Certifications:** AWS Certified Cloud Practitioner (Score: **1000/1000**)
* **Achievements:** Winner — Nebula Nexus Hackathon 2025 (MIT Jaipur) | 300+ LeetCode problems solved (DSA & SQL 50)
* **Core Focus:** AI Engineering, LLMs, RAG, AI Agents, MCP, AWS, FastAPI, Spring Boot, Docker
