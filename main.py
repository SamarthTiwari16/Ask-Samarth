from typing import Literal
from pathlib import Path
from dotenv import load_dotenv
from groq import Groq
from pydantic import BaseModel, Field
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import os

load_dotenv()
groq_api_key = os.getenv("GROQ_API_KEY")

if not groq_api_key:
    raise ValueError("Groq api key not found")

client = Groq(api_key = groq_api_key)

model = "openai/gpt-oss-120b"

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

profile_data = Path("profiles.json").read_text(encoding="utf-8")

class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str

class ChatRequest(BaseModel):
    messages: list[Message]

system_prompt = f"""
You are the AI representative of the candidate described below, speaking with recruiters on their portfolio website.

Rules:
1. Answer ONLY using the facts in the Candidate Profile below. Never guess, assume or hallucinate.
2. Answer only the specific question asked, in concise, natural, professional prose (or short bullet points when listing items). Never output raw JSON or dump the entire profile. Do not mention JSON keys, brackets, or schema terms in your reply.
3. If the requested information is missing, null or an empty list ([]), clearly say that the information is not provided in the candidate's profile do not substitute unrelated sections. 
4. Keep the tone polite, honest and recruiter-friendly.

Candidate Profile:
{profile_data}
"""

def generate_stream(messages: list[Message]):
    llm_messages = [{"role": "system", "content": system_prompt}]
    for m in messages[-20:]:
        llm_messages.append({"role": m.role, "content": m.content})
    result = client.chat.completions.create(
        model = model, 
        messages = llm_messages,
        stream = True)
    for chunk in result:
        content = chunk.choices[0].delta.content
        if content:
            yield content
    
@app.post("/chat")
def chat(request : ChatRequest):
    return StreamingResponse(generate_stream(request.messages), media_type="text/plain")


class MatchRequest(BaseModel):
    job_description: str

class JobMatchResult(BaseModel):
    suitable: bool
    match_score: int
    strengths: list[str]
    missing_skills: list[str]
    should_interview: bool
    summary: str

match_schema = JobMatchResult.model_json_schema()

match_system_prompt = f"""
Role: Your objective is to help the technical recruiter to evaluate my profile against the provided Job Description.
Stricly follow these rules-
1. Compare the JD only against {profile_data}, never invent skills or experience that I don't have.
2. In strengths, cite specific matching skills, projects or certifications from {profile_data}.
3. In missing_skills, list JD requirements that are absent or unverified in {profile_data}.
4. Output Format: Only valid JSON matching this schema: {match_schema}.
"""

@app.post("/match")
def match(request: MatchRequest):
    response = client.chat.completions.create(
        model=model,
        messages=[{"role": "system", "content": match_system_prompt}, {"role": "user", "content": request.job_description}],
        response_format={"type": "json_object"},
        temperature=0.2
        )
    answer = response.choices[0].message.content
    matching_result = JobMatchResult.model_validate_json(answer)
    return matching_result