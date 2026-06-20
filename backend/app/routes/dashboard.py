from fastapi import APIRouter, Query, HTTPException
from typing import List
from datetime import datetime
from app.models.schemas import DashboardResponse, StressTrendPoint, JournalEntry
from app.services.db import get_student_journals
from app.ai.gemini_client import gemini_client

router = APIRouter()

@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard_data(student_name: str = Query(..., description="Name of the student to fetch metrics for")):
    """
    Fetches all historical journal entries for a student.
    Analyzes recent journals to generate stress trends, top triggers, 
    and custom weekly insights.
    """
    try:
        # Fetch journals (newest first)
        journals_raw = get_student_journals(student_name, limit=100)
        
        if not journals_raw:
            # Return empty response for students with no entries
            return DashboardResponse(
                burnout_score=0,
                stress_trend=[],
                mood_history=[],
                top_triggers=["No Entries"],
                weekly_insights="Welcome to MindPulse! Log your first journal entry to receive personalized mental wellness insights."
            )
            
        # Parse into Pydantic models for mood history
        mood_history = []
        for j in journals_raw:
            mood_history.append(JournalEntry(**j))
            
        # Compile stress trend data (chronological order)
        stress_trend = []
        for j in reversed(journals_raw[:10]):  # Last 10 entries for trend chart
            # Parse date to short string e.g. "Jun 20" or "06-20"
            date_str = "Recent"
            if j.get("created_at"):
                try:
                    dt = datetime.fromisoformat(j["created_at"].replace("Z", "+00:00"))
                    date_str = dt.strftime("%b %d")
                except Exception:
                    date_str = str(j["created_at"])[:10]
            
            stress_trend.append(
                StressTrendPoint(
                    date=date_str,
                    stress_score=j.get("stress_score") or 50,
                    mood_rating=j.get("mood_rating") or 5,
                    study_hours=j.get("study_hours") or 0.0
                )
            )
            
        # Latest burnout score as current indicator
        latest_entry = journals_raw[0]
        burnout_score = latest_entry.get("burnout_score") or 0
        
        # Trigger Detection & Insights on the last 7 entries using Gemini
        recent_7_journals = journals_raw[:7]
        try:
            analysis_data = gemini_client.detect_triggers(recent_7_journals)
            top_triggers = analysis_data.get("triggers", [])
            weekly_insights = analysis_data.get("analysis", "Continue logging to discover core study triggers.")
        except Exception as e:
            print(f"Failed to generate dashboard triggers/insights: {e}")
            top_triggers = ["General Stress"]
            weekly_insights = "Keep maintaining your streak! Try to take active rests to counter study burnout."
            
        return DashboardResponse(
            burnout_score=burnout_score,
            stress_trend=stress_trend,
            mood_history=mood_history,
            top_triggers=top_triggers,
            weekly_insights=weekly_insights
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load dashboard: {str(e)}")
