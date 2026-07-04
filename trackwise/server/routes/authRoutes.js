const express = require('express');
const { registerUser, loginUser, getUserProfile } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  validate,
  registerValidationRules,
  loginValidationRules
} = require('../middleware/validation');

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  registerValidationRules(),
  validate,
  registerUser
);

router.post(
  '/login',
  authLimiter,
  loginValidationRules(),
  validate,
  loginUser
);

router.get('/profile', protect, getUserProfile);

module.exports = router;
