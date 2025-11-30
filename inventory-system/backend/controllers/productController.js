const pool = require('../config/db');

// Get all products with category names
const getAllProducts = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.id,
        p.name,
        p.stock,
        p.category_id,
        c.name as category_name,
        p.cost_price as cost,
        p.selling_price as price,
        p.supplier,
        CASE 
          WHEN p.stock < $1 THEN true 
          ELSE false 
        END as low_stock
      FROM product p
      LEFT JOIN category c ON p.category_id = c.id
      ORDER BY p.id
    `, [process.env.LOW_STOCK_THRESHOLD || 10]);

    res.json({
      success: true,
      message: 'Products retrieved successfully',
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Get single product
const getProductById = async (req, res, next) => {
  const { id } = req.params;

  try {
    const result = await pool.query(`
      SELECT 
        p.id,
        p.name,
        p.stock,
        p.category_id,
        c.name as category_name,
        p.cost_price as cost,
        p.selling_price as price,
        p.supplier,
        CASE 
          WHEN p.stock < $2 THEN true 
          ELSE false 
        END as low_stock
      FROM product p
      LEFT JOIN category c ON p.category_id = c.id
      WHERE p.id = $1
    `, [id, process.env.LOW_STOCK_THRESHOLD || 10]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Product retrieved successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Create product
const createProduct = async (req, res, next) => {
  const { name, stock, category_id, cost_price, selling_price, supplier } = req.body;

  // Validation
  if (!name || !selling_price || stock === undefined || !category_id || !cost_price) {
    return res.status(400).json({
      success: false,
      message: 'name, cost_price, selling_price, stock, and category_id are required',
      data: null,
    });
  }

  try {
    // Check if category exists
    const categoryCheck = await pool.query(
      'SELECT id FROM category WHERE id = $1',
      [category_id]
    );

    if (categoryCheck.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Category does not exist',
        data: null,
      });
    }

    const result = await pool.query(
      `INSERT INTO product (name, cost_price, selling_price, stock, category_id, supplier) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
      [name, cost_price, selling_price, stock, category_id, supplier || null]
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Update product
const updateProduct = async (req, res, next) => {
  const { id } = req.params;
  const { name, stock, category_id, cost_price, selling_price, supplier } = req.body;

  if (!name || selling_price === undefined || stock === undefined) {
    return res.status(400).json({
      success: false,
      message: 'name, selling_price, and stock are required',
      data: null,
    });
  }

  try {
    const result = await pool.query(
      `UPDATE product 
       SET name = $1, cost_price = $2, selling_price = $3, stock = $4, category_id = $5, supplier = $6, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $7 
       RETURNING *`,
      [name, cost_price || 0, selling_price, stock, category_id, supplier || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Delete product
const deleteProduct = async (req, res, next) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM product WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Product deleted successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
