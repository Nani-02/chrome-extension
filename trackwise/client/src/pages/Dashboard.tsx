import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCategory } from '../context/CategoryContext';
import api from '../services/api';
import { 
  formatDuration, 
  getScoreColor 
} from '../utils/helpers';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  Activity, Clock, CheckCircle2, HelpCircle, 
  Trash2, ExternalLink, RefreshCw, Layers
} from 'lucide-react';
import { motion } from 'framer-motion';

interface DashboardData {
  stats: {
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
    averageDailyUsage: number;
  };
  charts: {
    dailyUsageChart: Array<{ domain: string; name: string; duration: number; category: string }>;
    categoryPieChart: Array<{ name: string; value: number; color: string }>;
  };
  recentActivity: Array<{
    _id: string;
    website: string;
    domain: string;
    category: 'productive' | 'neutral' | 'unproductive';
    duration: number;
    startTime: string;
    date: string;
  }>;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { addCategory } = useCategory();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/reports/dashboard');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard data', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const handleDeleteActivity = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this activity log?')) return;
    try {
      const res = await api.delete(`/activity/${id}`);
      if (res.data.success) {
        fetchDashboardData();
      }
    } catch (error) {
      console.error('Failed to delete activity log', error);
    }
  };

  const handleQuickReclassify = async (domain: string, currentCategory: 'productive' | 'neutral' | 'unproductive') => {
    const nextCategories: Record<string, 'productive' | 'neutral' | 'unproductive'> = {
      productive: 'neutral',
      neutral: 'unproductive',
      unproductive: 'productive'
    };
    const nextCat = nextCategories[currentCategory];
    const catNameMapping = {
      productive: 'Productive Tools',
      neutral: 'General',
      unproductive: 'Distraction'
    };

    try {
      await addCategory(domain, nextCat, catNameMapping[nextCat]);
      fetchDashboardData(); // Reload statistics
    } catch (error) {
      console.error('Failed to reclassify domain', error);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 w-48 bg-slate-800 rounded animate-pulse" />
          <div className="h-10 w-24 bg-slate-800 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-800/50 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-80 lg:col-span-2 bg-slate-800/50 rounded-2xl animate-pulse" />
          <div className="h-80 bg-slate-800/50 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <HelpCircle className="w-16 h-16 text-slate-600 mb-4 animate-bounce" />
        <h2 className="text-xl font-bold text-white mb-2">No Data Available</h2>
        <p className="text-slate-400 max-w-sm mb-6">Install the TrackWise Chrome Extension and start browsing to populate your dashboard.</p>
        <button onClick={handleRefresh} className="px-5 py-2.5 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-500 transition-colors">
          Retry Sync
        </button>
      </div>
    );
  }

  const { stats, charts, recentActivity } = data;
  const scoreStyle = getScoreColor(stats.productivityScore);

  return (
    <div className="space-y-8 p-6 text-white">
      {/* Top Welcome Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-1">Hello, {user?.name}. Here's your productivity breakdown for today.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700/80 active:scale-[0.98] border border-slate-700/50 text-slate-200 rounded-xl text-sm font-semibold transition-all duration-200"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Syncing...' : 'Sync Stats'}
        </button>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Productivity Score */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="glass-panel border-white/5 p-6 relative overflow-hidden"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Productivity Score</p>
              <h3 className="text-3xl font-black mt-2 tracking-tight">{stats.productivityScore}%</h3>
            </div>
            <div className={`p-2 rounded-xl ${scoreStyle.bg} ${scoreStyle.text} ${scoreStyle.border} border`}>
              <Activity className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-sm">
            <span className={`font-bold ${scoreStyle.text}`}>{stats.productivityStatus}</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">Target {Math.round((user?.settings?.dailyGoalMinutes || 240) / 60)}h/day</span>
          </div>
        </motion.div>

        {/* Total Time Tracked */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="glass-panel border-white/5 p-6"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Time Today</p>
              <h3 className="text-3xl font-black mt-2 tracking-tight">{formatDuration(stats.totalTimeToday)}</h3>
            </div>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Clock className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Avg Daily: {formatDuration(stats.averageDailyUsage)}</span>
          </div>
        </motion.div>

        {/* Productive Time */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="glass-panel border-white/5 p-6"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Productive Time</p>
              <h3 className="text-3xl font-black mt-2 tracking-tight text-emerald-400">{formatDuration(stats.productiveTime)}</h3>
            </div>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Distractions: {formatDuration(stats.unproductiveTime)}</span>
          </div>
        </motion.div>

        {/* Most Visited */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="glass-panel border-white/5 p-6"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Most Visited</p>
              <h3 className="text-xl font-bold mt-2 truncate max-w-[170px]" title={stats.mostVisited?.website || 'N/A'}>
                {stats.mostVisited?.domain || 'No activity'}
              </h3>
            </div>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <ExternalLink className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Visited for: {stats.mostVisited ? formatDuration(stats.mostVisited.duration) : '0s'}</span>
          </div>
        </motion.div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Top 5 websites (Bar Chart) */}
        <div className="glass-panel border-white/5 p-6 lg:col-span-2 flex flex-col">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-400" />
            Top 5 Websites Today
          </h3>
          <div className="h-64 w-full">
            {charts.dailyUsageChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.dailyUsageChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="domain" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis 
                    stroke="#94a3b8" 
                    fontSize={11} 
                    tickLine={false} 
                    tickFormatter={(val) => `${Math.round(val / 60)}m`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const dataItem = payload[0].payload;
                        return (
                          <div className="bg-slate-900/90 border border-slate-700/80 p-3 rounded-xl text-xs shadow-xl backdrop-blur-md">
                            <p className="font-bold text-white">{dataItem.name}</p>
                            <p className="text-slate-400 mt-1">Domain: {dataItem.domain}</p>
                            <p className="text-purple-400 mt-0.5 font-semibold">Time: {formatDuration(dataItem.duration)}</p>
                            <p className="text-slate-400 mt-0.5 capitalize">Category: {dataItem.category}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="duration" radius={[8, 8, 0, 0]}>
                    {charts.dailyUsageChart.map((entry, index) => {
                      const colors: Record<string, string> = {
                        productive: '#10b981',
                        neutral: '#64748b',
                        unproductive: '#f43f5e'
                      };
                      return <Cell key={`cell-${index}`} fill={colors[entry.category] || '#a855f7'} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">No activity recorded today</div>
            )}
          </div>
        </div>

        {/* Category Breakdown (Pie Chart) */}
        <div className="glass-panel border-white/5 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              Category Distribution
            </h3>
            <div className="h-52 w-full flex justify-center items-center">
              {stats.totalTimeToday > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.categoryPieChart.filter(c => c.value > 0)}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {charts.categoryPieChart.filter(c => c.value > 0).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const dataItem = payload[0].payload;
                          const percent = Math.round((dataItem.value / stats.totalTimeToday) * 100);
                          return (
                            <div className="bg-slate-900/95 border border-slate-700/80 p-2.5 rounded-lg text-xs">
                              <p className="font-semibold" style={{ color: dataItem.color }}>{dataItem.name}</p>
                              <p className="text-white font-bold mt-0.5">{formatDuration(dataItem.value)} ({percent}%)</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-slate-500 text-sm">No distribution metrics today</div>
              )}
            </div>
          </div>
          {/* Custom Legends list */}
          <div className="mt-4 space-y-2">
            {charts.categoryPieChart.map((cat, idx) => {
              const percentage = stats.totalTimeToday > 0 ? Math.round((cat.value / stats.totalTimeToday) * 100) : 0;
              return (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span>{cat.name}</span>
                  </div>
                  <span className="font-semibold text-slate-200">{formatDuration(cat.value)} ({percentage}%)</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="glass-panel border-white/5 p-6">
        <h3 className="text-lg font-bold mb-6">Recent Activity Logs</h3>
        <div className="overflow-x-auto">
          {recentActivity.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="pb-4">Website</th>
                  <th className="pb-4">Domain</th>
                  <th className="pb-4">Category</th>
                  <th className="pb-4">Duration</th>
                  <th className="pb-4">Visited At</th>
                  <th className="pb-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-sm text-slate-300">
                {recentActivity.map((activity) => {
                  const colors: Record<string, string> = {
                    productive: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
                    neutral: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
                    unproductive: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  };
                  return (
                    <tr key={activity._id} className="hover:bg-slate-800/10 transition-colors">
                      <td className="py-4 font-medium text-white max-w-[200px] truncate" title={activity.website}>
                        {activity.website}
                      </td>
                      <td className="py-4 font-mono text-slate-400">{activity.domain}</td>
                      <td className="py-4">
                        <button
                          onClick={() => handleQuickReclassify(activity.domain, activity.category)}
                          className={`px-2.5 py-1 text-xs rounded-full border cursor-pointer hover:opacity-85 font-semibold capitalize ${colors[activity.category]}`}
                          title="Click to quickly toggle mapping category"
                        >
                          {activity.category}
                        </button>
                      </td>
                      <td className="py-4">{formatDuration(activity.duration)}</td>
                      <td className="py-4 text-slate-400">{new Date(activity.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                      <td className="py-4 text-right">
                        <button 
                          onClick={() => handleDeleteActivity(activity._id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-rose-500/5 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8 text-slate-500 text-sm">No activity records recorded today.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
