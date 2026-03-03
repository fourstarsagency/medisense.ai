import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Info, Clock, Pill, ChevronDown, ChevronUp, Loader2, FileText, ArrowUpDown, ArrowUpAZ, ArrowDownAZ } from "lucide-react";
import { getMedicationList } from "../services/geminiService";

interface Medication {
  primaryBrandName: string;
  otherBrandNames: string[];
  genericName: string;
  price: string;
  currency: string;
  description: string;
  fullDetails: string;
  ingredients: string[];
  usage: string;
  timing: string;
  source?: "official" | "estimated";
}

export const Pharmacy: React.FC = () => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const fetchMeds = async (query: string = "common") => {
    setLoading(true);
    const data = await getMedicationList(query);
    setMedications(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchMeds();
  }, []);

  useEffect(() => {
    if (searchQuery.length > 1) {
      const filtered = medications
        .filter(m => 
          m.primaryBrandName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.genericName.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .map(m => m.primaryBrandName)
        .slice(0, 5);
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [searchQuery, medications]);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      fetchMeds(searchQuery);
      setShowSuggestions(false);
    }
  };

  const filteredMeds = [...medications]
    .filter(med => 
      med.primaryBrandName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.genericName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.otherBrandNames.some(b => b.toLowerCase().includes(searchQuery.toLowerCase())) ||
      med.usage.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      const comparison = a.primaryBrandName.localeCompare(b.primaryBrandName);
      return sortOrder === "asc" ? comparison : -comparison;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-end gap-4">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button 
            onClick={() => setSortOrder(prev => prev === "asc" ? "desc" : "asc")}
            className="px-4 py-2 bg-white/5 border border-white/10 text-slate-300 text-sm font-medium rounded-xl hover:bg-white/10 transition-all flex items-center gap-2"
            title={`Sort ${sortOrder === "asc" ? "Z-A" : "A-Z"}`}
          >
            {sortOrder === "asc" ? <ArrowUpAZ className="w-4 h-4 text-emerald-500" /> : <ArrowDownAZ className="w-4 h-4 text-emerald-500" />}
            <span className="hidden sm:inline">Sort {sortOrder === "asc" ? "A-Z" : "Z-A"}</span>
          </button>
          
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search brand or generic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              onFocus={() => searchQuery.length > 1 && setShowSuggestions(true)}
              className="pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm text-white w-full"
            />
            
            {/* Suggestions Dropdown */}
            <AnimatePresence>
              {showSuggestions && suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute z-50 left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden"
                >
                  {suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setSearchQuery(suggestion);
                        setShowSuggestions(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-emerald-500 hover:text-black transition-colors border-b border-white/5 last:border-0"
                    >
                      {suggestion}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button 
            onClick={handleSearch}
            disabled={loading || !searchQuery.trim()}
            className="px-4 py-2 bg-emerald-500 text-black text-sm font-bold rounded-xl hover:bg-emerald-400 transition-colors glow-green disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
          <p className="text-slate-400 text-sm animate-pulse">Consulting AI medical database...</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2">
          {filteredMeds.length > 0 ? (
            filteredMeds.map((med, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ 
                opacity: 1, 
                x: 0,
                scale: expandedId === i ? 1.02 : 1,
              }}
              transition={{ 
                delay: i * 0.03,
                scale: { duration: 0.2 }
              }}
              className={`glass-card rounded-xl overflow-hidden border-white/5 hover:border-emerald-500/30 transition-all ${expandedId === i ? 'ring-2 ring-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)] z-10' : ''}`}
            >
              <div 
                className={`flex items-center justify-between cursor-pointer group transition-all ${expandedId === i ? 'p-6' : 'p-3'}`}
                onClick={() => setExpandedId(expandedId === i ? null : i)}
              >
                <div className="flex items-center gap-4">
                  <div className={`rounded-lg flex items-center justify-center transition-all ${expandedId === i ? 'w-12 h-12 bg-emerald-500 text-black' : 'w-8 h-8 bg-white/5 text-emerald-400 group-hover:bg-emerald-500/20'}`}>
                    <Pill className={expandedId === i ? "w-6 h-6" : "w-4 h-4"} />
                  </div>
                  <div>
                    <h3 className={`font-display font-medium text-white tracking-tight transition-all ${expandedId === i ? 'text-3xl' : 'text-lg group-hover:text-emerald-400'}`}>
                      {med.primaryBrandName} <span className="text-emerald-500 italic text-xs">2026</span>
                    </h3>
                    <p className={`text-slate-500 font-medium uppercase tracking-wider transition-all ${expandedId === i ? 'text-xs mt-1' : 'text-[10px]'}`}>{med.genericName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                      <div className="flex flex-col items-end">
                        <span className="text-[8px] font-black bg-emerald-500 text-black px-1.5 py-0.5 rounded uppercase tracking-tighter mb-1">
                          Official MOPH
                        </span>
                        <p className={`text-emerald-400 font-mono transition-all ${expandedId === i ? 'text-2xl font-black' : 'text-base font-bold'}`}>
                          {Number(med.price).toLocaleString()}
                        </p>
                        <p className={`text-emerald-500/50 uppercase font-bold tracking-tighter transition-all ${expandedId === i ? 'text-[10px]' : 'text-[8px]'}`}>
                          {med.currency}
                        </p>
                      </div>
                  </div>
                  <button className="p-1.5 text-slate-500 hover:text-white transition-colors">
                    {expandedId === i ? <ChevronUp className="w-6 h-6" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {expandedId === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-8 pt-2 border-t border-white/5 space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                        {/* Brand Section */}
                        <div className="md:col-span-4 space-y-6">
                          <div>
                            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Other Brand Names</h4>
                            <div className="flex flex-wrap gap-2">
                              {med.otherBrandNames.length > 0 ? (
                                med.otherBrandNames.map((brand, idx) => (
                                  <span key={idx} className="px-3 py-1 bg-white/5 text-slate-300 text-sm rounded-lg border border-white/10">
                                    {brand}
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-500 text-xs italic">No other common brands linked</span>
                              )}
                            </div>
                          </div>
                          <div className="p-4 bg-white/5 rounded-2xl border border-white/5 shadow-inner">
                            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">Description</h4>
                            <p className="text-sm text-slate-400 leading-relaxed italic">{med.description}</p>
                          </div>
                        </div>

                        {/* Details Section */}
                        <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-8">
                          <div className="space-y-6">
                            <div>
                              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Usage & Purpose</h4>
                              <p className="text-sm text-slate-200 leading-relaxed">{med.usage}</p>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Timing & Dosage</h4>
                              <div className="flex items-start gap-3 text-sm text-slate-200 bg-emerald-500/10 p-4 rounded-2xl border border-emerald-500/20">
                                <Clock className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span>{med.timing}</span>
                              </div>
                            </div>
                          </div>
                          <div className="space-y-6">
                            <div>
                              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Medical Details</h4>
                              <p className="text-sm text-slate-200 leading-relaxed">{med.fullDetails}</p>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Active Ingredients</h4>
                              <div className="flex flex-wrap gap-2">
                                {med.ingredients.map((ing, idx) => (
                                  <span key={idx} className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 text-xs rounded-lg border border-emerald-500/30">
                                    {ing}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between pt-6 border-t border-white/5">
                        <div className="flex items-center gap-3 text-xs text-slate-500 italic">
                          <Info className="w-4 h-4" />
                          <span>AI-generated informational data. Not a substitute for professional medical advice.</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              </motion.div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-white/5 rounded-3xl border border-white/5">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
                <Info className="w-8 h-8 text-slate-500" />
              </div>
              <h3 className="text-white font-display font-medium text-2xl mb-2 tracking-tight">
                No Official MOPH Results <span className="text-emerald-500 italic text-sm">2026</span>
              </h3>
              <p className="text-slate-400 text-sm max-w-xs">
                We couldn't find official MOPH pricing for your search. Please try a different medication or generic name.
              </p>
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
};
