const express = require('express');
const {
  getDashboardStats,
  getDailyReport,
  getWeeklyReport,
  getMonthlyReport
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(protect);

router.get('/dashboard', apiLimiter, getDashboardStats);
router.get('/daily', apiLimiter, getDailyReport);
router.get('/weekly', apiLimiter, getWeeklyReport);
router.get('/monthly', apiLimiter, getMonthlyReport);

module.exports = router;
