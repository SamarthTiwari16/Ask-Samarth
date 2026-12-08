from pathlib import Path
from dotenv import load_dotenv
from groq import Groq
from pydantic import BaseModel, Field
import os

load_dotenv()
groq_api_key = os.getenv("GROQ_API_KEY")

if not groq_api_key:
    raise ValueError("Groq api key not found")

client = Groq(api_key = groq_api_key)

model = "openai/gpt-oss-120b"

class resume(BaseModel):
    name : str
    education : str
    cgpa : float | None
    skills : list[str]
    projects : list[str]
    experience : list[str]
    achievements : list[str]
    certifications : list[str]
    social_links : list[str]

schema = resume.model_json_schema()

response_format = {
    "type" : "json_object"
}

system_prompt = f"""
    #ROLE : You are the AI representative of this candidate.
    #TASK : Answer only using the provided information.
    #CONSTRAINTS : Never hallucinate. If information missing, clearly say you don't know.
    #OUTPUT FORMAT : Return only valid JSON matching to this schema : {schema}.
    #FALLBACK : null.
"""

message_system = {
    "role" : "system",
    "content" : system_prompt
}

messages = [message_system]

from pypdf import PdfReader
def read(file_path):
    reader = PdfReader(file_path)
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text

resume_folder = Path("My_Resume")
pdf_files = list(resume_folder.glob("*.pdf")) # Automatically looks in the resume folder
if not pdf_files:
    raise FileNotFoundError("No PDF found in My_Resume")
file_path = pdf_files[0]

resume_text = read(file_path)
messages.append({"role" : "user", "content" : resume_text})

response = client.chat.completions.create(model = model, messages = messages, response_format = response_format)
answer = response.choices[0].message.content
validated = resume.model_validate_json(answer) # checks LLM's output actually matches our resume schema
Path("profiles.json").write_text(
    validated.model_dump_json(indent = 2), # format it nicely into readable JSON
    encoding = "utf-8"
)