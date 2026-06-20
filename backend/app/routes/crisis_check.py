from fastapi import APIRouter, HTTPException
from app.models.schemas import CrisisCheckRequest, CrisisCheckResponse
from app.ai.gemini_client import gemini_client

router = APIRouter()

@router.post("/crisis-check", response_model=CrisisCheckResponse)
async def check_crisis(request: CrisisCheckRequest):
    """
    Checks the incoming text input for immediate indicators of severe emotional risk, self-harm, or despair.
    Provides immediate grounding language and emergency Indian student support hotline connections if true.
    """
    if not request.text.strip():
        return CrisisCheckResponse(is_crisis=False, calming_response="", resources=[])
        
    try:
        crisis_data = gemini_client.crisis_check(request.text)
        return CrisisCheckResponse(
            is_crisis=crisis_data.get("is_crisis", False),
            calming_response=crisis_data.get("calming_response", ""),
            resources=crisis_data.get("resources", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Crisis detection run failed: {str(e)}")
