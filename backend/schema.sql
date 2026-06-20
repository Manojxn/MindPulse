-- MindPulse Supabase PostgreSQL Schema

-- Create the journals table
CREATE TABLE IF NOT EXISTS journals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_name VARCHAR(100) NOT NULL,
    exam_type VARCHAR(50) NOT NULL, -- 'NEET', 'JEE', 'UPSC', etc.
    study_hours NUMERIC(4,2) NOT NULL,
    mood_rating INTEGER NOT NULL, -- 1 to 10
    text_journal TEXT NOT NULL,
    voice_journal_url TEXT, -- URL of uploaded audio (optional)
    sentiment_label VARCHAR(20), -- 'POSITIVE', 'NEGATIVE', 'NEUTRAL'
    sentiment_score NUMERIC(5,4), -- Sentiment analysis score
    stress_score INTEGER, -- 1 to 100 (from Gemini)
    burnout_score INTEGER, -- 1 to 100 (from Gemini)
    emotional_summary TEXT, -- Summary from Gemini
    suggestions TEXT[], -- Array of suggestions from Gemini
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index on student_name for fast dashboard querying
CREATE INDEX IF NOT EXISTS idx_journals_student_name ON journals (student_name);

-- Helper query to test insertion
-- INSERT INTO journals (student_name, exam_type, study_hours, mood_rating, text_journal, sentiment_label, sentiment_score, stress_score, burnout_score, emotional_summary, suggestions)
-- VALUES ('Test Student', 'JEE', 8.5, 6, 'I feel okay but a bit anxious about the upcoming mock test.', 'NEUTRAL', 0.85, 45, 30, 'Student feels average but displays mild test anxiety.', ARRAY['Take a 15-minute walk before study sessions', 'Practice deep breathing when anxious']);
