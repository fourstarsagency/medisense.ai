import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Upload, FileText, Loader2, AlertCircle, CheckCircle2, X, Microscope, Send, Info, Plus, Search as SearchIcon } from "lucide-react";
import { analyzeLabResults } from "../services/geminiService";
import Markdown from "react-markdown";

const COMMON_LAB_TESTS = [
  "Glucose (Fasting)", "Hemoglobin A1c", "Creatinine", "BUN (Blood Urea Nitrogen)",
  "Sodium", "Potassium", "Chloride", "Calcium", "Total Protein", "Albumin",
  "Bilirubin (Total)", "ALP (Alkaline Phosphatase)", "AST (SGOT)", "ALT (SGPT)",
  "Total Cholesterol", "HDL Cholesterol", "LDL Cholesterol", "Triglycerides",
  "TSH (Thyroid Stimulating Hormone)", "Free T4", "Free T3",
  "WBC (White Blood Cell Count)", "RBC (Red Blood Cell Count)", "Hemoglobin", "Hematocrit", "Platelets",
  "MCV", "MCH", "MCHC", "RDW",
  "Vitamin D (25-Hydroxy)", "Vitamin B12", "Folate",
  "Iron", "Ferritin", "TIBC",
  "CRP (C-Reactive Protein)", "ESR (Sedimentation Rate)",
  "PSA (Prostate-Specific Antigen)",
  "Uric Acid", "Magnesium", "Phosphorus",
  "INR / PT", "aPTT",
  "Cortisol", "Testosterone (Total)", "Estradiol", "Progesterone"
].sort();

export const LabAnalyzer: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [manualText, setManualText] = useState("");
  const [testSearch, setTestSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type.startsWith("image/")) {
        setFile(selectedFile);
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result as string);
        };
        reader.readAsDataURL(selectedFile);
        setError(null);
      } else {
        setError("Please upload an image file (JPEG, PNG).");
      }
    }
  };

  const handleAnalyze = async () => {
    if (!preview && !manualText.trim()) {
      setError("Please upload a document or enter results manually.");
      return;
    }

    setLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      const result = await analyzeLabResults({
        text: manualText || undefined,
        image: preview || undefined,
      });
      setAnalysis(result);
    } catch (err) {
      setError("Failed to analyze results. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setFile(null);
    setPreview(null);
    setManualText("");
    setTestSearch("");
    setAnalysis(null);
    setError(null);
  };

  const addTest = (testName: string) => {
    const entry = `${testName}: \n`;
    setManualText(prev => prev ? `${prev}\n${entry}` : entry);
    setTestSearch("");
  };

  const filteredTests = COMMON_LAB_TESTS.filter(t => 
    t.toLowerCase().includes(testSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 border-white/10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center">
            <Microscope className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-2xl font-display font-medium text-white tracking-tight">
              Lab Test Analyzer <span className="text-emerald-500 italic text-sm">2026</span>
            </h2>
            <p className="text-sm text-slate-400">Upload reports or enter results manually for AI analysis</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Upload Section */}
          <div className="space-y-4">
            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-widest">
              Scan or Upload Document
            </label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`relative h-48 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${
                preview ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10 hover:border-emerald-500/30 hover:bg-white/5'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*"
              />
              
              {preview ? (
                <div className="relative w-full h-full p-2">
                  <img src={preview} alt="Preview" className="w-full h-full object-contain rounded-lg" />
                  <button 
                    onClick={(e) => { e.stopPropagation(); setPreview(null); setFile(null); }}
                    className="absolute top-4 right-4 p-1 bg-black/50 text-white rounded-full hover:bg-black"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-slate-500 mb-2" />
                  <p className="text-sm text-slate-400">Click to upload or drag & drop</p>
                  <p className="text-[10px] text-slate-600 mt-1">Supports JPG, PNG</p>
                </>
              )}
            </div>
          </div>

          {/* Manual Entry Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-emerald-400 uppercase tracking-widest">
                Manual Entry
              </label>
              <div className="relative w-48">
                <div className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500">
                  <SearchIcon className="w-3 h-3" />
                </div>
                <input
                  type="text"
                  placeholder="Quick add test..."
                  value={testSearch}
                  onChange={(e) => setTestSearch(e.target.value)}
                  className="w-full pl-7 pr-2 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] text-white focus:outline-none focus:border-emerald-500/50"
                />
                {testSearch && (
                  <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-[#1a1a1a] border border-white/10 rounded-lg shadow-2xl max-h-48 overflow-y-auto">
                    {filteredTests.length > 0 ? (
                      filteredTests.map(test => (
                        <button
                          key={test}
                          onClick={() => addTest(test)}
                          className="w-full text-left px-3 py-2 text-[10px] text-slate-300 hover:bg-emerald-500 hover:text-black transition-colors flex items-center justify-between group"
                        >
                          {test}
                          <Plus className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-[10px] text-slate-500 italic">No tests found</div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Select tests from the list above or type manually:&#10;Glucose: 110&#10;Hemoglobin: 14.2..."
              className="w-full h-48 bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all resize-none font-mono"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 mt-8">
          <button
            onClick={handleAnalyze}
            disabled={loading || (!preview && !manualText.trim())}
            className="flex-1 py-3 bg-emerald-500 text-black font-bold rounded-xl hover:bg-emerald-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed glow-green"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Analyzing Results...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Start AI Analysis
              </>
            )}
          </button>
          <button
            onClick={clearAll}
            className="px-6 py-3 bg-white/5 text-slate-300 font-medium rounded-xl hover:bg-white/10 transition-all"
          >
            Clear
          </button>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {error}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {analysis && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card rounded-2xl p-8 border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.1)]"
          >
            <div className="flex items-center gap-3 mb-6 pb-6 border-b border-white/5">
              <div className="w-10 h-10 bg-emerald-500 text-black rounded-xl flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-display font-medium text-white tracking-tight">
                  AI Analysis Report <span className="text-emerald-500 italic text-sm">2026</span>
                </h3>
                <p className="text-xs text-emerald-400 font-medium uppercase tracking-widest">Generated by MediSense AI</p>
              </div>
            </div>

            <div className="markdown-body prose prose-invert max-w-none">
              <Markdown>{analysis}</Markdown>
            </div>

            <div className="mt-8 p-4 bg-white/5 rounded-xl border border-white/5 flex items-start gap-3">
              <Info className="w-5 h-5 text-slate-500 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-slate-500 italic leading-relaxed">
                This analysis is provided for informational purposes only using artificial intelligence. 
                It is not a medical diagnosis or a substitute for professional clinical advice. 
                Always share these results with your doctor for proper interpretation.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
