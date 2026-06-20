"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import StressChart from "@/components/StressChart";
import MoodMeter from "@/components/MoodMeter";
import AudioRecorder from "@/components/AudioRecorder";
import BreathingExercise from "@/components/BreathingExercise";
import CrisisModal from "@/components/CrisisModal";
import { 
  Send, Sparkles, BookOpen, AlertTriangle, 
  Smile, Frown, Brain, Heart, History, Clock, FileText, CheckCircle 
} from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Interface structures
interface Journal {
  id?: string;
  student_name: string;
  exam_type: string;
  study_hours: number;
  mood_rating: number;
  text_journal: string;
  sentiment_label: string;
  stress_score: number;
  burnout_score: number;
  emotional_summary: string;
  suggestions: string[];
  created_at: string;
}

interface ChatMessage {
  role: "user" | "model";
  content: string;
}

interface WellnessPlan {
  study_schedule: string;
  break_schedule: string;
  sleep_plan: string;
  breathing_exercise: string;
}

const parseBoldText = (text: string) => {
  // Replace **bold** with <strong> elements
  const parts = text.split(/\*\*([^*]+)\*\*/g);
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return (
        <strong key={index} className="font-bold text-indigo-300 bg-white/5 border border-white/5 px-1 py-0.5 rounded">
          {part}
        </strong>
      );
    }
    return part;
  });
};

const renderMessageContent = (content: string) => {
  // Split into paragraphs by double newlines
  const paragraphs = content.split(/\n\n+/);
  
  return paragraphs.map((para, pIdx) => {
    const lines = para.split("\n");
    // Check if paragraph is list items (starts with * or -)
    const isList = lines.every(line => line.trim().startsWith("*") || line.trim().startsWith("-"));
    
    if (isList) {
      return (
        <ul key={pIdx} className="list-disc pl-5 my-2 space-y-1">
          {lines.map((line, lIdx) => {
            const cleanLine = line.replace(/^[\s*-]+/, "").trim();
            return <li key={lIdx}>{parseBoldText(cleanLine)}</li>;
          })}
        </ul>
      );
    }
    
    return (
      <p key={pIdx} className="mb-2 last:mb-0">
        {lines.map((line, lIdx) => (
          <React.Fragment key={lIdx}>
            {lIdx > 0 && <br />}
            {parseBoldText(line)}
          </React.Fragment>
        ))}
      </p>
    );
  });
};

export default function Home() {
  // Navigation & Profile States
  const [currentTab, setTab] = useState("dashboard");
  const [studentName, setStudentName] = useState("Manoj"); // Defaults to Manoj based on CWD profile
  const [offlineMode, setOfflineMode] = useState(false);

  // Dashboard Data State
  const [dashboardData, setDashboardData] = useState<{
    burnout_score: number;
    stress_trend: any[];
    mood_history: Journal[];
    top_triggers: string[];
    weekly_insights: string;
  }>({
    burnout_score: 0,
    stress_trend: [],
    mood_history: [],
    top_triggers: [],
    weekly_insights: ""
  });
  const [dashboardLoading, setDashboardLoading] = useState(true);

  // Journal Entry Form State
  const [examType, setExamType] = useState("JEE");
  const [studyHours, setStudyHours] = useState(8);
  const [moodRating, setMoodRating] = useState(6);
  const [textJournal, setTextJournal] = useState("");
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);
  const [submittingJournal, setSubmittingJournal] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Wellness Plan State
  const [wellnessPlan, setWellnessPlan] = useState<WellnessPlan | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  // Crisis Modal State
  const [crisisOpen, setCrisisOpen] = useState(false);
  const [crisisCalming, setCrisisCalming] = useState("");
  const [crisisResources, setCrisisResources] = useState<string[]>([]);

  // Phone Call States
  const [phoneNumber, setPhoneNumber] = useState("+916360824751");
  const [callLoading, setCallLoading] = useState(false);
  const [callStatus, setCallStatus] = useState<"" | "success" | "simulated" | "error">("");
  const [callMessage, setCallMessage] = useState("");

  // Persist name and load from local storage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedName = window.localStorage.getItem("mindpulse_student_name");
      if (savedName) {
        setStudentName(JSON.parse(savedName));
      }
      const savedPhone = window.localStorage.getItem("mindpulse_student_phone");
      if (savedPhone) {
        setPhoneNumber(JSON.parse(savedPhone));
      } else {
        setPhoneNumber("+916360824751");
      }
    }
  }, []);

  const changeStudentName = (name: string) => {
    setStudentName(name);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("mindpulse_student_name", JSON.stringify(name));
    }
  };

  const changePhoneNumber = (phone: string) => {
    setPhoneNumber(phone);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("mindpulse_student_phone", JSON.stringify(phone));
    }
  };

  const handleInitiateCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) {
      alert("Please enter a valid phone number.");
      return;
    }
    
    setCallLoading(true);
    setCallStatus("");
    setCallMessage("");
    
    try {
      const res = await fetch(`${API_BASE_URL}/twilio/call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phoneNumber })
      });
      
      const data = await res.json();
      setCallStatus(data.status);
      setCallMessage(data.message);
    } catch (err) {
      console.error(err);
      setCallStatus("error");
      setCallMessage("Unable to reach the call server. Please make sure the backend is active.");
    } finally {
      setCallLoading(false);
    }
  };

  // Fetch Dashboard details when Student Name changes
  useEffect(() => {
    fetchDashboard(studentName);
    // Reset Chat & Plans when changing profiles
    setChatMessages([
      { role: "model", content: `Hello ${studentName}! I am your MindPulse companion. How are you holding up with your prep today?` }
    ]);
    setWellnessPlan(null);
  }, [studentName]);

  const fetchDashboard = async (name: string) => {
    setDashboardLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/dashboard?student_name=${encodeURIComponent(name)}`);
      if (res.ok) {
        const data = await res.json();
        setDashboardData(data);
        setOfflineMode(false);
      } else {
        throw new Error("API error");
      }
    } catch (err) {
      console.log("Unable to connect to backend API, falling back to mock data preview.");
      setOfflineMode(true);
      generateMockDashboard(name);
    } finally {
      setDashboardLoading(false);
    }
  };

  const generateMockDashboard = (name: string) => {
    // Inject attractive realistic simulation data for display
    const mockTrend = [
      { date: "Jun 14", stress_score: 45, mood_rating: 6, study_hours: 8.5 },
      { date: "Jun 15", stress_score: 55, mood_rating: 5, study_hours: 9.0 },
      { date: "Jun 16", stress_score: 70, mood_rating: 4, study_hours: 10.5 },
      { date: "Jun 17", stress_score: 40, mood_rating: 8, study_hours: 6.0 },
      { date: "Jun 18", stress_score: 65, mood_rating: 5, study_hours: 9.5 },
      { date: "Jun 19", stress_score: 78, mood_rating: 3, study_hours: 11.0 },
      { date: "Jun 20", stress_score: 60, mood_rating: 6, study_hours: 8.0 }
    ];

    const mockHistory: Journal[] = [
      {
        student_name: name,
        exam_type: "JEE",
        study_hours: 8.0,
        mood_rating: 6,
        text_journal: "Did some physics mock problems. Feeling a bit burned out but score is okay. Tried box breathing.",
        sentiment_label: "NEUTRAL",
        stress_score: 60,
        burnout_score: 55,
        emotional_summary: "Experiencing minor mental fatigue but holding up well.",
        suggestions: ["Take active study breaks", "Prioritize sleep hygiene"],
        created_at: new Date(Date.now() - 3600000).toISOString()
      },
      {
        student_name: name,
        exam_type: "JEE",
        study_hours: 11.0,
        mood_rating: 3,
        text_journal: "Studied late until 2 AM. Very tired, math equations are spinning. Feeling like I am lagging behind schedule.",
        sentiment_label: "NEGATIVE",
        stress_score: 78,
        burnout_score: 70,
        emotional_summary: "High stress and exhaustion due to late-night studies.",
        suggestions: ["Establish a strict sleep curfew", "Decrease consecutive study blocks"],
        created_at: new Date(Date.now() - 86400000).toISOString()
      }
    ];

    setDashboardData({
      burnout_score: 62,
      stress_trend: mockTrend,
      mood_history: mockHistory,
      top_triggers: ["Late Night Studies", "Syllabus Anxiety", "High Study Hours"],
      weekly_insights: "Your study hours peaked on Jun 19, coinciding with your highest stress level (78%). Balance study loads by ensuring mock tasks are distributed evenly across daylight hours."
    });
  };

  // Submit Journal entry
  const handleSubmitJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textJournal.trim() && !recordedAudio) {
      alert("Please write something or record audio before submitting.");
      return;
    }

    setSubmittingJournal(true);
    
    // Check local crisis terms first before API hits
    const textToCheck = textJournal.toLowerCase();
    const crisisKeywords = ["kill myself", "suicide", "end my life", "want to die", "harm myself", "worthless and should die"];
    const localCrisisMatch = crisisKeywords.some(keyword => textToCheck.includes(keyword));
    
    if (localCrisisMatch) {
      setCrisisCalming("I hear how incredibly heavy things feel right now. Please hold on. Your life is infinitely valuable. Let's take a step back together, breathe, and look at these immediate student helplines. We want you to be safe.");
      setCrisisOpen(true);
      setSubmittingJournal(false);
      return;
    }

    // Build form data
    const formData = new FormData();
    formData.append("student_name", studentName);
    formData.append("exam_type", examType);
    formData.append("study_hours", studyHours.toString());
    formData.append("mood_rating", moodRating.toString());
    
    if (textJournal.trim()) {
      formData.append("text_journal", textJournal);
    }
    if (recordedAudio) {
      formData.append("voice_journal", recordedAudio, "voice_log.wav");
    }

    try {
      const res = await fetch(`${API_BASE_URL}/journal`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        
        // Double check response triggers
        if (data.text_journal && crisisKeywords.some(kw => data.text_journal.toLowerCase().includes(kw))) {
          setCrisisCalming("We detected urgent levels of stress. Your life matters. Let's look at professional resources now.");
          setCrisisOpen(true);
        }

        setSubmitSuccess(true);
        setTextJournal("");
        setRecordedAudio(null);
        
        // Reload dashboard
        fetchDashboard(studentName);
        
        // Transition back to dashboard
        setTimeout(() => {
          setSubmitSuccess(false);
          setTab("dashboard");
        }, 1500);
      } else {
        throw new Error("Server rejected entry");
      }
    } catch (err) {
      console.error(err);
      if (offlineMode) {
        // Mock success in offline preview
        setSubmitSuccess(true);
        const mockNew: Journal = {
          student_name: studentName,
          exam_type: examType,
          study_hours: studyHours,
          mood_rating: moodRating,
          text_journal: textJournal || "[Voice Transcribed mock text]",
          sentiment_label: moodRating > 5 ? "POSITIVE" : "NEGATIVE",
          stress_score: Math.min(100, Math.max(10, 110 - (moodRating * 10))),
          burnout_score: Math.min(100, Math.max(10, 100 - (moodRating * 8))),
          emotional_summary: "Simulated log entry parsed locally.",
          suggestions: ["Practice deep breathing", "Take active offline walks"],
          created_at: new Date().toISOString()
        };
        
        setDashboardData(prev => ({
          ...prev,
          burnout_score: mockNew.burnout_score,
          mood_history: [mockNew, ...prev.mood_history],
          stress_trend: [...prev.stress_trend, {
            date: "Today",
            stress_score: mockNew.stress_score,
            mood_rating: mockNew.mood_rating,
            study_hours: mockNew.study_hours
          }]
        }));
        
        setTimeout(() => {
          setSubmitSuccess(false);
          setTextJournal("");
          setTab("dashboard");
        }, 1500);
      } else {
        alert("Failed to submit journal. The server might be unreachable.");
      }
    } finally {
      setSubmittingJournal(false);
    }
  };

  // Companion Chat Submit
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMessage = chatInput.trim();
    setChatInput("");
    
    // Add user message to history locally
    const updatedMessages: ChatMessage[] = [
      ...chatMessages,
      { role: "user", content: userMessage }
    ];
    setChatMessages(updatedMessages);
    setChatLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: studentName,
          message: userMessage,
          history: updatedMessages.slice(0, -1) // Send history excluding the last message
        })
      });

      if (res.ok) {
        const data = await res.json();
        setChatMessages(prev => [...prev, { role: "model", content: data.response }]);
      } else {
        throw new Error("Chat service offline");
      }
    } catch (err) {
      console.error(err);
      // Fallback response
      setTimeout(() => {
        setChatMessages(prev => [
          ...prev, 
          { 
            role: "model", 
            content: `I hear you, ${studentName}. Studying for competitive exams is a massive journey. Take deep breaths. Make sure to step away from the desk for 10 minutes right now. I'm here to support you.` 
          }
        ]);
      }, 1000);
    } finally {
      setChatLoading(false);
    }
  };

  // Generate Wellness Plan
  const handleGenerateWellness = async () => {
    setGeneratingPlan(true);
    // Find latest stress score to feed
    const latestStress = dashboardData.mood_history[0]?.stress_score || 50;
    const latestStudyHours = dashboardData.mood_history[0]?.study_hours || 8.0;

    try {
      const res = await fetch(`${API_BASE_URL}/wellness-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: studentName,
          exam_type: examType,
          stress_score: latestStress,
          study_hours: latestStudyHours
        })
      });

      if (res.ok) {
        const data = await res.json();
        setWellnessPlan(data);
      } else {
        throw new Error("Plan service offline");
      }
    } catch (err) {
      console.error(err);
      // Offline fallback
      setTimeout(() => {
        setWellnessPlan({
          study_schedule: "Split preparation into 3 core blocks of 90 minutes. Focus on high-weightage topics during morning blocks. Leave mock tests for mid-day.",
          break_schedule: "Follow the 50-10 rule: 50 minutes of studying, then 10 minutes of walking, stretching, or drinking water. No social media during breaks.",
          sleep_plan: "Avoid visual study files or bright screens 45 minutes before sleep. Read light fiction or listen to soothing audios. Sleep by 10:30 PM.",
          breathing_exercise: "Double Inhale Breathing: Inhale deeply through the nose, take another quick sip of air to expand the lungs fully, then release with a long sigh through the mouth."
        });
      }, 1000);
    } finally {
      setGeneratingPlan(false);
    }
  };

  const getMoodEmoji = (rating: number) => {
    if (rating <= 3) return <Frown className="h-6 w-6 text-rose-500" />;
    if (rating <= 7) return <Smile className="h-6 w-6 text-amber-400" />;
    return <Smile className="h-6 w-6 text-emerald-400" />;
  };

  return (
    <div className="min-h-screen bg-[#08090c] pb-12">
      <Navbar 
        currentTab={currentTab} 
        setTab={setTab} 
        studentName={studentName} 
        setStudentName={changeStudentName} 
      />

      {offlineMode && (
        <div className="bg-amber-600/10 border-b border-amber-500/20 text-amber-400 text-xs font-semibold py-2 text-center flex items-center justify-center gap-1.5">
          <AlertTriangle className="h-4 w-4" />
          Backend API unreachable. Operating in Offline Preview mode with simulated intelligence.
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6">
        
        {/* TABS VIEW ROUTING */}

        {/* 1. DASHBOARD VIEW */}
        {currentTab === "dashboard" && (
          <div className="space-y-6">
            
            {/* Header Welcome banner */}
            <div className="glass-panel p-6 bg-gradient-to-r from-indigo-950/20 via-[#131124]/40 to-background border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
                  Hello, {studentName} <Sparkles className="h-6 w-6 text-indigo-400 animate-pulse" />
                </h1>
                <p className="text-sm text-slate-400 mt-1 max-w-xl">
                  Track your stress, log journal patterns, and balance your mind. You are studying for a competitive marathon, prioritize your well-being.
                </p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setTab("journal")}
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-all flex items-center gap-1.5"
                >
                  <FileText className="h-4 w-4" /> Write Journal Entry
                </button>
                <button 
                  onClick={() => setTab("chat")}
                  className="rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-all flex items-center gap-1.5"
                >
                  <Brain className="h-4 w-4 text-violet-400" /> Talk to Companion
                </button>
              </div>
            </div>

            {/* Metrics cards */}
            {dashboardLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="h-56 animate-pulse rounded-2xl bg-white/5" />
                <div className="h-56 col-span-2 animate-pulse rounded-2xl bg-white/5" />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Burnout Radial Meter */}
                <div className="glass-panel p-6 flex flex-col justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
                    <Heart className="h-4 w-4 text-rose-400" /> Burnout Risk
                  </h3>
                  <MoodMeter score={dashboardData.burnout_score} />
                </div>

                {/* Stress Chart Trend */}
                <div className="glass-panel p-6 lg:col-span-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-indigo-400" /> Stress vs Mood Over Time
                    </h3>
                    <div className="flex gap-3 text-[10px] font-semibold">
                      <span className="flex items-center gap-1 text-violet-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> Stress (1-100)
                      </span>
                      <span className="flex items-center gap-1 text-emerald-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Mood (1-10)
                      </span>
                    </div>
                  </div>
                  <StressChart data={dashboardData.stress_trend} />
                </div>

              </div>
            )}

            {/* Insights and Triggers */}
            {!dashboardLoading && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Top Triggers */}
                <div className="glass-panel p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-3">
                      <AlertTriangle className="h-4 w-4 text-amber-400" /> Stress Triggers
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">
                      Negative indicators flagged in your recent logs:
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {dashboardData.top_triggers.map((trigger, idx) => (
                      <span 
                        key={idx} 
                        className="rounded-full bg-amber-500/10 border border-amber-500/20 px-3 py-1 text-xs font-medium text-amber-300"
                      >
                        {trigger}
                      </span>
                    ))}
                  </div>
                </div>

                {/* AI Weekly Insights */}
                <div className="glass-panel p-6 md:col-span-2 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
                      <Sparkles className="h-4 w-4 text-indigo-400" /> AI Wellness insights
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">
                      Comprehensive mental review generated by Gemini:
                    </p>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed italic bg-white/5 border border-white/5 rounded-xl p-4">
                    "{dashboardData.weekly_insights}"
                  </p>
                </div>

              </div>
            )}

            {/* Mood History Logs */}
            <div className="glass-panel p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-4">
                <History className="h-4 w-4 text-slate-400" /> Historical Logs
              </h3>

              {dashboardLoading ? (
                <div className="space-y-3">
                  <div className="h-16 animate-pulse rounded-xl bg-white/5" />
                  <div className="h-16 animate-pulse rounded-xl bg-white/5" />
                </div>
              ) : dashboardData.mood_history.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-500">No logs saved yet. Record your first entry to see historical data.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dashboardData.mood_history.map((item, idx) => (
                    <div 
                      key={idx}
                      className="border border-white/5 bg-white/5 hover:bg-white/10 transition-all rounded-xl p-4 flex flex-col sm:flex-row justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-indigo-300 uppercase tracking-wide">
                            {item.exam_type} Prep
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {new Date(item.created_at).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-slate-200 line-clamp-2 italic">
                          "{item.text_journal}"
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-semibold">
                          <span className="flex items-center gap-1 rounded bg-slate-800 border border-slate-700 px-2 py-0.5 text-slate-400">
                            Study: {item.study_hours} hrs
                          </span>
                          <span className={`flex items-center gap-1 rounded px-2 py-0.5 border ${
                            item.sentiment_label === "POSITIVE" 
                              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                              : item.sentiment_label === "NEGATIVE"
                              ? "bg-rose-500/10 border-rose-500/20 text-rose-400"
                              : "bg-slate-800 border-slate-700 text-slate-400"
                          }`}>
                            Sentiment: {item.sentiment_label}
                          </span>
                          <span className="rounded bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 text-violet-300">
                            Stress: {item.stress_score}/100
                          </span>
                          <span className="rounded bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-rose-300">
                            Burnout: {item.burnout_score}/100
                          </span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col justify-between items-center sm:items-end shrink-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-slate-400">Mood:</span>
                          <span className="font-bold text-white text-sm">{item.mood_rating}/10</span>
                        </div>
                        <div className="mt-1">
                          {getMoodEmoji(item.mood_rating)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* 2. JOURNAL ENTRY VIEW */}
        {currentTab === "journal" && (
          <div className="mx-auto max-w-2xl">
            <div className="glass-panel p-6 space-y-6">
              
              <div className="border-b border-white/5 pb-4">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <FileText className="h-6 w-6 text-indigo-400" /> Log Daily Journal
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Log your study metrics and details about your mental space. Speech logs will automatically be transcribed.
                </p>
              </div>

              <form onSubmit={handleSubmitJournal} className="space-y-5">
                
                {/* Exam and Study stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Exam Target</label>
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                      className="w-full h-10 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none transition focus:border-indigo-500/50 focus:bg-white/10"
                    >
                      <option value="JEE">JEE (Engineering)</option>
                      <option value="NEET">NEET (Medical)</option>
                      <option value="UPSC">UPSC (Civil Services)</option>
                      <option value="Boards">Board Exams</option>
                      <option value="Other">Other Exams</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                      Study Hours Today: <span className="text-indigo-400 font-bold">{studyHours} hrs</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="18"
                      step="0.5"
                      value={studyHours}
                      onChange={(e) => setStudyHours(parseFloat(e.target.value))}
                      className="w-full h-2 rounded-lg bg-white/10 appearance-none cursor-pointer accent-indigo-600 mt-4"
                    />
                  </div>

                </div>

                {/* Mood Score */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-semibold text-slate-400">
                      Overall Mood Rating: <span className="text-emerald-400 font-bold">{moodRating}/10</span>
                    </label>
                    <span className="text-sm">
                      {moodRating <= 3 ? "😞 Drained" : moodRating <= 7 ? "😐 Okay" : "😊 Energized"}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={moodRating}
                    onChange={(e) => setMoodRating(parseInt(e.target.value))}
                    className="w-full h-2 rounded-lg bg-white/10 appearance-none cursor-pointer accent-emerald-500 mt-3"
                  />
                </div>

                {/* Text Area Entry */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Text Journal Entry</label>
                  <textarea
                    rows={5}
                    placeholder="How was your prep today? What topics did you study? Any anxiety or confidence triggers you noticed?"
                    value={textJournal}
                    onChange={(e) => setTextJournal(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/5 p-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500/50 focus:bg-white/10"
                  />
                </div>

                {/* Voice Recorder Component */}
                <AudioRecorder onAudioRecorded={setRecordedAudio} />

                {/* Submit button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submittingJournal}
                    className="w-full h-11 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-500 disabled:bg-indigo-600/50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                  >
                    {submittingJournal ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        AI Analysis Running (Whisper + Gemini)...
                      </>
                    ) : submitSuccess ? (
                      <>
                        <CheckCircle className="h-5 w-5 text-emerald-400" /> Logged Successfully!
                      </>
                    ) : (
                      <>
                        Submit & Analyze Journal
                      </>
                    )}
                  </button>
                </div>

              </form>

            </div>
          </div>
        )}

        {/* 3. AI COMPANION CHAT VIEW */}
        {currentTab === "chat" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            
            {/* Outbound Voice Call Panel */}
            <div className="glass-panel p-6 flex flex-col justify-between h-fit lg:h-[600px] border border-white/10 bg-gradient-to-b from-[#16122c]/20 to-transparent">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-bold text-white">Voice Call Coaching</h3>
                    <p className="text-[10px] text-emerald-400 font-medium">Live phone connection</p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-400">
                  Talk directly with **Alex (AI Mentor)** who will help on your Track your stress, log journal patterns, and balance your mind. You are studying for a competitive marathon, prioritize your well-being.
                </p>
                <p className="text-[11px] leading-relaxed text-emerald-400/90 mt-2 font-medium">
                  Note: Since this hackathon uses Twilio, only the developer's verified number (+916360824751) will initiate a call.
                </p>

                <form onSubmit={handleInitiateCall} className="space-y-3 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Verified Phone Number
                    </label>
                    <input
                      type="text"
                      placeholder="+91 98765 43210"
                      value={phoneNumber}
                      onChange={(e) => changePhoneNumber(e.target.value)}
                      className="w-full h-10 rounded-xl border border-white/10 bg-white/5 px-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500/50 focus:bg-white/10"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={callLoading}
                    className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 transition-all font-semibold text-xs text-white flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/10"
                  >
                    {callLoading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Initiating...
                      </>
                    ) : (
                      <>
                        📞 Call My Phone
                      </>
                    )}
                  </button>
                </form>

                {/* Call feedback message */}
                {callStatus && (
                  <div className={`text-xs rounded-xl p-3 border leading-relaxed ${
                    callStatus === "success"
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                      : callStatus === "simulated"
                      ? "bg-amber-500/10 border-amber-500/20 text-amber-300"
                      : "bg-rose-500/10 border-rose-500/20 text-rose-300"
                  }`}>
                    <p className="font-semibold capitalize flex items-center gap-1 mb-0.5">
                      {callStatus === "success" && "✓ Call Placed"}
                      {callStatus === "simulated" && "⚠ Simulation Sandbox"}
                      {callStatus === "error" && "✗ Connection Error"}
                    </p>
                    <p className="text-[10px] opacity-90">{callMessage}</p>
                  </div>
                )}
              </div>

              {/* Free account tips */}
              <div className="rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-3 mt-4 text-[10px] text-slate-400 leading-relaxed">
                <span className="font-bold text-indigo-300 block mb-0.5">Trial Account Guide:</span>
                1. Ensure number is added to **Verified Caller IDs** in Twilio (only +916360824751 is verified for this hackathon).
                <br />
                2. Answer call and press **any key** on dial pad to bridge the AI stream.
              </div>
            </div>

            {/* Chat Messages Panel (2/3 width on desktop) */}
            <div className="glass-panel lg:col-span-2 flex flex-col h-[600px] overflow-hidden">
              
              {/* Header */}
              <div className="border-b border-white/5 bg-white/5 p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/10 text-violet-400">
                  <Brain className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-white">MindPulse Wellness Companion</h3>
                  <p className="text-[10px] text-slate-400">Empathetic motivation & relaxation assistance</p>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg, idx) => (
                  <div 
                    key={idx}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div 
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                        msg.role === "user" 
                          ? "bg-indigo-600 text-white rounded-tr-none" 
                          : "bg-white/5 border border-white/5 text-slate-100 rounded-tl-none leading-relaxed"
                      }`}
                    >
                      {msg.role === "user" ? msg.content : renderMessageContent(msg.content)}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white/5 border border-white/5 rounded-2xl rounded-tl-none px-4 py-2.5 text-sm text-slate-400 flex items-center gap-1.5">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:0.2s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:0.4s]" />
                      Companion is typing...
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input Input bar */}
              <form onSubmit={handleChatSubmit} className="border-t border-white/5 bg-white/5 p-4 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Need study focus advice or feeling stressed? Ask me anything..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 h-10 rounded-xl border border-white/10 bg-white/10 px-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500/50 focus:bg-white/15"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || chatLoading}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 transition-colors disabled:bg-indigo-600/50"
                >
                  <Send className="h-4 w-4 fill-current" />
                </button>
              </form>

            </div>
          </div>
        )}

        {/* 4. WELLNESS PLAN VIEW */}
        {currentTab === "wellness" && (
          <div className="space-y-6">
            
            {/* Action Banner */}
            <div className="glass-panel p-6 flex flex-col md:flex-row items-center justify-between gap-4 bg-gradient-to-r from-[#0d161d]/40 via-background to-background border border-white/5">
              <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <BookOpen className="h-6 w-6 text-emerald-400" /> Smart Wellness Scheduler
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-xl">
                  Generate customized schedules and break cycles using your recent study metrics and stress markers.
                </p>
              </div>
              <button
                onClick={handleGenerateWellness}
                disabled={generatingPlan}
                className="rounded-xl bg-emerald-600 px-5 py-3 text-xs font-semibold text-white hover:bg-emerald-500 transition-all flex items-center gap-1.5 shrink-0 disabled:bg-emerald-600/50"
              >
                {generatingPlan ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Generating Custom Plan...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Generate Wellness Plan
                  </>
                )}
              </button>
            </div>

            {/* Generated Plan Cards */}
            {wellnessPlan ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Schedules */}
                <div className="space-y-6">
                  
                  {/* Study Schedule */}
                  <div className="glass-panel p-6">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-3">
                      📚 Study block schedule
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {wellnessPlan.study_schedule}
                    </p>
                  </div>

                  {/* Break Schedule */}
                  <div className="glass-panel p-6">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-3">
                      ☕ Rest & Break intervals
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {wellnessPlan.break_schedule}
                    </p>
                  </div>

                  {/* Sleep hygiene plan */}
                  <div className="glass-panel p-6">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5 mb-3">
                      🌙 Sleep Hygiene advice
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {wellnessPlan.sleep_plan}
                    </p>
                  </div>

                </div>

                {/* Breathing & Deep relaxation */}
                <div className="space-y-6">
                  
                  {/* Guided breathing bubble widget */}
                  <BreathingExercise />

                  {/* Specific breathing method details */}
                  <div className="glass-panel p-6">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-3">
                      💨 Personalized Breathing Guide
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed italic">
                      "{wellnessPlan.breathing_exercise}"
                    </p>
                  </div>

                </div>

              </div>
            ) : (
              <div className="text-center py-16 border border-white/5 rounded-2xl bg-white/5">
                <Sparkles className="h-10 w-10 text-emerald-500/40 mx-auto animate-pulse mb-3" />
                <p className="text-sm text-slate-400 max-w-sm mx-auto">
                  Click the button above to generate a custom-tailored wellness schedule and cognitive coaching guidelines.
                </p>
              </div>
            )}

          </div>
        )}

      </main>

      {/* Emergency Crisis Detection Modal */}
      <CrisisModal 
        isOpen={crisisOpen} 
        onClose={() => setCrisisOpen(false)} 
        calmingResponse={crisisCalming}
        resources={crisisResources}
      />
    </div>
  );
}
