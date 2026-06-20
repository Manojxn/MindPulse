"use client";

import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Trash2, Play, Pause, Check } from "lucide-react";

interface AudioRecorderProps {
  onAudioRecorded: (blob: Blob | null) => void;
}

export default function AudioRecorder({ onAudioRecorded }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    audioChunksRef.current = [];
    setAudioUrl(null);
    setRecordingTime(0);
    onAudioRecorded(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        onAudioRecorded(audioBlob);
        
        // Stop all audio tracks from stream to release mic permissions
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      alert("Microphone access denied or unsupported by browser.");
      console.error("Audio recording failed:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const deleteRecording = () => {
    setAudioUrl(null);
    setRecordingTime(0);
    setIsPlaying(false);
    onAudioRecorded(null);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
  };

  const togglePlayback = () => {
    if (!audioUrl) return;
    
    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio(audioUrl);
      audioPlayerRef.current.onended = () => setIsPlaying(false);
    }

    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlaying(true);
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs < 10 ? "0" : ""}${remainingSecs}`;
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/5 bg-white/5 p-4 transition-all duration-300">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300">Voice Journal Entry (Optional)</span>
        {isRecording && (
          <span className="flex items-center gap-1.5 text-xs text-rose-400 font-semibold animate-pulse">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Recording {formatTime(recordingTime)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {!audioUrl ? (
          !isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
            >
              <Mic className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="voice-recording-pulse flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-500 transition-colors"
            >
              <Square className="h-4 w-4" />
            </button>
          )
        ) : (
          <div className="flex w-full items-center justify-between rounded-lg bg-white/5 border border-white/5 px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlayback}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Voice recorded
              </span>
            </div>
            <button
              type="button"
              onClick={deleteRecording}
              className="text-slate-400 hover:text-rose-400 p-1.5 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
        
        {!audioUrl && (
          <span className="text-xs text-slate-500">
            {isRecording ? "Tap square to complete recording" : "Record voice entry to analyze speech patterns"}
          </span>
        )}
      </div>
    </div>
  );
}
