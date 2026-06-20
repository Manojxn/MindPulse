from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatRequest, ChatResponse
from app.services.db import get_student_journals
from app.ai.gemini_client import gemini_client

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
async def chat_with_companion(request: ChatRequest):
    """
    Interacts with the MindPulse AI Wellness companion.
    Fetches previous student journals to contextualize responses.
    """
    try:
        # Fetch previous journals of the student to provide contextual advice
        previous_journals = get_student_journals(request.student_name, limit=5)
        
        # Format chat history for Gemini SDK
        history_list = []
        for msg in request.history:
            history_list.append({
                "role": msg.role,
                "content": msg.content
            })
            
        # Get AI response
        ai_response = gemini_client.chat_companion(
            message=request.message,
            history=history_list,
            previous_journals=previous_journals
        )
        
        return ChatResponse(response=ai_response)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Chatbot error: {str(e)}")
