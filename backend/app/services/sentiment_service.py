from app.config import settings

class SentimentService:
    def __init__(self):
        self.nlp_pipeline = None

    def _lazy_load(self):
        if self.nlp_pipeline is None:
            print(f"Loading HuggingFace sentiment pipeline using '{settings.SENTIMENT_MODEL_NAME}'...")
            try:
                from transformers import pipeline
                # This downloads the model on demand if not cached
                self.nlp_pipeline = pipeline(
                    "sentiment-analysis", 
                    model=settings.SENTIMENT_MODEL_NAME
                )
                print("HuggingFace sentiment pipeline loaded successfully.")
            except Exception as e:
                print(f"Failed to load HuggingFace sentiment pipeline: {e}")
                # We do not raise here, but keep pipeline as None for a graceful fallback

    def analyze_sentiment(self, text: str) -> tuple[str, float]:
        """
        Analyzes text and returns a tuple (sentiment_label, confidence_score).
        e.g., ("POSITIVE", 0.98) or ("NEGATIVE", 0.87)
        """
        if not text or not text.strip():
            return "NEUTRAL", 1.0

        try:
            self._lazy_load()
            if self.nlp_pipeline is not None:
                results = self.nlp_pipeline(text)
                if results and len(results) > 0:
                    result = results[0]
                    # Map standard model labels if they are named differently (e.g. LABEL_0, LABEL_1)
                    label = result.get("label", "NEUTRAL")
                    score = result.get("score", 0.5)
                    
                    # Distilbert-SST-2 uses 'POSITIVE' and 'NEGATIVE'
                    # If it uses LABEL_0 / LABEL_1:
                    if label == "LABEL_0":
                        label = "NEGATIVE"
                    elif label == "LABEL_1":
                        label = "POSITIVE"
                        
                    return label, score
            
            # Simple fallback heuristic if model fails to load (e.g. offline, CPU OOM)
            return self._heuristic_fallback(text)
        except Exception as e:
            print(f"Error during HuggingFace sentiment analysis: {e}. Running fallback heuristic.")
            return self._heuristic_fallback(text)

    def _heuristic_fallback(self, text: str) -> tuple[str, float]:
        """
        A basic keyword-based fallback if the transformers model fails to load.
        """
        text_lower = text.lower()
        negative_words = ["stressed", "anxious", "tired", "burnout", "sad", "fail", "worry", "panic", "bad", "hard", "struggle", "hopeless"]
        positive_words = ["happy", "good", "confident", "excited", "great", "motivated", "calm", "relax", "achieved", "solved"]
        
        neg_count = sum(1 for word in negative_words if word in text_lower)
        pos_count = sum(1 for word in positive_words if word in text_lower)
        
        if neg_count > pos_count:
            return "NEGATIVE", 0.70
        elif pos_count > neg_count:
            return "POSITIVE", 0.70
        else:
            return "NEUTRAL", 0.50

sentiment_service = SentimentService()
