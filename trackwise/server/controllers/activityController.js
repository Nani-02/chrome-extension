const ActivityLog = require('../models/ActivityLog');
const Category = require('../models/Category');

// Standard predefined categories mapping
const DEFAULT_CATEGORIES = {
  // Productive
  'github.com': { type: 'productive', name: 'Software Development', color: '#10b981' },
  'stackoverflow.com': { type: 'productive', name: 'Software Development', color: '#10b981' },
  'leetcode.com': { type: 'productive', name: 'Software Development', color: '#10b981' },
  'hackerrank.com': { type: 'productive', name: 'Software Development', color: '#10b981' },
  'coursera.org': { type: 'productive', name: 'Education & Learning', color: '#3b82f6' },
  'udemy.com': { type: 'productive', name: 'Education & Learning', color: '#3b82f6' },
  'geeksforgeeks.org': { type: 'productive', name: 'Education & Learning', color: '#3b82f6' },
  'w3schools.com': { type: 'productive', name: 'Education & Learning', color: '#3b82f6' },
  'developer.mozilla.org': { type: 'productive', name: 'Education & Learning', color: '#3b82f6' },
  'chatgpt.com': { type: 'productive', name: 'AI Assistance', color: '#a855f7' },
  'vscode.dev': { type: 'productive', name: 'Software Development', color: '#10b981' },
  'docs.google.com': { type: 'productive', name: 'Office Work', color: '#eab308' },
  
  // Neutral
  'google.com': { type: 'neutral', name: 'Search Engine', color: '#64748b' },
  'gmail.com': { type: 'neutral', name: 'Communication', color: '#64748b' },
  'mail.google.com': { type: 'neutral', name: 'Communication', color: '#64748b' },
  'outlook.live.com': { type: 'neutral', name: 'Communication', color: '#64748b' },
  'outlook.office.com': { type: 'neutral', name: 'Communication', color: '#64748b' },
  'wikipedia.org': { type: 'neutral', name: 'Information', color: '#64748b' },
  
  // Unproductive
  'facebook.com': { type: 'unproductive', name: 'Social Media', color: '#f43f5e' },
  'instagram.com': { type: 'unproductive', name: 'Social Media', color: '#f43f5e' },
  'twitter.com': { type: 'unproductive', name: 'Social Media', color: '#f43f5e' },
  'x.com': { type: 'unproductive', name: 'Social Media', color: '#f43f5e' },
  'youtube.com': { type: 'unproductive', name: 'Entertainment', color: '#f43f5e' },
  'netflix.com': { type: 'unproductive', name: 'Entertainment', color: '#f43f5e' },
  'reddit.com': { type: 'unproductive', name: 'Social Media', color: '#f43f5e' },
  'tiktok.com': { type: 'unproductive', name: 'Social Media', color: '#f43f5e' },
  'snapchat.com': { type: 'unproductive', name: 'Social Media', color: '#f43f5e' }
};

// Helper function to extract main domain (e.g. developer.mozilla.org -> mozilla.org / developer.mozilla.org)
const getDomainCategory = async (userId, inputDomain) => {
  const domain = inputDomain.toLowerCase().replace(/^www\./, '');

  // 1. Check user custom overrides in DB
  const userOverride = await Category.findOne({ userId, domain });
  if (userOverride) {
    return userOverride.type;
  }

  // 2. Check defaults
  if (DEFAULT_CATEGORIES[domain]) {
    return DEFAULT_CATEGORIES[domain].type;
  }

  // Check parent domains (e.g. for subdomains if not fully specified, like play.google.com -> google.com)
  const parts = domain.split('.');
  if (parts.length > 2) {
    const parentDomain = parts.slice(-2).join('.');
    if (DEFAULT_CATEGORIES[parentDomain]) {
      return DEFAULT_CATEGORIES[parentDomain].type;
    }
  }

  return 'neutral'; // Default fallback
};

// @desc    Sync activity logs from client/extension
// @route   POST /api/activity/sync
// @access  Private
const syncActivity = async (req, res, next) => {
  try {
    const { activities } = req.body;
    if (!activities || !Array.isArray(activities)) {
      return res.status(400).json({ success: false, message: 'Invalid activities input' });
    }

    const userId = req.user.id;
    const processedLogs = [];

    for (const log of activities) {
      const cleanDomain = log.domain.toLowerCase().replace(/^www\./, '');
      const categoryType = await getDomainCategory(userId, cleanDomain);

      processedLogs.push({
        userId,
        website: log.website || 'Unknown Website',
        domain: cleanDomain,
        category: categoryType,
        startTime: new Date(log.startTime),
        endTime: new Date(log.endTime),
        duration: Number(log.duration),
        date: log.date // Format YYYY-MM-DD
      });
    }

    // Bulk insert activities
    if (processedLogs.length > 0) {
      await ActivityLog.insertMany(processedLogs);
    }

    res.status(201).json({
      success: true,
      message: `Synced ${processedLogs.length} activity records successfully.`
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get activity logs with search, category filtering, date filters and pagination
// @route   GET /api/activity
// @access  Private
const getActivityLogs = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { search, category, startDate, endDate, page = 1, limit = 20 } = req.query;

    const query = { userId };

    // Search filter (matches domain or website name)
    if (search) {
      query.$or = [
        { domain: { $regex: search, $options: 'i' } },
        { website: { $regex: search, $options: 'i' } }
      ];
    }

    // Category filter
    if (category) {
      query.category = category;
    }

    // Date filters (exact YYYY-MM-DD format strings or date range)
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    const skipIndex = (page - 1) * limit;
    const total = await ActivityLog.countDocuments(query);
    const logs = await ActivityLog.find(query)
      .sort({ startTime: -1 })
      .skip(skipIndex)
      .limit(Number(limit));

    res.json({
      success: true,
      count: logs.length,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      logs
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a specific activity log
// @route   DELETE /api/activity/:id
// @access  Private
const deleteActivity = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const logId = req.params.id;

    const log = await ActivityLog.findOne({ _id: logId, userId });
    if (!log) {
      return res.status(404).json({ success: false, message: 'Activity log not found' });
    }

    await log.deleteOne();

    res.json({
      success: true,
      message: 'Activity log deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  syncActivity,
  getActivityLogs,
  deleteActivity,
  DEFAULT_CATEGORIES,
  getDomainCategory
};
