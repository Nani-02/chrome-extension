const express = require('express');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');
const {
  validate,
  categoryValidationRules
} = require('../middleware/validation');

const router = express.Router();

router.use(protect);

router.get('/', apiLimiter, getCategories);

router.post(
  '/',
  apiLimiter,
  categoryValidationRules(),
  validate,
  createCategory
);

router.put(
  '/:id',
  apiLimiter,
  categoryValidationRules(),
  validate,
  updateCategory
);

router.delete('/:id', apiLimiter, deleteCategory);

module.exports = router;
