from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

# --- Common / DB Schema Representation ---
class JournalEntry(BaseModel):
    id: Optional[str] = None
    student_name: str
    exam_type: str
    study_hours: float
    mood_rating: int
    text_journal: str
    voice_journal_url: Optional[str] = None
    sentiment_label: Optional[str] = None
    sentiment_score: Optional[float] = None
    stress_score: Optional[int] = None
    burnout_score: Optional[int] = None
    emotional_summary: Optional[str] = None
    suggestions: Optional[List[str]] = None
    created_at: Optional[datetime] = None

# --- POST /analyze ---
class AnalyzeRequest(BaseModel):
    text: str

class AnalyzeResponse(BaseModel):
    stress_score: int = Field(..., description="Stress level score between 1 and 100")
    burnout_score: int = Field(..., description="Burnout score between 1 and 100")
    emotional_summary: str = Field(..., description="AI description of emotional state")
    suggestions: List[str] = Field(..., description="Actionable stress-relief suggestions")

# --- POST /chat ---
class ChatMessage(BaseModel):
    role: str # "user" or "model"/"assistant"
    content: str

class ChatRequest(BaseModel):
    student_name: str
    message: str
    history: Optional[List[ChatMessage]] = []

class ChatResponse(BaseModel):
    response: str

# --- GET /dashboard ---
class StressTrendPoint(BaseModel):
    date: str
    stress_score: int
    mood_rating: int
    study_hours: float

class DashboardResponse(BaseModel):
    burnout_score: int # Latest or average burnout risk (1-100)
    stress_trend: List[StressTrendPoint]
    mood_history: List[JournalEntry]
    top_triggers: List[str]
    weekly_insights: str

# --- POST /trigger-detect ---
class TriggerDetectRequest(BaseModel):
    student_name: str

class TriggerDetectResponse(BaseModel):
    triggers: List[str]
    analysis: str

# --- POST /wellness-plan ---
class WellnessPlanRequest(BaseModel):
    student_name: str
    exam_type: str
    stress_score: int
    study_hours: float

class WellnessPlanResponse(BaseModel):
    study_schedule: str
    break_schedule: str
    sleep_plan: str
    breathing_exercise: str

# --- POST /crisis-check ---
class CrisisCheckRequest(BaseModel):
    text: str

class CrisisCheckResponse(BaseModel):
    is_crisis: bool
    calming_response: str
    resources: List[str]

# --- POST /twilio/call ---
class CallRequest(BaseModel):
    phone_number: str

class CallResponse(BaseModel):
    status: str
    call_sid: Optional[str] = None
    message: str

