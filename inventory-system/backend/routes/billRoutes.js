const express = require('express');
const router = express.Router();
const billController = require('../controllers/billController');

// POST create new invoice
router.post('/create', billController.createInvoice);

// GET all invoices
router.get('/', billController.getAllInvoices);

// GET invoice details
router.get('/:id', billController.getInvoiceById);

// PUT update invoice status
router.put('/:id', billController.updateInvoice);

// DELETE invoice
router.delete('/:id', billController.deleteInvoice);

// GET sales summary
router.get('/summary/analytics', billController.getSalesSummary);

module.exports = router;
