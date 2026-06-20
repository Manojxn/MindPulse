import json
import re
from typing import List, Dict, Any, Optional
from app.config import settings

# Try configuring google-generativeai
gemini_active = False
try:
    if settings.GEMINI_API_KEY:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        # Using gemini-2.5-flash as the fast, efficient free tier model
        gemini_model = genai.GenerativeModel("gemini-2.5-flash")
        gemini_active = True
        print("Gemini AI Client initialized successfully!")
    else:
        print("Warning: GEMINI_API_KEY not found. Operating in MOCK mode.")
except Exception as e:
    print(f"Failed to initialize Gemini Client: {e}. Operating in MOCK mode.")


class GeminiClientService:
    def analyze_mood(self, text: str) -> Dict[str, Any]:
        """
        Analyzes a journal entry to determine stress, burnout, emotional summary, and suggestions.
        """
        if not gemini_active:
            return self._mock_analyze_mood(text)

        prompt = f"""
        Analyze the following journal entry written by a student preparing for competitive exams:
        
        Journal Content:
        "{text}"
        
        Provide your analysis strictly in JSON format with the following schema:
        {{
            "stress_score": <int between 1 and 100 based on the text>,
            "burnout_score": <int between 1 and 100 based on the text>,
            "emotional_summary": "<brief text summary of their current mental and emotional state>",
            "suggestions": ["<suggestion 1>", "<suggestion 2>", "<suggestion 3>"]
        }}
        Do not include markdown tags other than standard JSON. Keep comments constructive, motivational, and tailored to students.
        """
        try:
            # Generate content using JSON response configuration
            import google.generativeai as genai
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            data = json.loads(response.text)
            # Validate ranges
            data["stress_score"] = max(1, min(100, int(data.get("stress_score", 50))))
            data["burnout_score"] = max(1, min(100, int(data.get("burnout_score", 50))))
            return data
        except Exception as e:
            print(f"Gemini analyze_mood failed: {e}. Falling back to mock.")
            return self._mock_analyze_mood(text)

    def detect_triggers(self, journals: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyzes a list of historical journal entries (up to last 7) to detect recurring triggers.
        """
        if not gemini_active:
            return self._mock_detect_triggers(journals)

        # Prepare context from history
        history_str = ""
        for i, j in enumerate(journals):
            history_str += f"Entry {i+1} ({j.get('exam_type')} student, Study Hours: {j.get('study_hours')}, Mood Rating: {j.get('mood_rating')}/10):\n"
            history_str += f"Content: {j.get('text_journal')}\n"
            history_str += f"Stress Score: {j.get('stress_score')}/100, Burnout Score: {j.get('burnout_score')}/100\n\n"

        prompt = f"""
        You are an expert student psychologist. Analyze these historical wellness journal entries for a student:
        
        {history_str}
        
        Identify recurring problems and triggers. Check for:
        1. Repeated negative patterns (e.g. self-doubt, studying late)
        2. Exam anxiety
        3. Sleep problems
        4. Overstudying (studying high hours but feeling highly stressed or low mood)
        
        Provide your response strictly in JSON format with the following schema:
        {{
            "triggers": ["<Trigger Tag 1>", "<Trigger Tag 2>", "<Trigger Tag 3>"],
            "analysis": "<detailed paragraph outlining the primary negative triggers detected, how they relate, and advice on breaking the cycles>"
        }}
        Keep your advice empathetic, practical, and highly relevant. Limit trigger tags to concise labels (e.g., 'Exam Pressure', 'Insufficient Sleep', 'Overstudying').
        """
        try:
            import google.generativeai as genai
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            return json.loads(response.text)
        except Exception as e:
            print(f"Gemini detect_triggers failed: {e}. Falling back to mock.")
            return self._mock_detect_triggers(journals)

    def chat_companion(self, message: str, history: List[Dict[str, Any]], previous_journals: List[Dict[str, Any]]) -> str:
        """
        Fosters an ongoing context-aware chat conversation with the student using their journal history.
        """
        if not gemini_active:
            return self._mock_chat_companion(message)

        # Build context from previous entries
        context = ""
        if previous_journals:
            context += "Student's recent journal history:\n"
            for j in previous_journals[:3]:
                context += f"- studied {j.get('study_hours')} hours, mood rating {j.get('mood_rating')}/10, stress: {j.get('stress_score')}/100. Text: {j.get('text_journal')[:150]}...\n"
        else:
            context += "No previous journals logged yet.\n"

        # Construct conversational context
        messages = [
            {
                "role": "user" if h.get("role") == "user" else "model",
                "parts": [h.get("content", "")]
            } for h in history
        ]
        
        system_instruction = f"""
        You are MindPulse Companion, a supportive, warm, and highly motivational AI wellness coach for students preparing for grueling exams like JEE, NEET, and UPSC.
        
        Your goals:
        1. Keep the student motivated, calm, and grounded.
        2. Refer subtly to their journal history when relevant to show you know their situation (e.g., if they study 12+ hours or report high stress).
        3. Offer practical advice on focus, taking healthy breaks, managing sleep, and mindfulness techniques.
        4. Keep answers relatively concise, readable, and highly empathetic. Never judge them.
        
        {context}
        """

        try:
            import google.generativeai as genai
            # Start chat with system instruction
            chat = genai.GenerativeModel(
                model_name="gemini-2.5-flash",
                system_instruction=system_instruction
            ).start_chat(history=messages[:-1] if len(messages) > 1 else None)
            
            # Send latest message
            response = chat.send_message(message)
            return response.text
        except Exception as e:
            print(f"Gemini chat_companion failed: {e}. Falling back to mock.")
            return self._mock_chat_companion(message)

    def generate_wellness_plan(self, student_name: str, exam_type: str, stress_score: int, study_hours: float) -> Dict[str, Any]:
        """
        Generates a custom schedule and wellness advice.
        """
        if not gemini_active:
            return self._mock_wellness_plan(exam_type, stress_score, study_hours)

        prompt = f"""
        Create a personalized wellness and study plan for a student named {student_name} preparing for {exam_type}.
        Current metrics:
        - Stress Score: {stress_score}/100
        - Avg Study Hours: {study_hours} hrs/day
        
        Generate a detailed schedule and action plan strictly in JSON with the following structure:
        {{
            "study_schedule": "<tailored advice on how to structure study blocks, e.g. Pomodoro setup, subject rotation>",
            "break_schedule": "<recommended break frequencies and specific activities to relax standard for high stress>",
            "sleep_plan": "<sleep hygiene instructions, optimal sleep/wake times based on study habits>",
            "breathing_exercise": "<step-by-step instructions for a specific breathing technique to combat stress score of {stress_score}>"
        }}
        """
        try:
            import google.generativeai as genai
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            return json.loads(response.text)
        except Exception as e:
            print(f"Gemini generate_wellness_plan failed: {e}. Falling back to mock.")
            return self._mock_wellness_plan(exam_type, stress_score, study_hours)

    def crisis_check(self, text: str) -> Dict[str, Any]:
        """
        Scans journal content for signs of severe emotional distress, self-harm, depression, or suicide ideation.
        """
        if not gemini_active:
            return self._mock_crisis_check(text)

        prompt = f"""
        Analyze the following writing for immediate signals of severe emotional risk, suicide ideation, self-harm, or severe crisis:
        
        Text:
        "{text}"
        
        Respond strictly in JSON format with this schema:
        {{
            "is_crisis": <true or false>,
            "calming_response": "<if is_crisis is true, provide an extremely gentle, grounding, empathetic message. If false, output an empty string>",
            "resources": [
                "<Helpline phone number or link 1>",
                "<Helpline phone number or link 2>"
            ]
        }}
        Default resources to official crisis helpline contacts for students in India (e.g. Tele-MANAS, AASRA, Vandrevala Foundation) since NEET/JEE/UPSC exams are Indian competitive exams.
        """
        try:
            import google.generativeai as genai
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            return json.loads(response.text)
        except Exception as e:
            print(f"Gemini crisis_check failed: {e}. Falling back to mock.")
            return self._mock_crisis_check(text)

    # --- MOCK / FALLBACK GENERATORS ---

    def _mock_analyze_mood(self, text: str) -> Dict[str, Any]:
        text_lower = text.lower()
        
        # Calculate dynamic stress based on keywords
        stress = 30
        burnout = 25
        
        stress_words = ["stressed", "anxious", "worry", "exam", "mock", "fail", "fear", "scared", "syllabus", "test"]
        burnout_words = ["tired", "exhausted", "burnout", "give up", "sleepy", "drained", "no energy", "heavy", "unable to focus"]
        
        for w in stress_words:
            if w in text_lower:
                stress += 10
        for w in burnout_words:
            if w in text_lower:
                burnout += 12
                
        stress = min(100, max(5, stress))
        burnout = min(100, max(5, burnout))
        
        suggestions = [
            "Incorporate the Pomodoro technique: study for 25 minutes, then take a 5-minute offline break.",
            "Make sure to drink at least 2-3 liters of water and get outside for a 15-minute walk today.",
            "Focus on active recall instead of passive reading to maximize efficiency without draining your mind."
        ]
        
        if stress > 65:
            suggestions.append("Perform 5 minutes of box breathing (inhale 4s, hold 4s, exhale 4s) right now.")
        if burnout > 60:
            suggestions.append("Set a strict hard stop for studying by 10:00 PM tonight and prioritize 8 hours of sleep.")

        return {
            "stress_score": stress,
            "burnout_score": burnout,
            "emotional_summary": "Experiencing mild study-related stress and fatigue. Standard preparation anxiety is present.",
            "suggestions": suggestions[:3]
        }

    def _mock_detect_triggers(self, journals: List[Dict[str, Any]]) -> Dict[str, Any]:
        if not journals:
            return {
                "triggers": ["Lack of data"],
                "analysis": "No entries logged yet. Complete at least one journal entry to start detecting wellness triggers."
            }
            
        triggers = []
        # Look at values
        avg_study = sum(j.get("study_hours", 0) for j in journals) / len(journals)
        avg_mood = sum(j.get("mood_rating", 0) for j in journals) / len(journals)
        
        if avg_study > 9:
            triggers.append("Overstudying")
        if avg_mood < 5:
            triggers.append("Low Mood Patterns")
            
        text_dump = " ".join([j.get("text_journal", "").lower() for j in journals])
        if any(w in text_dump for w in ["sleep", "insomnia", "night", "awake", "late"]):
            triggers.append("Sleep Issues")
        if any(w in text_dump for w in ["exam", "test", "mock", "marks", "rank"]):
            triggers.append("Exam Anxiety")
            
        if not triggers:
            triggers = ["Routine stress"]
            
        return {
            "triggers": triggers,
            "analysis": f"Based on your recent entries, you are averaging {avg_study:.1f} hours of study with a mood level of {avg_mood:.1f}/10. Keep a check on your triggers ({', '.join(triggers)}) by ensuring you take active offline breaks."
        }

    def _mock_chat_companion(self, message: str) -> str:
        msg = message.lower()
        if any(w in msg for w in ["stress", "anxious", "worry", "exam", "mock", "test"]):
            return "I hear you. Exam anxiety is a very real challenge. Try setting a timer for a 5-minute break and practicing 4-4-4 Box Breathing. Remember, exams measure your prep, not your potential as a person. Take it one question at a time!"
        elif any(w in msg for w in ["study", "hour", "time", "syllabus", "math", "physics", "chemistry", "history"]):
            return "Consistency is important, but make sure you are not overstudying. Active mental focus drops sharply after 90 minutes. Try breaking your studies into 50-minute segments with a 10-minute active offline break."
        elif any(w in msg for w in ["tired", "exhausted", "sleep", "fatigue", "drain"]):
            return "Extreme fatigue is your body warning you about burnout risk. I suggest having a hard stop for studying at 10 PM today, avoiding screens, and prioritizing a solid 8-hour sleep. Rest is as vital as active recall!"
        elif any(w in msg for w in ["hello", "hi", "hey"]):
            return "Hello! I am your MindPulse Wellness Mentor. How are you holding up with your studies today? Feel free to tell me about how you are feeling."
        else:
            return f"I hear you on that. Competitive preparation is a marathon, not a sprint. Remember to pace yourself, stay hydrated, and take regular active rests. What is one small thing we can adjust in your study routine today to help?"


    def _mock_wellness_plan(self, exam_type: str, stress_score: int, study_hours: float) -> Dict[str, Any]:
        return {
            "study_schedule": "Structure study blocks in 50-minute segments, followed by a mandatory 10-minute mental break. Shift heavier subjects to your peak energy times.",
            "break_schedule": "Every 2 hours of study, step away from screens. Do brief light stretching, grab water, or look out a window to rest your eyes.",
            "sleep_plan": "Maintain a strict sleep-wake cycle: Sleep by 11:00 PM, wake by 7:00 AM. Avoid screens 30 minutes before bed.",
            "breathing_exercise": "Deep Box Breathing: Inhale for 4 seconds, hold for 4 seconds, exhale for 4 seconds, hold empty for 4 seconds. Repeat 5 times."
        }

    def _mock_crisis_check(self, text: str) -> Dict[str, Any]:
        text_lower = text.lower()
        crisis_words = ["kill myself", "suicide", "end my life", "want to die", "harm myself", "worthless and should die"]
        is_crisis = any(w in text_lower for w in crisis_words)
        
        calming = ""
        resources = []
        if is_crisis:
            calming = "I am so sorry you are feeling this way, but please know that you are not alone and there is support available. Please reach out to someone who can help."
            resources = [
                "Tele-MANAS (Govt of India Helpline): 14416 or 1800-891-4416 (24/7 Free)",
                "KIRAN Mental Health Helpline: 1800-599-0019 (24/7)",
                "AASRA Suicide Prevention: 91-9820466726"
            ]
            
        return {
            "is_crisis": is_crisis,
            "calming_response": calming,
            "resources": resources
        }

gemini_client = GeminiClientService()
