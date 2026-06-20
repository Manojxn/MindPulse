# MindPulse 🧠✨
### AI-Powered Mental Wellness Tracker for Students (JEE, NEET, UPSC)

MindPulse is a premium mental wellness tracker tailored for aspirants facing high-stress preparation environments. It tracks stress, mood, and burnout logs over time, providing direct therapeutic coaching guides, AI chatbot companions, and risk indicators using Google Gemini, HuggingFace transformers, and OpenAI Whisper.

---

## 🌟 Key Features

1. **Quick Journal Entries**: Input daily study hours, mood, text logs, or speak directly via high-precision microphone recording transcribers.
2. **AI Mood Analysis**: Evaluates stress, burnout risk, and structures actionable summaries and student wellness guidelines.
3. **Trigger Detection**: Reviews student history (last 7 logs) to detect sleep deficiencies, exam anxiety, negative cycles, and overstudying.
4. **AI Companion Chat**: Empathetic, supportive chat bot that utilizes recent journal profiles to provide contextual focus advice.
5. **Smart Wellness Plan**: Generates study-break schedules, sleep hygiene regulations, and relaxing breathing activities.
6. **Stress Chart & Burnout Meter**: Visualizes stress/mood trends (Recharts) and displays a circular gauge meter indicating burnout risk.
7. **Crisis Detection**: Scans inputs for risk; displays emergency contacts and grounding exercises instantly if severe distress is detected.
8. **Voice Call Coaching (AI Phone Mentor)**: Connect to a voice-enabled AI wellness mentor (Alex) over a real phone call. Outbound Twilio calls stream audio bi-directionally via WebSockets bridged to ElevenLabs Conversational AI.

---

## 🏗️ Folder Structure
```
MindPulse/
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   └── gemini_client.py     # Gemini SDK connection
│   │   ├── models/
│   │   │   └── schemas.py           # Pydantic schemas
│   │   ├── routes/
│   │   │   ├── journal.py           # POST /journal
│   │   │   ├── analyze.py           # POST /analyze
│   │   │   ├── chat.py              # POST /chat
│   │   │   ├── dashboard.py         # GET /dashboard
│   │   │   ├── trigger_detect.py    # POST /trigger-detect
│   │   │   ├── wellness_plan.py     # POST /wellness-plan
│   │   │   ├── crisis_check.py      # POST /crisis-check
│   │   │   └── twilio.py            # POST /twilio/voice & /twilio/call, WS /twilio/stream
│   │   ├── services/
│   │   │   ├── db.py                # Database wrapper (Supabase / SQLite)
│   │   │   ├── sentiment_service.py # HF Transformers Pipeline
│   │   │   └── whisper_service.py   # OpenAI Whisper Transcription
│   │   ├── config.py
│   │   └── main.py                  # CORS config, static directories, entry point
│   ├── requirements.txt
│   ├── schema.sql
│   └── Dockerfile
├── frontend/
│   ├── app/
│   │   ├── globals.css              # Glassmorphic themes & keyframes
│   │   ├── layout.tsx
│   │   └── page.tsx                 # Dashboard tabs & forms
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── StressChart.tsx          # Recharts gradient area chart
│   │   ├── MoodMeter.tsx            # SVG radial burnout gauge
│   │   ├── AudioRecorder.tsx        # HTML5 microphone capturer
│   │   ├── BreathingExercise.tsx    # 4-4-4 bubble guide
│   │   └── CrisisModal.tsx          # Grounding panel & Indian student helplines
│   ├── hooks/
│   │   └── useLocalStorage.ts
│   ├── package.json
│   ├── tailwind.config.js
│   └── tsconfig.json
├── docker-compose.yml
├── render.yaml
├── vercel.json
└── README.md
```

---

## 📦 Setup & Installation

### Option 1: Quick Launch via Docker Compose (Recommended)
Make sure you have Docker installed.

1. Create a `.env` file in the **backend** directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   SUPABASE_URL=your_supabase_url_here
   SUPABASE_KEY=your_supabase_key_here
   
   # Voice Coaching Integration (ElevenLabs & Twilio)
   ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
   ELEVENLABS_AGENT_ID=your_elevenlabs_agent_id_here
   TWILIO_ACCOUNT_SID=your_twilio_account_sid_here
   TWILIO_AUTH_TOKEN=your_twilio_auth_token_here
   TWILIO_PHONE_NUMBER=your_twilio_phone_number_here
   HOST_URL=your_ngrok_public_url_without_protocol_here # e.g. xxxx-xx.ngrok-free.app
   ```
   *(Note: If you leave `SUPABASE_URL` and `SUPABASE_KEY` empty, the system automatically runs on a local SQLite database file `backend/storage/mindpulse.db`. If you leave `GEMINI_API_KEY` empty, it operates in a simulation mode so you can preview all features.)*

2. Launch containers:
   ```bash
   docker-compose up --build
   ```
3. Open `http://localhost:3000` in your web browser.

---

### Option 2: Running Locally Without Docker

#### Prerequisites
- Node.js (v18+)
- Python 3.10+
- **ffmpeg** installed on your system PATH (required for Whisper audio conversion)

#### 1. Setup Backend
1. Open the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On Mac/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file inside the `backend/` folder (configure credentials).
5. Start the backend:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   *(Docs will be live at `http://localhost:8000/docs`)*

#### 2. Setup Frontend
1. Open the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Run the Next.js development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser.

---

## 🗄️ Database Setup (Supabase PostgreSQL)
If you wish to use Supabase, copy and run the contents of [backend/schema.sql](file:///C:/Users/manoj/.gemini/antigravity-ide/scratch/MindPulse/backend/schema.sql) in your Supabase SQL Editor. This will prepare the table and create a optimized index.

*(Note: MindPulse contains a built-in DB connection detector. If Supabase fails or is not configured, it silently falls back to SQLite, keeping your application active and responsive.)*

---

## 🚀 API Endpoint Documentation

| Method | Endpoint | Description |
|---|---|---|
| **POST** | `/journal` | Submits journal text and optional wav audio file. Transcribes audio, records sentiment, runs Gemini Mood analysis, and saves log. |
| **POST** | `/analyze` | Standalone check for stress, burnout scores, and suggestions. |
| **POST** | `/chat` | Context-aware companion dialogue injecting historical metrics. |
| **GET** | `/dashboard` | Fetches stress trend charts, radial meters, weekly insights, and logs. |
| **POST** | `/trigger-detect` | Triggers specific trigger audits (overstudying, anxiety, sleep) on the last 7 entries. |
| **POST** | `/wellness-plan` | Compiles Pomodoro allocations, rest guidelines, sleep tips, and breath techniques. |
| **POST** | `/crisis-check` | Rapid scan for self-harm keywords, returning Indian helplines & soothing dialogue. |
