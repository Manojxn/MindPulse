import os
import uuid
import json
import sqlite3
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.config import settings

# Setup local storage folders for voice files and sqlite fallback
STORAGE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "storage"))
VOICE_DIR = os.path.join(STORAGE_DIR, "voice_journals")
os.makedirs(VOICE_DIR, exist_ok=True)

SQLITE_PATH = os.path.join(STORAGE_DIR, "mindpulse.db")

# Initialize Supabase client if configured
use_supabase = False
supabase_client = None

if settings.SUPABASE_URL and settings.SUPABASE_KEY:
    try:
        from supabase import create_client
        supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
        use_supabase = True
        print("Connected to Supabase PostgreSQL Database!")
    except Exception as e:
        print(f"Failed to connect to Supabase: {e}. Falling back to SQLite.")

# Setup SQLite Database
def init_sqlite_db():
    conn = sqlite3.connect(SQLITE_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS journals (
            id TEXT PRIMARY KEY,
            student_name TEXT NOT NULL,
            exam_type TEXT NOT NULL,
            study_hours REAL NOT NULL,
            mood_rating INTEGER NOT NULL,
            text_journal TEXT NOT NULL,
            voice_journal_url TEXT,
            sentiment_label TEXT,
            sentiment_score REAL,
            stress_score INTEGER,
            burnout_score INTEGER,
            emotional_summary TEXT,
            suggestions TEXT, -- stored as JSON string
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

init_sqlite_db()


def save_journal(entry: Dict[str, Any]) -> Dict[str, Any]:
    # Ensure entry has an ID and timestamp
    entry_id = entry.get("id") or str(uuid.uuid4())
    created_at = entry.get("created_at") or datetime.utcnow().isoformat()
    
    # Standardize suggestions (ensure it's a list for python, serialize for SQLite if needed)
    suggestions = entry.get("suggestions") or []
    if isinstance(suggestions, str):
        suggestions = [s.strip() for s in suggestions.split(",") if s.strip()]
        
    formatted_entry = {
        "id": entry_id,
        "student_name": entry["student_name"],
        "exam_type": entry["exam_type"],
        "study_hours": float(entry["study_hours"]),
        "mood_rating": int(entry["mood_rating"]),
        "text_journal": entry["text_journal"],
        "voice_journal_url": entry.get("voice_journal_url"),
        "sentiment_label": entry.get("sentiment_label"),
        "sentiment_score": entry.get("sentiment_score"),
        "stress_score": entry.get("stress_score"),
        "burnout_score": entry.get("burnout_score"),
        "emotional_summary": entry.get("emotional_summary"),
        "suggestions": suggestions,
        "created_at": created_at
    }

    if use_supabase and supabase_client:
        try:
            # For Supabase, write directly
            response = supabase_client.table("journals").insert(formatted_entry).execute()
            if response.data:
                return response.data[0]
        except Exception as e:
            print(f"Supabase insert failed: {e}. Trying SQLite fallback.")
            
    # SQLite Fallback
    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO journals (
            id, student_name, exam_type, study_hours, mood_rating, text_journal, 
            voice_journal_url, sentiment_label, sentiment_score, stress_score, 
            burnout_score, emotional_summary, suggestions, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        formatted_entry["id"],
        formatted_entry["student_name"],
        formatted_entry["exam_type"],
        formatted_entry["study_hours"],
        formatted_entry["mood_rating"],
        formatted_entry["text_journal"],
        formatted_entry["voice_journal_url"],
        formatted_entry["sentiment_label"],
        formatted_entry["sentiment_score"],
        formatted_entry["stress_score"],
        formatted_entry["burnout_score"],
        formatted_entry["emotional_summary"],
        json.dumps(formatted_entry["suggestions"]),
        formatted_entry["created_at"]
    ))
    conn.commit()
    conn.close()
    return formatted_entry


def get_student_journals(student_name: str, limit: int = 100) -> List[Dict[str, Any]]:
    if use_supabase and supabase_client:
        try:
            response = supabase_client.table("journals")\
                .select("*")\
                .eq("student_name", student_name)\
                .order("created_at", desc=True)\
                .limit(limit)\
                .execute()
            if response.data:
                return response.data
            return []
        except Exception as e:
            print(f"Supabase select failed: {e}. Trying SQLite fallback.")

    # SQLite Fallback
    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM journals 
        WHERE student_name = ? 
        ORDER BY created_at DESC 
        LIMIT ?
    """, (student_name, limit))
    rows = cursor.fetchall()
    conn.close()
    
    results = []
    for row in rows:
        row_dict = dict(row)
        # Parse suggestions JSON
        try:
            row_dict["suggestions"] = json.loads(row_dict["suggestions"]) if row_dict["suggestions"] else []
        except:
            row_dict["suggestions"] = []
        results.append(row_dict)
    return results


def save_voice_file(file_name: str, file_bytes: bytes) -> str:
    """
    Saves an uploaded audio file. 
    If Supabase storage is set up, uploads to 'voice-journals' bucket.
    Otherwise, saves locally and returns the local relative API URL.
    """
    # Generate unique filename to prevent conflicts
    unique_name = f"{uuid.uuid4()}_{file_name}"
    
    # Save locally in all cases first
    local_path = os.path.join(VOICE_DIR, unique_name)
    with open(local_path, "wb") as f:
        f.write(file_bytes)
        
    if use_supabase and supabase_client:
        try:
            # Attempt to upload to Supabase storage bucket
            # Bucket name is expected to be 'voice-journals'
            supabase_client.storage.from_("voice-journals").upload(
                path=unique_name,
                file=file_bytes,
                file_options={"content-type": "audio/wav"}
            )
            # Get public URL
            public_url = supabase_client.storage.from_("voice-journals").get_public_url(unique_name)
            return public_url
        except Exception as e:
            print(f"Supabase storage upload failed: {e}. Using local storage fallback URL.")
            
    # Return local backend relative URL path
    return f"/static/voice_journals/{unique_name}"
