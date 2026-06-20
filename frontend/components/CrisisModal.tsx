"use client";

import React from "react";
import { AlertOctagon, Phone, Heart, X, Shield } from "lucide-react";

interface CrisisModalProps {
  isOpen: boolean;
  onClose: () => void;
  calmingResponse?: string;
  resources?: string[];
}

export default function CrisisModal({ isOpen, onClose, calmingResponse, resources }: CrisisModalProps) {
  if (!isOpen) return null;

  const defaultCalming = "Please pause, take a deep breath. You are carrying a lot, but you don't have to carry it all alone. Your life and your peace are far more important than any exam or score. There are people who want to listen and help you through this moment.";
  const defaultResources = [
    "Tele-MANAS (Govt of India Helpline): 14416 or 1800-891-4416 (24/7 Free)",
    "KIRAN Support Helpline: 1800-599-0019 (24/7)",
    "AASRA Suicide Prevention: +91-9820466726",
    "Vandrevala Foundation: +91-9999666555"
  ];

  const actualCalming = calmingResponse || defaultCalming;
  const actualResources = resources && resources.length > 0 ? resources : defaultResources;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Background overlay */}
      <div 
        className="fixed inset-0 bg-black/85 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal Card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-rose-500/30 bg-[#0d0709] p-6 text-slate-100 shadow-2xl transition-all neon-glow-rose">
        
        {/* Glow Header */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-rose-500 via-pink-500 to-red-500" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex gap-4 items-start mt-2">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-white flex items-center gap-1.5">
              We care about your safety
            </h3>
            <p className="text-xs text-rose-400/80 font-medium">Please review these immediate resources</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-rose-950/20 border border-rose-900/30 p-4">
          <p className="text-sm italic leading-relaxed text-rose-200">
            "{actualCalming}"
          </p>
        </div>

        {/* Actionable Grounding Tip */}
        <div className="mt-4 flex gap-3 items-center rounded-xl bg-white/5 p-3.5 border border-white/5">
          <Shield className="h-5 w-5 text-indigo-400" />
          <div className="text-xs">
            <p className="font-semibold text-white">Quick Grounding Rule (5-4-3-2-1)</p>
            <p className="text-slate-400 mt-0.5">Name 5 things you can see, 4 things you can touch, and 3 things you can hear right now.</p>
          </div>
        </div>

        {/* Hotlines */}
        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Student & Wellness Helplines</p>
          <div className="flex flex-col gap-2">
            {actualResources.map((resource, index) => (
              <div 
                key={index}
                className="flex items-center gap-2.5 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-colors p-3"
              >
                <Phone className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-medium text-slate-200">{resource}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-500 transition-colors shadow-lg shadow-rose-600/20"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            I understand, take me back
          </button>
        </div>

      </div>
    </div>
  );
}
