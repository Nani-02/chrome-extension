import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Sliders, Save, CheckCircle, ShieldAlert } from 'lucide-react';

const Options: React.FC = () => {
  const [idleInterval, setIdleInterval] = useState<number>(60);
  const [dailyUnproductiveLimit, setDailyUnproductiveLimit] = useState<number>(60);
  const [breakReminderInterval, setBreakReminderInterval] = useState<number>(60);
  const [customUnproductiveDomains, setCustomUnproductiveDomains] = useState<string>('');
  
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    // Fetch options from chrome storage
    chrome.storage.local.get([
      'idleInterval', 
      'dailyUnproductiveLimit', 
      'breakReminderInterval',
      'customUnproductiveDomains'
    ], (res) => {
      if (res.idleInterval) setIdleInterval(res.idleInterval);
      if (res.dailyUnproductiveLimit) setDailyUnproductiveLimit(res.dailyUnproductiveLimit);
      if (res.breakReminderInterval) setBreakReminderInterval(res.breakReminderInterval);
      if (res.customUnproductiveDomains) {
        setCustomUnproductiveDomains(res.customUnproductiveDomains.join(', '));
      } else {
        setCustomUnproductiveDomains('facebook.com, instagram.com, youtube.com, reddit.com');
      }
    });
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setErrorMsg('');

    if (idleInterval < 15 || idleInterval > 3600) {
      setErrorMsg('Idle detection interval must be between 15 seconds and 3600 seconds.');
      return;
    }

    const domainList = customUnproductiveDomains
      .split(',')
      .map(d => d.trim().toLowerCase())
      .filter(d => d.length > 0);

    // Save configuration settings
    chrome.storage.local.set({
      idleInterval,
      dailyUnproductiveLimit,
      breakReminderInterval,
      customUnproductiveDomains: domainList
    }, () => {
      // Re-configure extension state
      chrome.idle.setDetectionInterval(idleInterval);
      
      // Recreate break alarm if modified
      chrome.alarms.clear('trackwise-break-alarm', () => {
        chrome.alarms.create('trackwise-break-alarm', { periodInMinutes: breakReminderInterval });
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    });
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-6">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
          <Sliders className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">TrackWise Extension Options</h1>
          <p className="text-slate-400 text-sm mt-0.5">Customize tracking behaviors, timers, and local browser warnings.</p>
        </div>
      </div>

      {saved && (
        <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-sm flex items-center gap-3">
          <CheckCircle className="w-5 h-5" />
          <span>Options saved successfully! Your browser configurations have been updated.</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-sm flex items-center gap-3">
          <ShieldAlert className="w-5 h-5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 bg-slate-900/40 border border-slate-800 p-8 rounded-2xl backdrop-blur-md">
        <h3 className="text-lg font-bold text-white mb-4 border-b border-slate-800 pb-3">Tracking & Alert Rules</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Idle Timeout */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Idle Time Detection (Seconds)</label>
            <input
              type="number"
              min="15"
              max="3600"
              value={idleInterval}
              onChange={(e) => setIdleInterval(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl outline-none focus:border-purple-500 text-sm text-white"
            />
            <p className="text-slate-500 text-[10px] mt-1">Pauses tracking if browser activity ceases for this period. (Min: 15s)</p>
          </div>

          {/* Break Reminder Interval */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Break Reminder Interval (Minutes)</label>
            <input
              type="number"
              min="15"
              max="480"
              value={breakReminderInterval}
              onChange={(e) => setBreakReminderInterval(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl outline-none focus:border-purple-500 text-sm text-white"
            />
            <p className="text-slate-500 text-[10px] mt-1">Fires a browser notification to suggest taking a break at this frequency.</p>
          </div>

          {/* Daily Limit Warning */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Daily Unproductive Limit (Minutes)</label>
            <input
              type="number"
              min="5"
              max="1440"
              value={dailyUnproductiveLimit}
              onChange={(e) => setDailyUnproductiveLimit(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl outline-none focus:border-purple-500 text-sm text-white"
            />
            <p className="text-slate-500 text-[10px] mt-1">Warns if total unproductive browsing time exceeds this limit.</p>
          </div>

          {/* Custom Unproductive list */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Custom Unproductive Domains</label>
            <textarea
              rows={3}
              value={customUnproductiveDomains}
              onChange={(e) => setCustomUnproductiveDomains(e.target.value)}
              placeholder="e.g. facebook.com, instagram.com, x.com"
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl outline-none focus:border-purple-500 text-sm text-white font-mono"
            />
            <p className="text-slate-500 text-[10px] mt-1">Comma-separated list of domains that trigger instant productivity popups.</p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-purple-500/10"
          >
            <Save className="w-4 h-4" />
            Save Configurations
          </button>
        </div>
      </form>
    </div>
  );
};

// Render React App
const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <Options />
    </React.StrictMode>
  );
}
