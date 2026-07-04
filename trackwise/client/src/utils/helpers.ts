/**
 * Format duration in seconds to human readable form (e.g. 2h 45m 12s)
 */
export const formatDuration = (seconds: number): string => {
  if (!seconds || seconds <= 0) return '0s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const parts = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0 || parts.length === 0) parts.push(`${s}s`);

  return parts.join(' ');
};

/**
 * Format duration in seconds to standard clock format (e.g. HH:MM:SS)
 */
export const formatClockTime = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

/**
 * Get color tokens based on productivity rating score
 */
export const getScoreColor = (score: number) => {
  if (score >= 90) return { bg: 'bg-emerald-500/10', text: 'text-emerald-500', border: 'border-emerald-500/20', raw: '#10b981' };
  if (score >= 75) return { bg: 'bg-teal-500/10', text: 'text-teal-500', border: 'border-teal-500/20', raw: '#14b8a6' };
  if (score >= 60) return { bg: 'bg-indigo-500/10', text: 'text-indigo-500', border: 'border-indigo-500/20', raw: '#6366f1' };
  if (score >= 40) return { bg: 'bg-amber-500/10', text: 'text-amber-500', border: 'border-amber-500/20', raw: '#f59e0b' };
  return { bg: 'bg-rose-500/10', text: 'text-rose-500', border: 'border-rose-500/20', raw: '#f43f5e' };
};

/**
 * Export logs array to CSV format
 */
export const exportToCSV = (filename: string, headers: string[], rows: Array<Array<string | number>>) => {
  const csvContent = "data:text/csv;charset=utf-8," 
    + [headers.join(","), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
  
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
