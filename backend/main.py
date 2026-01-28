import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import AzureOpenAI
from azure.ai.textanalytics import TextAnalyticsClient
from azure.core.credentials import AzureKeyCredential
from fastapi.middleware.cors import CORSMiddleware

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(title="SafePath AI", description="Scam Awareness Assistant API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for MVP simplicity
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration - Easy to read
ENDPOINT_OPENAI = os.getenv("AZURE_OPENAI_ENDPOINT")
KEY_OPENAI = os.getenv("AZURE_OPENAI_API_KEY")
DEPLOYMENT_NAME = os.getenv("AZURE_OPENAI_DEPLOYMENT_NAME")
ENDPOINT_LANGUAGE = os.getenv("AZURE_LANGUAGE_ENDPOINT")
KEY_LANGUAGE = os.getenv("AZURE_LANGUAGE_KEY")

# Check if keys are set (Basic check for beginners)
if not all([ENDPOINT_OPENAI, KEY_OPENAI, DEPLOYMENT_NAME, ENDPOINT_LANGUAGE, KEY_LANGUAGE]):
    print("WARNING: Some API keys are missing in .env file!")

# Initialize Clients
openai_client = AzureOpenAI(
    azure_endpoint=ENDPOINT_OPENAI,
    api_key=KEY_OPENAI,
    api_version="2024-02-15-preview" # Use a recent stable or preview version
) if all([ENDPOINT_OPENAI, KEY_OPENAI]) else None

text_analytics_client = TextAnalyticsClient(
    endpoint=ENDPOINT_LANGUAGE,
    credential=AzureKeyCredential(KEY_LANGUAGE)
) if all([ENDPOINT_LANGUAGE, KEY_LANGUAGE]) else None

# Data Models
class AnalysisRequest(BaseModel):
    message: str
    user_type: str
    scenario: str

class AnalysisResponse(BaseModel):
    risk_level: str
    reason: str
    advice: str

# System Prompt
SYSTEM_PROMPT = """
You are SafePath AI, an assistant that helps students and early-career individuals identify scams.
Analyze the given message carefully.
Consider urgency, money requests, unofficial communication, and emotional manipulation.
Based on the user's profile and scenario, classify scam risk as Low, Medium, or High.
Explain clearly WHY it is suspicious in simple language.
Give calm, practical advice.
Do not accuse. Do not scare. Be supportive.

Respond strictly in JSON format with these keys:
{
  "risk_level": "Low | Medium | High",
  "reason": "Clear explanation why this may be a scam",
  "advice": "What the user should do next"
}
"""


def _ensure_dependencies():
    if openai_client is None:
        raise HTTPException(status_code=500, detail="Azure OpenAI is not configured. Add endpoint and key to .env.")
    if text_analytics_client is None:
        raise HTTPException(status_code=500, detail="Azure Language service is not configured. Add endpoint and key to .env.")


def _call_azure_openai(user_prompt: str) -> AnalysisResponse:
    import json

    completion = openai_client.chat.completions.create(
        model=DEPLOYMENT_NAME,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt}
        ],
        temperature=0.7,
        max_tokens=400,
        response_format={"type": "json_object"}
    )

    result_text = completion.choices[0].message.content
    try:
        result_json = json.loads(result_text)
    except json.JSONDecodeError:
        raise HTTPException(status_code=502, detail="Model returned invalid JSON. Please try again.")

    return AnalysisResponse(
        risk_level=result_json.get("risk_level", "Unknown"),
        reason=result_json.get("reason", "Could not analyze reason."),
        advice=result_json.get("advice", "Please be cautious.")
    )

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_scam(request: AnalysisRequest):
    try:
        _ensure_dependencies()

        # Step 1: Use Azure AI Language to extract key phrases
        # This helps identify main topics or entities in the message
        documents = [request.message]
        response = text_analytics_client.extract_key_phrases(documents=documents)[0]
        
        extracted_phrases = []
        if not response.is_error:
            extracted_phrases = response.key_phrases
        else:
            print(f"Text Analytics Error: {response.error}")

        # Step 2: Prepare prompt for Azure OpenAI
        # We combine the original info with the AI extracted insights
        user_prompt = f"""
        User Type: {request.user_type}
        Scenario: {request.scenario}
        Message: "{request.message}"
        Extracted Key Phrases: {', '.join(extracted_phrases)}
        """

        # Step 3: Call Azure OpenAI via helper
        return _call_azure_openai(user_prompt)

    except Exception as e:
        print(f"Error: {str(e)}")
        # For MVP, return a generic error or re-raise
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@app.get("/")
def read_root():
    return {"message": "SafePath AI Backend is running. Go to /docs for the API interface."}
