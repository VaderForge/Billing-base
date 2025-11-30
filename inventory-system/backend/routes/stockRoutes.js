const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');

// POST stock in
router.post('/in', stockController.addStockIn);

// POST stock out
router.post('/out', stockController.removeStockOut);

// GET stock history
router.get('/history', stockController.getStockHistory);

module.exports = router;
