"use client";

import React, { useState, useEffect } from "react";
import { Activity, User, Moon, LogIn } from "lucide-react";

interface NavbarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  studentName: string;
  setStudentName: (name: string) => void;
}

export default function Navbar({ currentTab, setTab, studentName, setStudentName }: NavbarProps) {
  const [nameInput, setNameInput] = useState(studentName);

  useEffect(() => {
    setNameInput(studentName);
  }, [studentName]);

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) {
      setStudentName(nameInput.trim());
    }
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "journal", label: "Journal Entry" },
    { id: "chat", label: "AI Companion" },
    { id: "wellness", label: "Wellness Plan" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setTab("dashboard")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-500 to-accent-violet text-white">
            <Activity className="h-5 w-5" />
          </div>
          <span className="font-heading text-xl font-bold tracking-tight text-white">
            Mind<span className="bg-gradient-to-r from-indigo-400 to-accent-teal bg-clip-text text-transparent">Pulse</span>
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                currentTab === item.id
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Student Selection */}
        <div className="flex items-center gap-4">
          <form onSubmit={handleNameSubmit} className="flex items-center gap-2">
            <div className="relative flex items-center">
              <User className="absolute left-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Enter Student Name..."
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="h-9 w-40 sm:w-48 rounded-lg border border-white/10 bg-white/5 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition-all duration-200 focus:border-indigo-500/50 focus:bg-white/10 focus:ring-1 focus:ring-indigo-500/50"
              />
            </div>
            <button
              type="submit"
              className="flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Set</span>
            </button>
          </form>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="flex md:hidden justify-around border-t border-white/5 py-2 px-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`flex-1 py-1 text-center text-xs font-medium rounded-md transition-all ${
              currentTab === item.id
                ? "bg-white/5 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}
