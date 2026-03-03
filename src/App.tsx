import React, { useState } from "react";
import { MedicalBackground } from "./components/MedicalBackground";
import { AIAssistant } from "./components/AIAssistant";
import { Pharmacy } from "./components/Pharmacy";
import { LabAnalyzer } from "./components/LabAnalyzer";
import { Pill, Microscope } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"pharmacy" | "lab">("pharmacy");

  return (
    <div className="min-h-screen relative">
      <MedicalBackground />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Main Content */}
          <div className="lg:col-span-7 space-y-8">
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <h1 className="text-4xl font-display font-medium text-white tracking-tight">
                  MediSense AI <span className="text-emerald-500 italic">2026</span>
                </h1>
                <p className="text-slate-400 mt-1">
                  Your intelligent companion for medications and lab analysis.
                </p>
              </div>
              
              <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                <button
                  onClick={() => setActiveTab("pharmacy")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                    activeTab === "pharmacy" 
                    ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/20" 
                    : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Pill className="w-4 h-4" />
                  Pharmacy
                </button>
                <button
                  onClick={() => setActiveTab("lab")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                    activeTab === "lab" 
                    ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/20" 
                    : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Microscope className="w-4 h-4" />
                  Lab Analyzer
                </button>
              </div>
            </header>
            
            {activeTab === "pharmacy" ? <Pharmacy /> : <LabAnalyzer />}
          </div>

          {/* Right Column: AI Assistant */}
          <div className="lg:col-span-5">
            <div className="sticky top-12">
              <AIAssistant />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 border-t border-white/10 bg-black/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-slate-500">
            © 2026 MediSense AI. All rights reserved. 
            <span className="mx-2">•</span>
            Privacy Policy
            <span className="mx-2">•</span>
            Terms of Service
          </p>
        </div>
      </footer>
    </div>
  );
}
