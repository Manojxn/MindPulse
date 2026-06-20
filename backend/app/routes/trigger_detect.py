from fastapi import APIRouter, HTTPException
from app.models.schemas import TriggerDetectRequest, TriggerDetectResponse
from app.services.db import get_student_journals
from app.ai.gemini_client import gemini_client

router = APIRouter()

@router.post("/trigger-detect", response_model=TriggerDetectResponse)
async def detect_student_triggers(request: TriggerDetectRequest):
    """
    Performs specific trigger detection analysis on the last 7 entries for the student.
    Identifies sleep issues, overstudying, negative patterns, and exam anxiety.
    """
    try:
        journals = get_student_journals(request.student_name, limit=7)
        if not journals:
            return TriggerDetectResponse(
                triggers=["No data"],
                analysis="No journal entries found for this student. Log journal entries first."
            )
            
        analysis_data = gemini_client.detect_triggers(journals)
        return TriggerDetectResponse(
            triggers=analysis_data.get("triggers", []),
            analysis=analysis_data.get("analysis", "")
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Trigger detection failed: {str(e)}")
