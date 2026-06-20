"use client";

import React, { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

interface DataPoint {
  date: string;
  stress_score: number;
  mood_rating: number;
  study_hours: number;
}

interface StressChartProps {
  data: DataPoint[];
}

export default function StressChart({ data }: StressChartProps) {
  const [mounted, setMounted] = useState(false);

  // Avoid SSR mismatch issues with Recharts
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-72 w-full animate-pulse rounded-xl bg-white/5" />;
  }

  if (data.length === 0) {
    return (
      <div className="flex h-72 w-full items-center justify-center rounded-xl bg-white/5 border border-white/5">
        <p className="text-sm text-slate-500">No wellness trend data available yet.</p>
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="stressGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
          <XAxis
            dataKey="date"
            stroke="rgba(255, 255, 255, 0.4)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="rgba(255, 255, 255, 0.4)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            domain={[0, 100]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1f2833",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "8px",
              color: "#fff",
            }}
            labelClassName="text-slate-400 font-bold text-xs"
            itemStyle={{ fontSize: "12px" }}
          />
          <Area
            name="Stress (1-100)"
            type="monotone"
            dataKey="stress_score"
            stroke="#8b5cf6"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#stressGrad)"
          />
          <Area
            name="Mood (1-10)"
            type="monotone"
            // Scale mood rating to match 100 max range for visual overlay
            dataKey={(d) => d.mood_rating * 10}
            stroke="#10b981"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#moodGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
