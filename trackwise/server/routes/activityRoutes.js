const express = require('express');
const { syncActivity, getActivityLogs, deleteActivity } = require('../controllers/activityController');
const { protect } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');
const {
  validate,
  activitySyncValidationRules
} = require('../middleware/validation');

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

router.post(
  '/sync',
  apiLimiter,
  activitySyncValidationRules(),
  validate,
  syncActivity
);

router.get('/', apiLimiter, getActivityLogs);

router.delete('/:id', apiLimiter, deleteActivity);

module.exports = router;
