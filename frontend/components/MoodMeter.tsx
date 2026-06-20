"use client";

import React from "react";

interface MoodMeterProps {
  score: number; // 0 to 100
}

export default function MoodMeter({ score }: MoodMeterProps) {
  // SVG drawing params
  const radius = 50;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  // Determine indicator color based on burnout levels
  const getColor = (val: number) => {
    if (val < 40) return "stroke-emerald-500 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]";
    if (val < 70) return "stroke-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]";
    return "stroke-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]";
  };

  const getTextColor = (val: number) => {
    if (val < 40) return "text-emerald-400";
    if (val < 70) return "text-amber-400";
    return "text-rose-400";
  };

  const getStatusText = (val: number) => {
    if (val < 40) return "Safe Level";
    if (val < 70) return "Moderate Fatigue";
    return "High Burnout Risk";
  };

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative flex items-center justify-center">
        {/* SVG Circle Track */}
        <svg className="h-32 w-32 transform -rotate-90">
          <circle
            cx="64"
            cy="64"
            r={radius}
            className="stroke-slate-800"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            className={`transition-all duration-500 ease-out ${getColor(score)}`}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        {/* Central Text */}
        <div className="absolute flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold tracking-tight ${getTextColor(score)}`}>
            {score}%
          </span>
          <span className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">
            Burnout
          </span>
        </div>
      </div>

      <div className="mt-4 text-center">
        <h4 className="text-sm font-semibold text-slate-200">{getStatusText(score)}</h4>
        <p className="text-xs text-slate-400 mt-1 max-w-[200px]">
          {score < 40 
            ? "Your mental fatigue is controlled. Continue resting between sessions." 
            : score < 70 
            ? "Pacing is slipping. We recommend shortening study lengths."
            : "Caution: Stress cycles are peaking. Take a mandatory rest break immediately."}
        </p>
      </div>
    </div>
  );
}
