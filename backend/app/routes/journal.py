import os
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
from app.services.db import save_journal, save_voice_file
from app.services.whisper_service import whisper_service
from app.services.sentiment_service import sentiment_service
from app.ai.gemini_client import gemini_client
from app.models.schemas import JournalEntry

router = APIRouter()

@router.post("/journal", response_model=JournalEntry)
async def create_journal(
    student_name: str = Form(...),
    exam_type: str = Form(...),
    study_hours: float = Form(...),
    mood_rating: int = Form(...),
    text_journal: Optional[str] = Form(None),
    voice_journal: Optional[UploadFile] = File(None)
):
    """
    Submits a journal entry. 
    If a voice recording is uploaded:
      1. Saves the audio file and gets its storage/local path URL.
      2. Transcribes the audio using Whisper.
      3. Appends the transcribed text to text_journal.
    Then performs HuggingFace sentiment analysis and Gemini AI wellness evaluation.
    """
    voice_url = None
    transcription_text = ""
    
    # 1. Handle Voice File and Whisper Transcription
    if voice_journal is not None:
        try:
            file_bytes = await voice_journal.read()
            # Save file using db service helper
            voice_url = save_voice_file(voice_journal.filename, file_bytes)
            
            # Find the path of the saved file to run whisper on it
            # The db service saves files in: backend/storage/voice_journals/
            # Let's extract the file name from the URL or path
            file_name = voice_url.split("/")[-1]
            local_audio_path = os.path.abspath(
                os.path.join(
                    os.path.dirname(__file__), 
                    "..", 
                    "..", 
                    "storage", 
                    "voice_journals", 
                    file_name
                )
            )
            
            # Run Whisper Transcription
            transcription_text = whisper_service.transcribe_file(local_audio_path)
            
        except Exception as e:
            print(f"Error handling voice journal: {e}")
            transcription_text = f"[Speech-to-text failed: {str(e)}]"

    # 2. Merge Text
    combined_text = text_journal or ""
    if transcription_text:
        if combined_text:
            combined_text += f"\n\n[Voice Journal Transcription]: {transcription_text}"
        else:
            combined_text = transcription_text

    if not combined_text.strip():
        raise HTTPException(
            status_code=400, 
            detail="Journal entry must contain either text journal content or voice recording."
        )

    # 3. HuggingFace Sentiment Analysis
    try:
        sentiment_label, sentiment_score = sentiment_service.analyze_sentiment(combined_text)
    except Exception as e:
        print(f"Sentiment service failed: {e}")
        sentiment_label, sentiment_score = "NEUTRAL", 0.50

    # 4. Gemini AI Mood Analyzer (Stress, Burnout, Summary, Suggestions)
    try:
        ai_analysis = gemini_client.analyze_mood(combined_text)
        stress_score = ai_analysis.get("stress_score", 50)
        burnout_score = ai_analysis.get("burnout_score", 50)
        emotional_summary = ai_analysis.get("emotional_summary", "Mental state summary pending.")
        suggestions = ai_analysis.get("suggestions", [])
    except Exception as e:
        print(f"Gemini analysis failed: {e}")
        stress_score, burnout_score = 50, 50
        emotional_summary = "AI analysis failed, fallback settings applied."
        suggestions = ["Take regular breaks.", "Get sufficient sleep."]

    # 5. Save to Database (Supabase or SQLite Fallback)
    journal_data = {
        "student_name": student_name,
        "exam_type": exam_type,
        "study_hours": study_hours,
        "mood_rating": mood_rating,
        "text_journal": combined_text,
        "voice_journal_url": voice_url,
        "sentiment_label": sentiment_label,
        "sentiment_score": sentiment_score,
        "stress_score": stress_score,
        "burnout_score": burnout_score,
        "emotional_summary": emotional_summary,
        "suggestions": suggestions
    }

    try:
        saved_entry = save_journal(journal_data)
        return saved_entry
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database write failed: {str(e)}")
