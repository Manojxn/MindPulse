import os
from app.config import settings

class WhisperService:
    def __init__(self):
        self.model = None

    def _lazy_load(self):
        if self.model is None:
            print(f"Loading Whisper model '{settings.WHISPER_MODEL_NAME}' (CPU/default)...")
            try:
                import whisper
                # This downloads the model if not present, and loads it to memory
                self.model = whisper.load_model(settings.WHISPER_MODEL_NAME)
                print("Whisper model loaded successfully.")
            except Exception as e:
                print(f"Failed to load Whisper model: {e}")
                raise e

    def transcribe_file(self, file_path: str) -> str:
        """
        Transcribes the audio file at the given filepath using Whisper.
        """
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Audio file not found: {file_path}")
            
        try:
            self._lazy_load()
            if self.model is not None:
                result = self.model.transcribe(file_path)
                text = result.get("text", "").strip()
                return text
            else:
                return "[Error: Whisper model was not loaded. Transcription unavailable.]"
        except Exception as e:
            print(f"Error during audio transcription: {e}")
            return f"[Speech-to-Text error: {str(e)}]"

whisper_service = WhisperService()
