const Category = require('../models/Category');
const { DEFAULT_CATEGORIES } = require('./activityController');

// @desc    Get all categories (system defaults + user customizations)
// @route   GET /api/categories
// @access  Private
const getCategories = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Fetch user overrides from DB
    const userOverrides = await Category.find({ userId });

    // Format default categories as an array
    const systemDefaults = Object.entries(DEFAULT_CATEGORIES).map(([domain, data]) => ({
      domain,
      type: data.type,
      name: data.name,
      color: data.color,
      isDefault: true
    }));

    // Merge system defaults with user overrides
    // User overrides override default items
    const mergedMap = new Map();
    
    // Load defaults
    systemDefaults.forEach(item => mergedMap.set(item.domain, item));
    
    // Override with user customizations
    userOverrides.forEach(item => {
      mergedMap.set(item.domain, {
        _id: item._id,
        domain: item.domain,
        type: item.type,
        name: item.name,
        color: item.color,
        isDefault: false
      });
    });

    const categories = Array.from(mergedMap.values());

    res.json({
      success: true,
      count: categories.length,
      categories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update a custom category mapping for a domain
// @route   POST /api/categories
// @access  Private
const createCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { domain, type, name, color } = req.body;

    const cleanDomain = domain.toLowerCase().replace(/^www\./, '');

    // Upsert the domain mapping for the user
    let category = await Category.findOne({ userId, domain: cleanDomain });

    if (category) {
      category.type = type;
      category.name = name;
      if (color) category.color = color;
      await category.save();
    } else {
      category = await Category.create({
        userId,
        domain: cleanDomain,
        type,
        name,
        color: color || '#94a3b8'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Category mapping saved successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a custom category by ID
// @route   PUT /api/categories/:id
// @access  Private
const updateCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type, name, color } = req.body;

    let category = await Category.findOne({ _id: req.params.id, userId });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Custom category mapping not found' });
    }

    if (type) category.type = type;
    if (name) category.name = name;
    if (color) category.color = color;

    await category.save();

    res.json({
      success: true,
      message: 'Category mapping updated successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a custom category mapping (reverts to system default)
// @route   DELETE /api/categories/:id
// @access  Private
const deleteCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const category = await Category.findOne({ _id: req.params.id, userId });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Custom category mapping not found' });
    }

    await category.deleteOne();

    res.json({
      success: true,
      message: 'Custom category mapping deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
};
