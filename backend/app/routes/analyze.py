from fastapi import APIRouter, HTTPException
from app.models.schemas import AnalyzeRequest, AnalyzeResponse
from app.ai.gemini_client import gemini_client

router = APIRouter()

@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_text(request: AnalyzeRequest):
    """
    Analyzes standalone text to determine stress level, burnout risk, 
    and provide suggestions without saving to database.
    """
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text content cannot be empty.")
        
    try:
        analysis = gemini_client.analyze_mood(request.text)
        return AnalyzeResponse(
            stress_score=analysis.get("stress_score", 50),
            burnout_score=analysis.get("burnout_score", 50),
            emotional_summary=analysis.get("emotional_summary", "Summary not generated."),
            suggestions=analysis.get("suggestions", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini analysis failed: {str(e)}")
