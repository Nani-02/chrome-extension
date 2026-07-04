const ActivityLog = require('../models/ActivityLog');
const mongoose = require('mongoose');

// Helper to get formatted date string (YYYY-MM-DD)
const getFormattedDate = (date = new Date()) => {
  return date.toISOString().split('T')[0];
};

// Calculate Productivity Score based on formula: (Productive Time / Total Time) * 100
const calculateProductivityScore = (productiveDuration, totalDuration) => {
  if (!totalDuration || totalDuration === 0) return 0;
  return Math.round((productiveDuration / totalDuration) * 100);
};

// Get score status label
const getScoreStatus = (score) => {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Very Good';
  if (score >= 60) return 'Average';
  if (score >= 40) return 'Needs Improvement';
  return 'Poor';
};

// Seed mock activity data for new users to demonstrate dashboard features
const seedMockData = async (userId) => {
  const mockActivities = [];
  const today = new Date();
  
  const sites = [
    { domain: 'github.com', website: 'GitHub: Let\'s build from here', category: 'productive', durations: [3600, 4800, 5400, 3000, 4200, 5000, 7200] },
    { domain: 'chatgpt.com', website: 'ChatGPT', category: 'productive', durations: [1800, 2400, 3600, 1200, 2800, 3000, 3600] },
    { domain: 'stackoverflow.com', website: 'Stack Overflow - Where Developers Learn', category: 'productive', durations: [900, 1200, 1500, 800, 1100, 1400, 1800] },
    { domain: 'leetcode.com', website: 'LeetCode - The World\'s Leading Online Programming Platform', category: 'productive', durations: [1200, 0, 1800, 0, 1500, 900, 1200] },
    { domain: 'google.com', website: 'Google Search', category: 'neutral', durations: [600, 800, 1000, 500, 700, 900, 1200] },
    { domain: 'wikipedia.org', website: 'Wikipedia, the free encyclopedia', category: 'neutral', durations: [300, 400, 0, 600, 0, 500, 900] },
    { domain: 'youtube.com', website: 'YouTube', category: 'unproductive', durations: [1200, 1800, 2400, 900, 1500, 1800, 1800] },
    { domain: 'facebook.com', website: 'Facebook - log in or sign up', category: 'unproductive', durations: [300, 600, 900, 0, 400, 500, 600] },
    { domain: 'instagram.com', website: 'Instagram', category: 'unproductive', durations: [0, 400, 800, 300, 500, 0, 300] }
  ];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    // Visit times starting from 9 AM onwards
    let timeCursor = new Date(d);
    timeCursor.setHours(9, 0, 0, 0);

    sites.forEach(site => {
      const duration = site.durations[6 - i];
      if (duration > 0) {
        const startTime = new Date(timeCursor);
        const endTime = new Date(startTime.getTime() + duration * 1000);
        
        mockActivities.push({
          userId,
          website: site.website,
          domain: site.domain,
          category: site.category,
          startTime,
          endTime,
          duration,
          date: dateStr
        });

        // advance cursor so visits are spread out
        timeCursor = new Date(endTime.getTime() + 1800 * 1000); // add 30 mins gap
      }
    });
  }

  await ActivityLog.insertMany(mockActivities);
};

// @desc    Get dashboard summary statistics & chart data
// @route   GET /api/reports/dashboard
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const todayStr = req.query.date || getFormattedDate();

    // Auto-seed mock data if the user has 0 logs in the database
    const logCount = await ActivityLog.countDocuments({ userId });
    if (logCount === 0) {
      await seedMockData(userId);
    }

    // 1. Get today's activity breakdown by category
    const categoryAgg = await ActivityLog.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), date: todayStr } },
      { $group: { _id: '$category', totalDuration: { $sum: '$duration' } } }
    ]);

    let productiveTime = 0;
    let neutralTime = 0;
    let unproductiveTime = 0;
    let totalTimeToday = 0;

    categoryAgg.forEach(item => {
      totalTimeToday += item.totalDuration;
      if (item._id === 'productive') productiveTime = item.totalDuration;
      if (item._id === 'neutral') neutralTime = item.totalDuration;
      if (item._id === 'unproductive') unproductiveTime = item.totalDuration;
    });

    const productivityScore = calculateProductivityScore(productiveTime, totalTimeToday);
    const productivityStatus = getScoreStatus(productivityScore);

    // 2. Most visited website today
    const mostVisitedAgg = await ActivityLog.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), date: todayStr } },
      { $group: { _id: '$domain', website: { $first: '$website' }, duration: { $sum: '$duration' } } },
      { $sort: { duration: -1 } },
      { $limit: 1 }
    ]);

    const mostVisited = mostVisitedAgg.length > 0 ? {
      domain: mostVisitedAgg[0]._id,
      website: mostVisitedAgg[0].website,
      duration: mostVisitedAgg[0].duration
    } : null;

    // 3. Average Daily Usage (over past 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const sevenDaysAgoStr = getFormattedDate(sevenDaysAgo);

    const averageUsageAgg = await ActivityLog.aggregate([
      { 
        $match: { 
          userId: new mongoose.Types.ObjectId(userId), 
          date: { $gte: sevenDaysAgoStr, $lte: todayStr } 
        } 
      },
      { $group: { _id: '$date', totalDuration: { $sum: '$duration' } } }
    ]);

    const averageDailyUsage = averageUsageAgg.length > 0 
      ? Math.round(averageUsageAgg.reduce((sum, item) => sum + item.totalDuration, 0) / 7)
      : 0;

    // 4. Daily Usage Bar Chart (Top 5 Domains today)
    const dailyUsageChart = await ActivityLog.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), date: todayStr } },
      { $group: { _id: '$domain', name: { $first: '$website' }, duration: { $sum: '$duration' }, category: { $first: '$category' } } },
      { $sort: { duration: -1 } },
      { $limit: 5 },
      {
        $project: {
          domain: '$_id',
          name: 1,
          duration: 1,
          category: 1
        }
      }
    ]);

    // 5. Category Breakdown Pie Chart (Today)
    const categoryPieChart = [
      { name: 'Productive', value: productiveTime, color: '#10b981' },
      { name: 'Neutral', value: neutralTime, color: '#64748b' },
      { name: 'Unproductive', value: unproductiveTime, color: '#f43f5e' }
    ];

    // 6. Recent Activity Table
    const recentActivity = await ActivityLog.find({ userId, date: todayStr })
      .sort({ startTime: -1 })
      .limit(10);

    res.json({
      success: true,
      stats: {
        totalTimeToday,
        productiveTime,
        neutralTime,
        unproductiveTime,
        productivityScore,
        productivityStatus,
        mostVisited,
        averageDailyUsage
      },
      charts: {
        dailyUsageChart,
        categoryPieChart
      },
      recentActivity
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get daily reports
// @route   GET /api/reports/daily
// @access  Private
const getDailyReport = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const dateStr = req.query.date || getFormattedDate();

    // Group logs by domain for the specified day
    const siteReports = await ActivityLog.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), date: dateStr } },
      { $group: { _id: '$domain', website: { $first: '$website' }, category: { $first: '$category' }, duration: { $sum: '$duration' } } },
      { $sort: { duration: -1 } }
    ]);

    const totals = siteReports.reduce((acc, site) => {
      acc.total += site.duration;
      if (site.category === 'productive') acc.productive += site.duration;
      if (site.category === 'neutral') acc.neutral += site.duration;
      if (site.category === 'unproductive') acc.unproductive += site.duration;
      return acc;
    }, { total: 0, productive: 0, neutral: 0, unproductive: 0 });

    const score = calculateProductivityScore(totals.productive, totals.total);

    res.json({
      success: true,
      date: dateStr,
      summary: {
        totalTime: totals.total,
        productiveTime: totals.productive,
        neutralTime: totals.neutral,
        unproductiveTime: totals.unproductive,
        productivityScore: score,
        status: getScoreStatus(score)
      },
      breakdown: siteReports
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get weekly reports (7 days trend)
// @route   GET /api/reports/weekly
// @access  Private
const getWeeklyReport = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    
    // Default to last 7 days
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      dates.push(getFormattedDate(d));
    }

    const weeklyAgg = await ActivityLog.aggregate([
      { 
        $match: { 
          userId: new mongoose.Types.ObjectId(userId), 
          date: { $gte: dates[0], $lte: dates[6] } 
        } 
      },
      { 
        $group: { 
          _id: { date: '$date', category: '$category' }, 
          duration: { $sum: '$duration' } 
        } 
      }
    ]);

    // Format output with entry for each day
    const reportMap = {};
    dates.forEach(d => {
      reportMap[d] = { date: d, productive: 0, neutral: 0, unproductive: 0, total: 0, score: 0 };
    });

    weeklyAgg.forEach(item => {
      const date = item._id.date;
      const cat = item._id.category;
      if (reportMap[date]) {
        reportMap[date][cat] = item.duration;
        reportMap[date].total += item.duration;
      }
    });

    Object.keys(reportMap).forEach(date => {
      const day = reportMap[date];
      day.score = calculateProductivityScore(day.productive, day.total);
    });

    const reportData = Object.values(reportMap);

    res.json({
      success: true,
      range: {
        start: dates[0],
        end: dates[6]
      },
      report: reportData
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get monthly reports (last 30 days trend)
// @route   GET /api/reports/monthly
// @access  Private
const getMonthlyReport = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    
    const dates = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      dates.push(getFormattedDate(d));
    }

    const monthlyAgg = await ActivityLog.aggregate([
      { 
        $match: { 
          userId: new mongoose.Types.ObjectId(userId), 
          date: { $gte: dates[0], $lte: dates[29] } 
        } 
      },
      { 
        $group: { 
          _id: { date: '$date', category: '$category' }, 
          duration: { $sum: '$duration' } 
        } 
      }
    ]);

    const reportMap = {};
    dates.forEach(d => {
      reportMap[d] = { date: d, productive: 0, neutral: 0, unproductive: 0, total: 0, score: 0 };
    });

    monthlyAgg.forEach(item => {
      const date = item._id.date;
      const cat = item._id.category;
      if (reportMap[date]) {
        reportMap[date][cat] = item.duration;
        reportMap[date].total += item.duration;
      }
    });

    Object.keys(reportMap).forEach(date => {
      const day = reportMap[date];
      day.score = calculateProductivityScore(day.productive, day.total);
    });

    const reportData = Object.values(reportMap);

    res.json({
      success: true,
      range: {
        start: dates[0],
        end: dates[29]
      },
      report: reportData
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDailyReport,
  getWeeklyReport,
  getMonthlyReport
};
