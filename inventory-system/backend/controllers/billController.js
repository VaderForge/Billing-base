const pool = require('../config/db');

/**
 * Generate a unique invoice number
 */
const generateInvoiceNumber = async () => {
  const result = await pool.query(
    "SELECT COUNT(*) as count FROM invoice WHERE invoice_date >= CURRENT_DATE"
  );
  const count = parseInt(result.rows[0].count) + 1;
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `INV-${date}-${String(count).padStart(4, '0')}`;
};

/**
 * Create a new invoice with items and auto-deduct stock
 */
const createInvoice = async (req, res, next) => {
  const { 
    customer_name, 
    customer_phone, 
    customer_email, 
    items, 
    tax_rate = 0, 
    discount_amount = 0,
    payment_method,
    notes 
  } = req.body;

  // Validation
  if (!customer_name || !items || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Customer name and items are required',
      data: null,
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Generate invoice number
    const invoiceNumber = await generateInvoiceNumber();

    // Validate and calculate totals
    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const productResult = await client.query(
        'SELECT id, name, selling_price, stock FROM product WHERE id = $1',
        [item.product_id]
      );

      if (productResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          message: `Product with ID ${item.product_id} not found`,
          data: null,
        });
      }

      const product = productResult.rows[0];

      // Check stock availability
      if (product.stock < item.quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`,
          data: null,
        });
      }

      const unitPrice = item.unit_price || product.selling_price;
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      validatedItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: unitPrice,
        line_total: lineTotal,
      });
    }

    // Calculate totals
    const taxAmount = (subtotal * tax_rate) / 100;
    const totalAmount = subtotal + taxAmount - discount_amount;

    // Create invoice
    const invoiceResult = await client.query(
      `INSERT INTO invoice 
       (invoice_number, customer_name, customer_phone, customer_email, subtotal, tax_rate, tax_amount, total_amount, discount_amount, payment_method, notes, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending') 
       RETURNING *`,
      [
        invoiceNumber,
        customer_name,
        customer_phone || null,
        customer_email || null,
        subtotal,
        tax_rate,
        taxAmount,
        totalAmount,
        discount_amount,
        payment_method || null,
        notes || null,
      ]
    );

    const invoiceId = invoiceResult.rows[0].id;

    // Insert invoice items and deduct stock
    const itemsData = [];
    for (const item of validatedItems) {
      // Insert invoice item
      const itemResult = await client.query(
        `INSERT INTO invoice_item 
         (invoice_id, product_id, quantity, unit_price, line_total) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING *`,
        [invoiceId, item.product_id, item.quantity, item.unit_price, item.line_total]
      );

      // Deduct stock from product
      await client.query(
        'UPDATE product SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );

      // Log stock movement as OUT
      await client.query(
        `INSERT INTO stock_transaction 
         (product_id, transaction_type, quantity_change, notes, created_at) 
         VALUES ($1, $2, $3, $4, NOW())`,
        [item.product_id, 'OUT', item.quantity, `Invoice: ${invoiceNumber}`]
      );

      itemsData.push(itemResult.rows[0]);
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Invoice created successfully',
      data: {
        invoice: invoiceResult.rows[0],
        items: itemsData,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * Get all invoices with pagination
 */
const getAllInvoices = async (req, res, next) => {
  const { limit = 20, offset = 0, status, customer_name } = req.query;

  try {
    let query = 'SELECT * FROM invoice WHERE 1=1';
    const params = [];

    if (status) {
      query += ` AND status = $${params.length + 1}`;
      params.push(status);
    }

    if (customer_name) {
      query += ` AND customer_name ILIKE $${params.length + 1}`;
      params.push(`%${customer_name}%`);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM invoice WHERE 1=1';
    const countParams = [];

    if (status) {
      countQuery += ` AND status = $${countParams.length + 1}`;
      countParams.push(status);
    }

    if (customer_name) {
      countQuery += ` AND customer_name ILIKE $${countParams.length + 1}`;
      countParams.push(`%${customer_name}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const totalRecords = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      message: 'Invoices retrieved successfully',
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

/**
 * Get invoice details with items
 */
const getInvoiceById = async (req, res, next) => {
  const { id } = req.params;

  try {
    const invoiceResult = await pool.query(
      'SELECT * FROM invoice WHERE id = $1',
      [id]
    );

    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found',
        data: null,
      });
    }

    const itemsResult = await pool.query(
      `SELECT ii.*, p.name as product_name, p.category_id 
       FROM invoice_item ii 
       JOIN product p ON ii.product_id = p.id 
       WHERE ii.invoice_id = $1 
       ORDER BY ii.created_at`,
      [id]
    );

    res.json({
      success: true,
      message: 'Invoice retrieved successfully',
      data: {
        invoice: invoiceResult.rows[0],
        items: itemsResult.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update invoice (mark as paid/cancelled)
 */
const updateInvoice = async (req, res, next) => {
  const { id } = req.params;
  const { status, payment_method } = req.body;

  if (!status || !['pending', 'paid', 'cancelled'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Valid status (pending, paid, cancelled) is required',
      data: null,
    });
  }

  try {
    const result = await pool.query(
      'UPDATE invoice SET status = $1, payment_method = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
      [status, payment_method || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Invoice updated successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete invoice (only if pending)
 */
const deleteInvoice = async (req, res, next) => {
  const { id } = req.params;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Check invoice status
    const invoiceResult = await client.query(
      'SELECT * FROM invoice WHERE id = $1',
      [id]
    );

    if (invoiceResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Invoice not found',
        data: null,
      });
    }

    const invoice = invoiceResult.rows[0];

    if (invoice.status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Can only delete pending invoices',
        data: null,
      });
    }

    // Get invoice items to restore stock
    const itemsResult = await client.query(
      'SELECT * FROM invoice_item WHERE invoice_id = $1',
      [id]
    );

    // Restore stock
    for (const item of itemsResult.rows) {
      await client.query(
        'UPDATE product SET stock = stock + $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );
    }

    // Delete invoice
    await client.query(
      'DELETE FROM invoice WHERE id = $1',
      [id]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Invoice deleted and stock restored',
      data: { invoice_id: id },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * Get sales summary/analytics
 */
const getSalesSummary = async (req, res, next) => {
  const { start_date, end_date } = req.query;

  try {
    let query = `
      SELECT 
        COUNT(DISTINCT id) as total_invoices,
        COUNT(DISTINCT customer_name) as unique_customers,
        SUM(subtotal) as total_sales,
        SUM(tax_amount) as total_tax,
        SUM(total_amount) as total_revenue,
        AVG(total_amount) as average_invoice_value,
        SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) as paid_amount,
        SUM(CASE WHEN status = 'pending' THEN total_amount ELSE 0 END) as pending_amount
      FROM invoice 
      WHERE 1=1
    `;
    const params = [];

    if (start_date) {
      query += ` AND invoice_date >= $${params.length + 1}`;
      params.push(start_date);
    }

    if (end_date) {
      query += ` AND invoice_date <= $${params.length + 1}`;
      params.push(end_date);
    }

    const result = await pool.query(query, params);

    res.json({
      success: true,
      message: 'Sales summary retrieved successfully',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
  getSalesSummary,
};
