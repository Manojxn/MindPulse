import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MindPulse | AI Student Mental Wellness Tracker",
  description: "AI-powered wellness tracker helping NEET, JEE, and UPSC aspirants manage study hours, stress, burnout, and emotional health with guides and companion bots.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen text-slate-100 bg-[#08090c]">
        {children}
      </body>
    </html>
  );
}
