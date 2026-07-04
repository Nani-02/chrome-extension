import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Activity, ExternalLink } from 'lucide-react';

const API_BASE_URL = 'http://localhost:5001/api';

const Popup: React.FC = () => {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(true);

  // Live stats states
  const [activeSession, setActiveSession] = useState<{ domain: string; startTime: number } | null>(null);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [productivityScore, setProductivityScore] = useState<number>(0);
  const [timeProductive, setTimeProductive] = useState<number>(0);
  const [timeUnproductive, setTimeUnproductive] = useState<number>(0);

  useEffect(() => {
    // 1. Fetch token and tracking toggle from storage
    chrome.storage.local.get(['token', 'activeSession', 'trackingEnabled'], (res) => {
      setToken(res.token || null);
      setActiveSession(res.activeSession || null);
      setTrackingEnabled(res.trackingEnabled !== false);
      setLoading(false);

      if (res.token) {
        fetchTodayStats(res.token);
      }
    });

    // 2. Poll active session updates
    const interval = setInterval(() => {
      chrome.storage.local.get(['activeSession'], (res) => {
        setActiveSession(res.activeSession || null);
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const fetchTodayStats = async (authToken: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/daily`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setProductivityScore(data.summary.productivityScore);
        setTimeProductive(data.summary.productiveTime);
        setTimeUnproductive(data.summary.unproductiveTime);
      }
    } catch (e) {
      console.error('Error fetching today stats in popup', e);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      if (data.success) {
        chrome.storage.local.set({ token: data.token, user: data.user }, () => {
          setToken(data.token);
          fetchTodayStats(data.token);
        });
      } else {
        setLoginError(data.message || 'Login failed.');
      }
    } catch (err) {
      setLoginError('Could not reach backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    chrome.storage.local.remove(['token', 'user'], () => {
      setToken(null);
      setProductivityScore(0);
      setTimeProductive(0);
      setTimeUnproductive(0);
    });
  };

  const handleToggleTracking = () => {
    const nextVal = !trackingEnabled;
    chrome.storage.local.set({ trackingEnabled: nextVal }, () => {
      setTrackingEnabled(nextVal);
      if (!nextVal) {
        // Pause current session in background worker
        chrome.storage.local.set({ activeSession: null });
      }
    });
  };

  const openDashboard = () => {
    chrome.tabs.create({ url: 'http://localhost:3000/' });
  };

  const getLiveDuration = () => {
    if (!activeSession) return '0s';
    const elapsed = Math.round((Date.now() - activeSession.startTime) / 1000);
    if (elapsed < 0) return '0s';
    const m = Math.floor(elapsed / 60);
    const s = elapsed % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center bg-slate-950 min-h-[250px]">
        <Activity className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 bg-slate-950 text-white min-h-[300px]">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-1.5">
          <Activity className="w-5 h-5 text-purple-400" />
          <span className="font-extrabold text-sm tracking-tight text-white">TrackWise</span>
        </div>
        {token && (
          <button 
            onClick={handleLogout}
            className="text-[10px] text-slate-400 hover:text-rose-400 font-semibold"
          >
            Logout
          </button>
        )}
      </div>

      {/* Unauthenticated State */}
      {!token ? (
        <form onSubmit={handleLogin} className="space-y-3 py-2">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Login to Sync</h3>
          
          {loginError && (
            <div className="text-[10px] text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2 rounded">
              {loginError}
            </div>
          )}

          <div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded text-xs outline-none"
            />
          </div>
          <div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded text-xs outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-gradient-to-r from-purple-600 to-emerald-600 font-bold rounded text-xs text-white hover:opacity-90 transition-all flex justify-center"
          >
            Authenticate
          </button>
          
          <button 
            type="button" 
            onClick={openDashboard}
            className="w-full text-center text-[10px] text-slate-400 hover:text-slate-300 flex items-center justify-center gap-1 mt-2"
          >
            Open Web App <ExternalLink className="w-2.5 h-2.5" />
          </button>
        </form>
      ) : (
        /* Authenticated Tracking Panel */
        <div className="space-y-4">
          {/* Live site tracking alert */}
          <div className="glass-card p-3 rounded-xl border border-white/5 flex items-center justify-between">
            <div className="min-w-0 flex-1 pr-2">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Active website</span>
              <span className="text-xs font-bold text-white truncate block mt-0.5" title={activeSession?.domain || 'N/A'}>
                {activeSession ? activeSession.domain : 'No Active Website'}
              </span>
            </div>
            {activeSession && trackingEnabled ? (
              <div className="flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded-lg text-[10px] border border-emerald-500/20 font-bold font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                {getLiveDuration()}
              </div>
            ) : (
              <span className="text-[10px] text-slate-500 italic bg-slate-900 px-2 py-1 rounded-lg">Paused</span>
            )}
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-center">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Score</span>
              <span className="text-sm font-extrabold text-purple-400 block mt-0.5">{productivityScore}%</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-center">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Productive</span>
              <span className="text-xs font-extrabold text-emerald-400 block mt-0.5 truncate">
                {Math.round(timeProductive / 60)}m
              </span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-center">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Distract</span>
              <span className="text-xs font-extrabold text-rose-400 block mt-0.5 truncate">
                {Math.round(timeUnproductive / 60)}m
              </span>
            </div>
          </div>

          {/* Settings / Controls */}
          <div className="flex gap-2">
            <button
              onClick={handleToggleTracking}
              className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${
                trackingEnabled 
                  ? 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800' 
                  : 'bg-emerald-600/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
              }`}
            >
              {trackingEnabled ? 'Pause Tracking' : 'Resume Tracking'}
            </button>
            
            <button
              onClick={openDashboard}
              className="px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg flex items-center justify-center transition-colors"
              title="Open full analytics dashboard"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Render React App
const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <Popup />
    </React.StrictMode>
  );
}
