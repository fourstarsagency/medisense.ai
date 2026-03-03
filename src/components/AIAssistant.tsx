import { motion, AnimatePresence } from "motion/react";
import { Send, User, Bot, Loader2, PlusCircle } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { getMedicalAdvice } from "../services/geminiService";
import Markdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export const AIAssistant: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hello! I'm MediSense AI. How can I assist you with your health concerns today?" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    const response = await getMedicalAdvice(userMessage);
    setMessages(prev => [...prev, { role: "assistant", content: response }]);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-[600px] glass-card rounded-2xl overflow-hidden border-white/10">
      <div className="p-4 border-b border-white/10 bg-emerald-500/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center glow-green">
            <Bot className="text-black w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-medium text-white tracking-tight">
              MediSense AI <span className="text-emerald-500 italic text-[10px]">2026</span>
            </h3>
            <p className="text-xs text-emerald-400 font-medium">Online • Medical Assistant</p>
          </div>
        </div>
        <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-emerald-400">
          <PlusCircle className="w-5 h-5" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[85%] flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center ${
                  msg.role === "user" ? "bg-white/10" : "bg-emerald-500/20"
                }`}>
                  {msg.role === "user" ? <User className="w-4 h-4 text-slate-400" /> : <Bot className="w-4 h-4 text-emerald-400" />}
                </div>
                <div className={`p-3 rounded-2xl text-sm ${
                  msg.role === "user" 
                    ? "bg-emerald-500 text-black font-medium rounded-tr-none glow-green" 
                    : "bg-white/5 text-slate-200 border border-white/5 rounded-tl-none"
                }`}>
                  <div className="markdown-body prose prose-invert prose-sm max-w-none">
                    <Markdown>{msg.content}</Markdown>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 p-3 rounded-2xl rounded-tl-none flex items-center gap-2 border border-white/5">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              <span className="text-xs text-slate-400">MediSense is thinking...</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-white/10 bg-black/40">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Describe your symptoms..."
            className="w-full pl-4 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm text-white placeholder:text-slate-500"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="absolute right-2 p-2 bg-emerald-500 text-black rounded-lg hover:bg-emerald-400 disabled:opacity-50 transition-colors glow-green"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-center text-slate-500 mt-2">
          MediSense AI provides information only. Always consult a doctor for medical emergencies.
        </p>
      </div>
    </div>
  );
};
