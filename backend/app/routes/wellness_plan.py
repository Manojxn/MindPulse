from fastapi import APIRouter, HTTPException
from app.models.schemas import WellnessPlanRequest, WellnessPlanResponse
from app.ai.gemini_client import gemini_client

router = APIRouter()

@router.post("/wellness-plan", response_model=WellnessPlanResponse)
async def generate_plan(request: WellnessPlanRequest):
    """
    Generates a personalized Wellness Plan (study blocks, break schedule, sleep hygiene, 
    and specific breathing exercises) based on stress level, study hours, and exam type.
    """
    try:
        plan = gemini_client.generate_wellness_plan(
            student_name=request.student_name,
            exam_type=request.exam_type,
            stress_score=request.stress_score,
            study_hours=request.study_hours
        )
        return WellnessPlanResponse(
            study_schedule=plan.get("study_schedule", "No custom study plan generated."),
            break_schedule=plan.get("break_schedule", "No custom break plan generated."),
            sleep_plan=plan.get("sleep_plan", "No custom sleep plan generated."),
            breathing_exercise=plan.get("breathing_exercise", "No custom breathing plan generated.")
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Wellness Plan generation failed: {str(e)}")
