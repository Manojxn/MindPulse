import os
from pydantic_settings import BaseSettings
from dotenv import load_dotenv
load_dotenv()

class Settings(BaseSettings):
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "")
    
    # ElevenLabs & Twilio config
    ELEVENLABS_API_KEY: str = os.getenv("ELEVENLABS_API_KEY", "")
    ELEVENLABS_AGENT_ID: str = os.getenv("ELEVENLABS_AGENT_ID", "")
    HOST_URL: str = os.getenv("HOST_URL", "localhost:8000") # ngrok domain
    
    TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "")
    TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "")
    TWILIO_PHONE_NUMBER: str = os.getenv("TWILIO_PHONE_NUMBER", "")
    
    # Allow fallback to direct connection string if needed
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    
    # Whisper model configuration
    WHISPER_MODEL_NAME: str = os.getenv("WHISPER_MODEL_NAME", "tiny")
    
    # HuggingFace sentiment model
    SENTIMENT_MODEL_NAME: str = os.getenv("SENTIMENT_MODEL_NAME", "distilbert-base-uncased-finetuned-sst-2-english")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
