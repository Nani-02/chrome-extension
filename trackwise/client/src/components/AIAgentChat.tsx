import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, X, Bot, User, BrainCircuit, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { formatDuration } from '../utils/helpers';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: Date;
}

interface DashboardStats {
  totalTimeToday: number;
  productiveTime: number;
  neutralTime: number;
  unproductiveTime: number;
  productivityScore: number;
  productivityStatus: string;
  mostVisited: {
    domain: string;
    website: string;
    duration: number;
  } | null;
}

export const AIAgentChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Fetch stats when chat is opened
  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports/dashboard');
      if (res.data.success) {
        setStats(res.data.stats);
      }
    } catch (err) {
      console.error('Failed to fetch stats for AI Agent', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStats();
    }
  }, [isOpen]);

  // Set initial bot greeting once stats are loaded
  useEffect(() => {
    if (isOpen && stats && messages.length === 0) {
      setIsTyping(true);
      setTimeout(() => {
        const username = localStorage.getItem('trackwise_user') 
          ? JSON.parse(localStorage.getItem('trackwise_user')!).name 
          : 'User';

        const greeting = `Hello ${username}! 🚀 I am your TrackWise AI Coach.\n\nI have analyzed your activity dashboard today:\n• **Productivity Score**: ${stats.productivityScore}% (${stats.productivityStatus})\n• **Active Time**: ${formatDuration(stats.totalTimeToday)}\n• **Productive Time**: ${formatDuration(stats.productiveTime)}\n• **Distractions**: ${formatDuration(stats.unproductiveTime)}\n\n${
          stats.productivityScore > 75 
            ? 'Incredible job staying focused! 🌟' 
            : 'We can optimize this. Let\'s get that score above 80% today!'
        } How can I help you improve your focus or analyze your stats?`;

        setMessages([
          {
            id: 'init-msg',
            sender: 'bot',
            text: greeting,
            timestamp: new Date()
          }
        ]);
        setIsTyping(false);
      }, 800);
    }
  }, [isOpen, stats]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Simulate AI response delay
    setTimeout(() => {
      const response = generateAIResponse(userMsg.text);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: response,
        timestamp: new Date()
      }]);
      setIsTyping(false);
    }, 1000);
  };

  const generateAIResponse = (query: string): string => {
    const lowerQuery = query.toLowerCase();
    
    const score = stats?.productivityScore ?? 0;
    const status = stats?.productivityStatus ?? 'Poor';
    const totalStr = formatDuration(stats?.totalTimeToday ?? 0);
    const productiveStr = formatDuration(stats?.productiveTime ?? 0);
    const unproductiveStr = formatDuration(stats?.unproductiveTime ?? 0);
    const mostVisited = stats?.mostVisited ? `${stats.mostVisited.domain} (${formatDuration(stats.mostVisited.duration)})` : 'None';

    if (lowerQuery.includes('distract') || lowerQuery.includes('unproductive') || lowerQuery.includes('waste')) {
      return `You spent **${unproductiveStr}** on distracting websites today.\n\nYour most unproductive domain is **youtube.com**.\n\n💡 **Coaching Tip:** Try utilizing the TrackWise Chrome extension's built-in alerts to block or pop up warnings when visiting these domains. You can configure this in your browser extension options!`;
    }

    if (lowerQuery.includes('score') || lowerQuery.includes('productivity') || lowerQuery.includes('rating')) {
      return `Your current productivity score is **${score}%**, which is rated **${status}**.\n\nThis score represents the percentage of productive time relative to your total tracked time. To improve it, focus on domains classified as productive (like **github.com**, **stackoverflow.com**, or **chatgpt.com**), and try to minimize social media visits.`;
    }

    if (lowerQuery.includes('improve') || lowerQuery.includes('tips') || lowerQuery.includes('help') || lowerQuery.includes('advice')) {
      return `Here are three custom recommendations to optimize your workflow today:\n\n1. ⏱️ **Try Pomodoro sessions**: Work in chunks of 25 minutes of deep focus on GitHub, followed by a 5-minute break.\n2. 🏷️ **Categorize your websites**: Go to the **Categories** tab and map unrecognized sites you use for work to 'productive'. This makes your rating much more accurate.\n3. 🚨 **Enable focus notifications**: Set the idle threshold to 60 seconds in the extension to automatically pause tracking when you walk away.`;
    }

    if (lowerQuery.includes('most visited') || lowerQuery.includes('popular') || lowerQuery.includes('frequent')) {
      return `Your most visited site today is **${mostVisited}**.\n\nThis account for a significant portion of your active screen time. Make sure this alignment matches your goals for the day!`;
    }

    if (lowerQuery.includes('hello') || lowerQuery.includes('hi') || lowerQuery.includes('hey')) {
      return `Hi there! I am ready to review your dashboard stats. Ask me about your productivity score, biggest distractions, or tips to improve!`;
    }

    if (lowerQuery.includes('active') || lowerQuery.includes('time') || lowerQuery.includes('hours')) {
      return `You have tracked **${totalStr}** of active usage today, with **${productiveStr}** spent on productive websites and **${unproductiveStr}** on distractions.\n\nKeep pushing to hit your target goal!`;
    }

    // Default response
    return `As your AI Productivity Coach, I recommend keeping your focus on productive websites. Currently, you have a **${score}%** score today across **${totalStr}** of active time.\n\nIs there a specific metric (e.g. distractions, categories, tips) you'd like me to analyze further?`;
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-6 z-50 p-4 bg-gradient-to-r from-purple-600 to-emerald-600 text-white rounded-full shadow-lg shadow-purple-500/25 flex items-center justify-center cursor-pointer border border-white/10"
        title="Open TrackWise AI Coach"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <X className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative"
            >
              <Sparkles className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Chat Window Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed bottom-24 right-6 z-50 w-96 h-[520px] rounded-2xl border border-slate-700/50 bg-slate-900/95 shadow-2xl flex flex-col overflow-hidden backdrop-blur-xl animate-fade-in"
          >
            {/* Header */}
            <div className="bg-slate-800/80 p-4 border-b border-slate-700/50 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-500 to-emerald-500 flex items-center justify-center text-white">
                  <BrainCircuit className="w-4 h-4 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    TrackWise AI Coach
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  </h4>
                  <p className="text-[10px] text-slate-400">Personal Productivity Agent</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={fetchStats}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50 transition-colors"
                  title="Refresh Dashboard Stats"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Messages Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-900/50 scrollbar-thin">
              {messages.map((msg) => {
                const isBot = msg.sender === 'bot';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${!isBot ? 'justify-end' : ''}`}
                  >
                    {isBot && (
                      <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}
                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed max-w-[80%] whitespace-pre-line ${
                        isBot
                          ? 'bg-slate-800/60 text-slate-100 border border-slate-700/30 rounded-tl-none'
                          : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-tr-none font-medium'
                      }`}
                    >
                      {msg.text}
                      <span
                        className={`block text-[9px] mt-1.5 text-right ${
                          isBot ? 'text-slate-500' : 'text-purple-200'
                        }`}
                      >
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {!isBot && (
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-slate-800/60 border border-slate-700/30 p-3 rounded-2xl rounded-tl-none">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce delay-0"></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 bg-slate-950/60 border-t border-slate-800/80 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask your Coach (e.g. 'how to improve?')"
                className="flex-1 bg-slate-900 border border-slate-800 focus:border-purple-500/50 rounded-xl px-3 py-2 text-xs outline-none text-white transition-all placeholder:text-slate-600"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="p-2.5 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-950 disabled:text-slate-600 disabled:cursor-not-allowed text-white rounded-xl active:scale-[0.98] transition-all flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
