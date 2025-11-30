const app = require('./app');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  Inventory Management System Started    ║
╚════════════════════════════════════════╝
  
  📍 Server running on: http://localhost:${PORT}
  🗄️  Database: ${process.env.DB_NAME}
  🔧 Environment: ${process.env.NODE_ENV || 'development'}
  
  Available Endpoints:
  ├─ GET    /api/health          → Health check
  ├─ GET    /api/categories      → List categories
  ├─ POST   /api/categories      → Add category
  ├─ PUT    /api/categories/:id  → Update category
  ├─ DELETE /api/categories/:id  → Delete category
  │
  ├─ GET    /api/products        → List products
  ├─ POST   /api/products        → Create product
  ├─ GET    /api/products/:id    → Get product
  ├─ PUT    /api/products/:id    → Update product
  ├─ DELETE /api/products/:id    → Delete product
  │
  ├─ POST   /api/stock/in        → Add stock
  ├─ POST   /api/stock/out       → Remove stock
  └─ GET    /api/stock/history   → Stock history

  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});
