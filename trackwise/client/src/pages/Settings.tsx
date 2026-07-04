import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCategory, CategoryItem } from '../context/CategoryContext';
import { 
  Sliders, Layers, User, Plus, Edit2, 
  Trash2, ShieldAlert, CheckCircle, Search, ToggleLeft, ToggleRight
} from 'lucide-react';
import { motion } from 'framer-motion';

const Settings: React.FC = () => {
  const { user, updateSettings } = useAuth();
  const { categories, addCategory, updateCategory, deleteCategory } = useCategory();

  // Settings form states
  const [dailyGoalHours, setDailyGoalHours] = useState(String((user?.settings?.dailyGoalMinutes || 240) / 60));
  const [weeklySummary, setWeeklySummary] = useState(user?.settings?.weeklySummaryEnabled ?? true);
  const [activeTab, setActiveTab] = useState<'profile' | 'categories'>('categories');

  // Custom Category form state
  const [domain, setDomain] = useState('');
  const [catType, setCatType] = useState<'productive' | 'neutral' | 'unproductive'>('productive');
  const [catName, setCatName] = useState('');
  const [color, setColor] = useState('#10b981');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Status message
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const minutes = Number(dailyGoalHours) * 60;
      if (isNaN(minutes) || minutes <= 0) {
        setStatusMsg({ type: 'error', text: 'Daily goal must be a valid number of hours' });
        return;
      }
      await updateSettings({
        dailyGoalMinutes: minutes,
        weeklySummaryEnabled: weeklySummary
      });
      setStatusMsg({ type: 'success', text: 'General settings updated successfully!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Failed to update settings.' });
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!domain || !catName) {
      setStatusMsg({ type: 'error', text: 'Domain and Name are required fields' });
      return;
    }

    try {
      if (editingId) {
        await updateCategory(editingId, { type: catType, name: catName, color });
        setStatusMsg({ type: 'success', text: `Classification for ${domain} updated!` });
        setEditingId(null);
      } else {
        await addCategory(domain, catType, catName, color);
        setStatusMsg({ type: 'success', text: `Classification added for ${domain}!` });
      }
      // Reset category form
      setDomain('');
      setCatName('');
      setColor('#10b981');
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.message || 'Failed to save category mapping.' });
    }
  };

  const handleEditCategory = (item: CategoryItem) => {
    setEditingId(item._id || null);
    setDomain(item.domain);
    setCatType(item.type);
    setCatName(item.name);
    setColor(item.color);
  };

  const handleDeleteCategory = async (id: string, domainName: string) => {
    if (!window.confirm(`Are you sure you want to delete custom override for ${domainName}?`)) return;
    setStatusMsg(null);
    try {
      await deleteCategory(id);
      setStatusMsg({ type: 'success', text: `Reverted ${domainName} back to system default.` });
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Failed to delete custom override.' });
    }
  };

  // Filter categories based on search
  const filteredCategories = categories.filter(c => 
    c.domain.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 p-6 text-white">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
          Settings & Customize
        </h1>
        <p className="text-slate-400 text-sm mt-1">Configure productivity targets and customize website classification overrides.</p>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-xl text-sm border flex items-center gap-3 max-w-xl ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Nav */}
        <div className="flex flex-row lg:flex-col bg-slate-900/60 border border-slate-800 p-2 rounded-2xl gap-2 h-fit">
          <button
            onClick={() => setActiveTab('categories')}
            className={`flex items-center justify-center lg:justify-start gap-2.5 px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 w-full ${
              activeTab === 'categories' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <Layers className="w-4 h-4" />
            Website Categories
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center justify-center lg:justify-start gap-2.5 px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 w-full ${
              activeTab === 'profile' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <Sliders className="w-4 h-4" />
            Productivity Goals
          </button>
        </div>

        {/* Settings Body */}
        <div className="lg:col-span-3">
          {/* Profile & Target Goals */}
          {activeTab === 'profile' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel border-white/5 p-6 max-w-xl"
            >
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                <User className="w-5 h-5 text-purple-400" />
                Productivity Target Goals
              </h3>
              <form onSubmit={handleSaveSettings} className="space-y-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Daily Productive Goal (Hours)</label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={dailyGoalHours}
                    onChange={(e) => setDailyGoalHours(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl outline-none focus:border-purple-500 text-sm"
                    placeholder="e.g. 4"
                  />
                  <p className="text-slate-400 text-xs mt-1.5">Your daily score calculation will flag progress against this duration limit.</p>
                </div>

                <div className="flex items-center justify-between py-3 border-y border-slate-800/60">
                  <div>
                    <p className="text-sm font-semibold">Weekly Email Summaries</p>
                    <p className="text-xs text-slate-400 mt-0.5">Receive structured weekly metrics straight to your email.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWeeklySummary(!weeklySummary)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {weeklySummary ? (
                      <ToggleRight className="w-12 h-8 text-purple-500" />
                    ) : (
                      <ToggleLeft className="w-12 h-8 text-slate-600" />
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition-all shadow-md"
                >
                  Save Goals
                </button>
              </form>
            </motion.div>
          )}

          {/* Website Categories Manager */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Category creation form */}
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel border-white/5 p-6 h-fit"
              >
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-purple-400" />
                  {editingId ? 'Edit Mapping' : 'Add Category Override'}
                </h3>
                <form onSubmit={handleSaveCategory} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Domain Name</label>
                    <input
                      type="text"
                      required
                      disabled={editingId !== null}
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl outline-none focus:border-purple-500 text-sm"
                      placeholder="e.g. github.com"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Productivity Classification</label>
                    <select
                      value={catType}
                      onChange={(e: any) => setCatType(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl outline-none focus:border-purple-500 text-sm capitalize"
                    >
                      <option value="productive">Productive</option>
                      <option value="neutral">Neutral</option>
                      <option value="unproductive">Unproductive</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Custom Name</label>
                    <input
                      type="text"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl outline-none focus:border-purple-500 text-sm"
                      placeholder="e.g. Coding Tools"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Color Tag</label>
                    <div className="flex gap-3 items-center">
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="w-10 h-10 border-0 bg-transparent rounded cursor-pointer shrink-0"
                      />
                      <span className="text-xs text-slate-400 font-mono">{color}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      type="submit"
                      className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition-all shadow-md"
                    >
                      {editingId ? 'Update Mapping' : 'Save Override'}
                    </button>
                    {editingId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setDomain('');
                          setCatName('');
                          setColor('#10b981');
                        }}
                        className="px-4 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white font-semibold rounded-xl transition-all"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </motion.div>

              {/* Mappings Listing table */}
              <div className="glass-panel border-white/5 p-6 xl:col-span-2">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                  <h3 className="text-lg font-bold">Categories Registry</h3>
                  <div className="relative w-full sm:w-60">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search domain or name..."
                      className="w-full pl-9 pr-4 py-2 bg-slate-950/60 border border-slate-800 focus:border-purple-500 rounded-xl outline-none text-xs"
                    />
                  </div>
                </div>

                <div className="overflow-y-auto max-h-[400px]">
                  {filteredCategories.length > 0 ? (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-xs font-semibold uppercase text-slate-400 pb-3">
                          <th className="pb-3">Domain</th>
                          <th className="pb-3">Category</th>
                          <th className="pb-3">Type</th>
                          <th className="pb-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
                        {filteredCategories.map((item, idx) => {
                          const colors: Record<string, string> = {
                            productive: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
                            neutral: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
                            unproductive: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          };
                          return (
                            <tr key={idx} className="hover:bg-slate-800/10">
                              <td className="py-3.5 font-mono font-medium text-white">{item.domain}</td>
                              <td className="py-3.5 flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                <span>{item.name}</span>
                              </td>
                              <td className="py-3.5">
                                <span className={`px-2 py-0.5 rounded border capitalize font-semibold ${colors[item.type]}`}>
                                  {item.type}
                                </span>
                              </td>
                              <td className="py-3.5 text-right space-x-1">
                                <button
                                  onClick={() => handleEditCategory(item)}
                                  className="p-1 hover:text-purple-400"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                {!item.isDefault && item._id && (
                                  <button
                                    onClick={() => handleDeleteCategory(item._id!, item.domain)}
                                    className="p-1 hover:text-rose-400"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <div className="text-center py-12 text-slate-500 text-sm">No classifications matching filter queries.</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
