const pool = require('../config/db');

// Add stock (stock in)
const addStockIn = async (req, res, next) => {
  const { product_id, quantity, notes } = req.body;

  if (!product_id || !quantity || quantity <= 0) {
    return res.status(400).json({
      success: false,
      message: 'product_id and positive quantity are required',
      data: null,
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Check if product exists
    const productCheck = await client.query(
      'SELECT id, stock FROM product WHERE id = $1',
      [product_id]
    );

    if (productCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    const currentStock = productCheck.rows[0].stock;

    // Update product stock
    const updateResult = await client.query(
      'UPDATE product SET stock = stock + $1 WHERE id = $2 RETURNING *',
      [quantity, product_id]
    );

    // Log transaction
    const logResult = await client.query(
      `INSERT INTO stock_transaction (product_id, transaction_type, quantity_change, notes, created_at) 
       VALUES ($1, $2, $3, $4, NOW()) 
       RETURNING *`,
      [product_id, 'IN', quantity, notes || null]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Stock added successfully',
      data: {
        product_id,
        previous_stock: currentStock,
        quantity_added: quantity,
        new_stock: updateResult.rows[0].stock,
        transaction: logResult.rows[0],
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

// Remove stock (stock out)
const removeStockOut = async (req, res, next) => {
  const { product_id, quantity, notes } = req.body;

  if (!product_id || !quantity || quantity <= 0) {
    return res.status(400).json({
      success: false,
      message: 'product_id and positive quantity are required',
      data: null,
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Check if product exists and has sufficient stock
    const productCheck = await client.query(
      'SELECT id, stock FROM product WHERE id = $1',
      [product_id]
    );

    if (productCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    const currentStock = productCheck.rows[0].stock;

    if (currentStock < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${currentStock}, Requested: ${quantity}`,
        data: {
          product_id,
          current_stock: currentStock,
          requested_quantity: quantity,
        },
      });
    }

    // Update product stock
    const updateResult = await client.query(
      'UPDATE product SET stock = stock - $1 WHERE id = $2 RETURNING *',
      [quantity, product_id]
    );

    // Log transaction
    const logResult = await client.query(
      `INSERT INTO stock_transaction (product_id, transaction_type, quantity_change, notes, created_at) 
       VALUES ($1, $2, $3, $4, NOW()) 
       RETURNING *`,
      [product_id, 'OUT', quantity, notes || null]
    );

    await client.query('COMMIT');

    const lowStockThreshold = process.env.LOW_STOCK_THRESHOLD || 10;
    const newStock = updateResult.rows[0].stock;

    res.status(201).json({
      success: true,
      message: 'Stock removed successfully',
      data: {
        product_id,
        previous_stock: currentStock,
        quantity_removed: quantity,
        new_stock: newStock,
        low_stock: newStock < lowStockThreshold ? true : false,
        low_stock_threshold: lowStockThreshold,
        transaction: logResult.rows[0],
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

// Get stock history/report
const getStockHistory = async (req, res, next) => {
  const { product_id, movement_type, limit = 100, offset = 0 } = req.query;

  try {
    let query = `
      SELECT 
        st.id,
        st.product_id,
        p.name as product_name,
        st.transaction_type as movement_type,
        st.quantity_change as quantity,
        st.notes,
        st.created_at
      FROM stock_transaction st
      JOIN product p ON st.product_id = p.id
      WHERE 1=1
    `;

    const params = [];

    if (product_id) {
      query += ` AND st.product_id = $${params.length + 1}`;
      params.push(product_id);
    }

    if (movement_type) {
      query += ` AND st.transaction_type = $${params.length + 1}`;
      params.push(movement_type);
    }

    query += ` ORDER BY st.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM stock_transaction WHERE 1=1';
    const countParams = [];

    if (product_id) {
      countQuery += ` AND product_id = $${countParams.length + 1}`;
      countParams.push(product_id);
    }

    if (movement_type) {
      countQuery += ` AND transaction_type = $${countParams.length + 1}`;
      countParams.push(movement_type);
    }

    const countResult = await pool.query(countQuery, countParams);
    const totalRecords = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      message: 'Stock history retrieved successfully',
      data: result.rows,
      pagination: {
        total: totalRecords,
        limit: parseInt(limit),
        offset: parseInt(offset),
        page: Math.floor(parseInt(offset) / parseInt(limit)) + 1,
        pages: Math.ceil(totalRecords / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  addStockIn,
  removeStockOut,
  getStockHistory,
};
