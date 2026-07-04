import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { formatDuration, exportToCSV } from '../utils/helpers';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar
} from 'recharts';
import { 
  FileText, Download, Calendar, BarChart2, TrendingUp, Sparkles
} from 'lucide-react';

type ReportType = 'daily' | 'weekly' | 'monthly';

interface DailyReportBreakdown {
  _id: string;
  website: string;
  category: 'productive' | 'neutral' | 'unproductive';
  duration: number;
}

interface DailyData {
  date: string;
  summary: {
    totalTime: number;
    productiveTime: number;
    neutralTime: number;
    unproductiveTime: number;
    productivityScore: number;
    status: string;
  };
  breakdown: DailyReportBreakdown[];
}

interface TrendReportItem {
  date: string;
  productive: number;
  neutral: number;
  unproductive: number;
  total: number;
  score: number;
}

interface TrendData {
  range: { start: string; end: string };
  report: TrendReportItem[];
}

const Reports: React.FC = () => {
  const [reportType, setReportType] = useState<ReportType>('weekly');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [dailyData, setDailyData] = useState<DailyData | null>(null);
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      if (reportType === 'daily') {
        const res = await api.get(`/reports/daily?date=${date}`);
        if (res.data.success) {
          setDailyData(res.data);
          setTrendData(null);
        }
      } else {
        const res = await api.get(`/reports/${reportType}`);
        if (res.data.success) {
          setTrendData(res.data);
          setDailyData(null);
        }
      }
    } catch (error) {
      console.error('Error fetching reports', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, date]);

  const handleExportCSV = () => {
    if (reportType === 'daily' && dailyData) {
      const headers = ['Website/Domain', 'Category', 'Duration (seconds)', 'Duration (formatted)'];
      const rows = dailyData.breakdown.map(item => [
        item._id,
        item.category,
        item.duration,
        formatDuration(item.duration)
      ]);
      exportToCSV(`daily-report-${dailyData.date}`, headers, rows);
    } else if (trendData) {
      const headers = ['Date', 'Productive Duration (s)', 'Neutral Duration (s)', 'Unproductive Duration (s)', 'Total Duration (s)', 'Productivity Score (%)'];
      const rows = trendData.report.map(item => [
        item.date,
        item.productive,
        item.neutral,
        item.unproductive,
        item.total,
        item.score
      ]);
      exportToCSV(`${reportType}-report-${trendData.range.start}-to-${trendData.range.end}`, headers, rows);
    }
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-8 p-6 text-white print:bg-white print:text-black">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Reports & Export
          </h1>
          <p className="text-slate-400 text-sm mt-1">Generate granular productivity reports and export to PDF, CSV, and Excel.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 rounded-xl text-sm font-semibold transition-all duration-200"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Export CSV
          </button>
          <button
            onClick={handlePrintPDF}
            className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-semibold transition-all duration-200"
          >
            <FileText className="w-4 h-4" />
            Print / Export PDF
          </button>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex bg-slate-900/60 border border-slate-800 p-1 rounded-xl w-full sm:w-fit print:hidden">
        {(['daily', 'weekly', 'monthly'] as ReportType[]).map((type) => (
          <button
            key={type}
            onClick={() => setReportType(type)}
            className={`px-6 py-2.5 text-sm font-semibold capitalize rounded-lg transition-all duration-200 ${
              reportType === type
                ? 'bg-purple-600 text-white shadow-md shadow-purple-500/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {type} Report
          </button>
        ))}
      </div>

      {/* Date selector for daily report */}
      {reportType === 'daily' && (
        <div className="flex items-center gap-3 bg-slate-900/40 border border-slate-800/80 p-4 rounded-2xl w-full sm:w-fit print:hidden">
          <Calendar className="w-5 h-5 text-purple-400" />
          <span className="text-sm font-semibold text-slate-300">Select Date:</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 outline-none focus:border-purple-500 text-sm"
          />
        </div>
      )}

      {loading ? (
        <div className="h-96 flex items-center justify-center">
          <svg className="animate-spin h-10 w-10 text-purple-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Daily Report Layout */}
          {reportType === 'daily' && dailyData && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Daily Stats Summary */}
              <div className="glass-panel border-white/5 p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight text-purple-400 mb-2">Daily Summary</h3>
                  <p className="text-slate-400 text-xs font-mono">{dailyData.date}</p>
                  
                  <div className="mt-8 space-y-4">
                    <div className="flex justify-between items-center py-2 border-b border-slate-800">
                      <span className="text-slate-400 text-sm">Total Time</span>
                      <span className="font-bold text-white">{formatDuration(dailyData.summary.totalTime)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-800">
                      <span className="text-slate-400 text-sm">Productive Time</span>
                      <span className="font-bold text-emerald-400">{formatDuration(dailyData.summary.productiveTime)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-800">
                      <span className="text-slate-400 text-sm">Neutral Time</span>
                      <span className="font-bold text-slate-300">{formatDuration(dailyData.summary.neutralTime)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-800">
                      <span className="text-slate-400 text-sm">Unproductive Time</span>
                      <span className="font-bold text-rose-400">{formatDuration(dailyData.summary.unproductiveTime)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 p-4 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Score Rating</p>
                    <p className="text-lg font-bold text-white mt-0.5">{dailyData.summary.status}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Productivity Score</p>
                    <p className="text-2xl font-black text-purple-400 mt-0.5">{dailyData.summary.productivityScore}%</p>
                  </div>
                </div>
              </div>

              {/* Daily breakdown table */}
              <div className="glass-panel border-white/5 p-6 lg:col-span-2">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-purple-400" />
                  Website Time Breakdown
                </h3>
                <div className="overflow-y-auto max-h-[350px]">
                  {dailyData.breakdown.length > 0 ? (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-xs font-semibold uppercase text-slate-400 pb-3">
                          <th className="pb-3">Domain</th>
                          <th className="pb-3">Category</th>
                          <th className="pb-3">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-sm text-slate-300">
                        {dailyData.breakdown.map((item, index) => {
                          const colors: Record<string, string> = {
                            productive: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
                            neutral: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
                            unproductive: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          };
                          return (
                            <tr key={index} className="hover:bg-slate-800/10">
                              <td className="py-3.5 font-medium text-white">{item._id}</td>
                              <td className="py-3.5">
                                <span className={`px-2.5 py-0.5 text-xs rounded-full border font-semibold capitalize ${colors[item.category]}`}>
                                  {item.category}
                                </span>
                              </td>
                              <td className="py-3.5 font-mono text-slate-400">{formatDuration(item.duration)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <div className="text-center py-12 text-slate-500 text-sm">No activity records logged for this day.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Trend Report Layout (Weekly & Monthly) */}
          {trendData && (
            <div className="space-y-6">
              {/* Trend Chart (Area Chart) */}
              <div className="glass-panel border-white/5 p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-400" />
                    Productivity Trend ({reportType})
                  </h3>
                  <span className="text-xs font-mono text-slate-400">{trendData.range.start} to {trendData.range.end}</span>
                </div>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData.report} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={[0, 100]} />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-slate-900 border border-slate-700/80 p-3 rounded-xl text-xs shadow-xl backdrop-blur-md">
                                <p className="font-bold text-white">{d.date}</p>
                                <p className="text-purple-400 font-bold mt-1">Productivity Score: {d.score}%</p>
                                <p className="text-slate-400 mt-1">Total Browsed: {formatDuration(d.total)}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Area type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#scoreGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Aggregated Usage breakdown chart */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Category Usage Chart */}
                <div className="glass-panel border-white/5 p-6 lg:col-span-2">
                  <h3 className="text-lg font-bold mb-6">Activity Category Distribution by Day</h3>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trendData.report} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                        <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(val) => `${Math.round(val / 3600)}h`} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const d = payload[0].payload;
                              return (
                                <div className="bg-slate-900 border border-slate-700 p-3 rounded-xl text-xs">
                                  <p className="font-bold text-white mb-2">{d.date}</p>
                                  <p className="text-emerald-400">Productive: {formatDuration(d.productive)}</p>
                                  <p className="text-slate-400 mt-0.5">Neutral: {formatDuration(d.neutral)}</p>
                                  <p className="text-rose-400 mt-0.5">Unproductive: {formatDuration(d.unproductive)}</p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="productive" stackId="a" fill="#10b981" />
                        <Bar dataKey="neutral" stackId="a" fill="#64748b" />
                        <Bar dataKey="unproductive" stackId="a" fill="#f43f5e" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Average statistics summary card */}
                <div className="glass-panel border-white/5 p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-emerald-400" />
                      Trend Summary
                    </h3>
                    <p className="text-xs text-slate-400">Averages calculated from the current timeframe</p>

                    <div className="mt-8 space-y-6">
                      <div>
                        <span className="text-xs text-slate-400 block mb-1 uppercase tracking-wider font-semibold">Average Productivity Score</span>
                        <span className="text-3xl font-black tracking-tight text-white">
                          {Math.round(trendData.report.reduce((sum, item) => sum + item.score, 0) / trendData.report.length || 0)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 block mb-1 uppercase tracking-wider font-semibold">Average Daily Active Time</span>
                        <span className="text-3xl font-black tracking-tight text-purple-400">
                          {formatDuration(Math.round(trendData.report.reduce((sum, item) => sum + item.total, 0) / trendData.report.length || 0))}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-xs text-slate-400 leading-relaxed mt-6">
                    Tip: Try setting category mappings for unidentified neutral domains to get a higher fidelity productivity rating report.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;
