import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routes import journal, analyze, chat, dashboard, trigger_detect, wellness_plan, crisis_check, twilio
from app.services.db import STORAGE_DIR

app = FastAPI(
    title="MindPulse API",
    description="Backend services for the MindPulse AI-Powered Student Wellness Tracker.",
    version="1.0.0"
)

# Enable CORS for frontend requests (Next.js typically runs on http://localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev simplicity, narrow down in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure local storage folder exists and mount it as a static folder to play audio files locally
os.makedirs(STORAGE_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=STORAGE_DIR), name="static")

# Register Endpoint Routes
app.include_router(journal.router, tags=["Journal"])
app.include_router(analyze.router, tags=["Analysis"])
app.include_router(chat.router, tags=["AI Companion Chat"])
app.include_router(dashboard.router, tags=["Dashboard"])
app.include_router(trigger_detect.router, tags=["Trigger Detection"])
app.include_router(wellness_plan.router, tags=["Wellness Plan"])
app.include_router(crisis_check.router, tags=["Crisis Check"])
app.include_router(twilio.router, tags=["Twilio Voice Streams"])


@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "MindPulse API Backend",
        "version": "1.0.0",
        "docs": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
