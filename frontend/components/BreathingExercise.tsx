"use client";

import React, { useState, useEffect, useRef } from "react";
import { Play, Square, Wind } from "lucide-react";

export default function BreathingExercise() {
  const [isActive, setIsActive] = useState(false);
  const [cyclePhase, setCyclePhase] = useState<"Inhale" | "Hold" | "Exhale">("Inhale");
  const [secondsLeft, setSecondsLeft] = useState(4);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive) {
      setSecondsLeft(4);
      setCyclePhase("Inhale");

      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            // Shift to next breathing phase
            setCyclePhase((currPhase) => {
              if (currPhase === "Inhale") return "Hold";
              if (currPhase === "Hold") return "Exhale";
              return "Inhale";
            });
            return 4; // Reset to 4 seconds for next phase
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive]);

  const toggleExercise = () => {
    setIsActive(!isActive);
  };

  const getPhaseColor = () => {
    if (cyclePhase === "Inhale") return "text-emerald-400";
    if (cyclePhase === "Hold") return "text-amber-400";
    return "text-indigo-400";
  };

  const getPhaseInstruction = () => {
    if (cyclePhase === "Inhale") return "Breathe in through your nose";
    if (cyclePhase === "Hold") return "Hold your breath calmly";
    return "Release breath slowly through your mouth";
  };

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/5 bg-white/5 p-6 text-center">
      <div className="flex items-center gap-2 mb-4">
        <Wind className="h-5 w-5 text-emerald-400" />
        <h3 className="font-heading text-lg font-bold text-white">4-4-4 Box Breathing</h3>
      </div>

      <p className="text-xs text-slate-400 max-w-sm mb-6">
        Use box breathing to instantly reset your nervous system, lower cortisol, and clear exam anxiety.
      </p>

      {/* Breathing Guide Bubble */}
      <div className="h-52 flex items-center justify-center">
        {isActive ? (
          <div className="breathing-bubble flex h-32 w-32 items-center justify-center rounded-full border border-emerald-500/30 text-white transition-all duration-300">
            <div className="flex flex-col items-center">
              <span className={`text-xl font-bold tracking-wide ${getPhaseColor()}`}>
                {cyclePhase}
              </span>
              <span className="text-xs font-semibold text-slate-300 mt-1">
                {secondsLeft}s
              </span>
            </div>
          </div>
        ) : (
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-white/5 border border-white/10 text-slate-500">
            <Wind className="h-10 w-10 animate-pulse-slow" />
          </div>
        )}
      </div>

      {isActive && (
        <div className="min-h-[40px] mt-2 mb-6">
          <p className="text-sm font-medium text-slate-200">{getPhaseInstruction()}</p>
        </div>
      )}

      <button
        onClick={toggleExercise}
        className={`flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold transition-all duration-200 ${
          isActive
            ? "bg-rose-600/20 text-rose-400 border border-rose-500/30 hover:bg-rose-600/30"
            : "bg-emerald-600 text-white hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-600/20"
        }`}
      >
        {isActive ? (
          <>
            <Square className="h-4 w-4 fill-current" /> Stop Session
          </>
        ) : (
          <>
            <Play className="h-4 w-4 fill-current" /> Start Breathing Guide
          </>
        )}
      </button>
    </div>
  );
}
