const { validationResult, body } = require('express-validator');

// Generic function to format errors and execute validation result
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }
  const extractedErrors = [];
  errors.array().map(err => extractedErrors.push({ [err.path]: err.msg }));

  const detailedMessage = errors.array().map(err => err.msg).join(', ');

  return res.status(422).json({
    success: false,
    message: `Validation failed: ${detailedMessage}`,
    errors: extractedErrors
  });
};

const registerValidationRules = () => {
  return [
    body('name').notEmpty().withMessage('Name is required').trim(),
    body('email').isEmail().withMessage('Must be a valid email address').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
  ];
};

const loginValidationRules = () => {
  return [
    body('email').isEmail().withMessage('Must be a valid email address').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required')
  ];
};

const activitySyncValidationRules = () => {
  return [
    body('activities').isArray({ min: 1 }).withMessage('Activities list must be an array with at least one item'),
    body('activities.*.website').optional().trim(),
    body('activities.*.domain').notEmpty().withMessage('Domain is required').trim(),
    body('activities.*.category').isIn(['productive', 'neutral', 'unproductive']).withMessage('Category must be productive, neutral or unproductive'),
    body('activities.*.startTime').isISO8601().withMessage('Start time must be a valid ISO8601 date'),
    body('activities.*.endTime').isISO8601().withMessage('End time must be a valid ISO8601 date'),
    body('activities.*.duration').isNumeric().withMessage('Duration must be a number'),
    body('activities.*.date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must be in YYYY-MM-DD format')
  ];
};

const categoryValidationRules = () => {
  return [
    body('domain').notEmpty().withMessage('Domain name is required').trim(),
    body('type').isIn(['productive', 'neutral', 'unproductive']).withMessage('Type must be productive, neutral, or unproductive'),
    body('name').notEmpty().withMessage('Category name is required').trim(),
    body('color').optional().isHexColor().withMessage('Color must be a valid Hex color')
  ];
};

module.exports = {
  validate,
  registerValidationRules,
  loginValidationRules,
  activitySyncValidationRules,
  categoryValidationRules
};
