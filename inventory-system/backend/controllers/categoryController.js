const pool = require('../config/db');

// Get all categories
const getAllCategories = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM category ORDER BY id');
    res.json({
      success: true,
      message: 'Categories retrieved successfully',
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Add new category
const addCategory = async (req, res, next) => {
  const { name } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Category name is required',
      data: null,
    });
  }

  try {
    const result = await pool.query(
      'INSERT INTO category (name) VALUES ($1) RETURNING *',
      [name]
    );

    res.status(201).json({
      success: true,
      message: 'Category added successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Update category
const updateCategory = async (req, res, next) => {
  const { id } = req.params;
  const { name } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Category name is required',
      data: null,
    });
  }

  try {
    const result = await pool.query(
      'UPDATE category SET name = $1 WHERE id = $2 RETURNING *',
      [name, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Delete category
const deleteCategory = async (req, res, next) => {
  const { id } = req.params;

  try {
    // Check if category has products
    const products = await pool.query(
      'SELECT COUNT(*) FROM product WHERE category_id = $1',
      [id]
    );

    if (parseInt(products.rows[0].count) > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category with existing products',
        data: null,
      });
    }

    const result = await pool.query(
      'DELETE FROM category WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Category deleted successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllCategories,
  addCategory,
  updateCategory,
  deleteCategory,
};
