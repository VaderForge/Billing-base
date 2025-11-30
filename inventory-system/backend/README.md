# Inventory Management System - Backend API

A complete, production-ready inventory management backend built with Node.js, Express, and PostgreSQL.

## 📋 Project Structure

```
backend/
├── config/
│   └── db.js              # Database connection pool
├── controllers/
│   ├── categoryController.js
│   ├── productController.js
│   └── stockController.js
├── routes/
│   ├── categoryRoutes.js
│   ├── productRoutes.js
│   └── stockRoutes.js
├── middleware/
│   └── errorHandler.js
├── .env                   # Environment variables
├── app.js                 # Express app configuration
├── server.js              # Server startup
└── package.json
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Update .env File

Edit `backend/.env` with your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=inventory_db
PORT=5000
NODE_ENV=development
LOW_STOCK_THRESHOLD=10
```

### 3. Setup Database

First, ensure PostgreSQL is running, then create the database and tables:

```bash
# Using psql terminal
psql -U postgres

# Inside psql:
CREATE DATABASE inventory_db;
\c inventory_db
\i database/schema.sql
\i database/seed.sql
\q
```

### 4. Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

You should see:
```
╔════════════════════════════════════════╗
║  Inventory Management System Started    ║
╚════════════════════════════════════════╝
  
  📍 Server running on: http://localhost:5000
  🗄️  Database: inventory_db
  🔧 Environment: development
```

## 📡 API Endpoints

### Health Check
```
GET /api/health
```

### 📦 Category Management

```
GET    /api/categories              → Get all categories
POST   /api/categories              → Add new category
PUT    /api/categories/:id          → Update category name
DELETE /api/categories/:id          → Delete category
```

### 🛍️ Product Management

```
GET    /api/products                → Get all products (with category info)
POST   /api/products                → Create new product
GET    /api/products/:id            → Get single product details
PUT    /api/products/:id            → Update product (name, price, stock)
DELETE /api/products/:id            → Delete product
```

### 📊 Stock Management

```
POST   /api/stock/in                → Add stock (stock IN)
POST   /api/stock/out               → Remove stock (stock OUT)
GET    /api/stock/history           → Get stock movement history
```

## 🧪 Testing with Postman

### 1. Create a Category
**POST** `http://localhost:5000/api/categories`

```json
{
  "name": "Electronics"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Category added successfully",
  "data": {
    "id": 1,
    "name": "Electronics"
  }
}
```

---

### 2. Create a Product
**POST** `http://localhost:5000/api/products`

```json
{
  "name": "Laptop",
  "description": "Gaming Laptop",
  "price": 999.99,
  "stock": 50,
  "category_id": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": 1,
    "name": "Laptop",
    "description": "Gaming Laptop",
    "price": 999.99,
    "stock": 50,
    "category_id": 1
  }
}
```

---

### 3. Get All Products
**GET** `http://localhost:5000/api/products`

**Response:**
```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "Laptop",
      "description": "Gaming Laptop",
      "price": 999.99,
      "stock": 50,
      "category_id": 1,
      "category_name": "Electronics",
      "low_stock": false
    }
  ]
}
```

---

### 4. Add Stock (Stock IN)
**POST** `http://localhost:5000/api/stock/in`

```json
{
  "product_id": 1,
  "quantity": 25,
  "notes": "Shipment received from supplier"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Stock added successfully",
  "data": {
    "product_id": 1,
    "previous_stock": 50,
    "quantity_added": 25,
    "new_stock": 75,
    "transaction": {
      "id": 1,
      "product_id": 1,
      "movement_type": "IN",
      "quantity": 25,
      "notes": "Shipment received from supplier",
      "created_at": "2024-11-30T10:30:00Z"
    }
  }
}
```

---

### 5. Remove Stock (Stock OUT)
**POST** `http://localhost:5000/api/stock/out`

```json
{
  "product_id": 1,
  "quantity": 10,
  "notes": "Sold to customer"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Stock removed successfully",
  "data": {
    "product_id": 1,
    "previous_stock": 75,
    "quantity_removed": 10,
    "new_stock": 65,
    "low_stock": false,
    "low_stock_threshold": 10,
    "transaction": {
      "id": 2,
      "product_id": 1,
      "movement_type": "OUT",
      "quantity": 10,
      "notes": "Sold to customer",
      "created_at": "2024-11-30T10:35:00Z"
    }
  }
}
```

---

### 6. Get Stock History
**GET** `http://localhost:5000/api/stock/history?product_id=1&limit=10&offset=0`

**Response:**
```json
{
  "success": true,
  "message": "Stock history retrieved successfully",
  "data": [
    {
      "id": 2,
      "product_id": 1,
      "product_name": "Laptop",
      "movement_type": "OUT",
      "quantity": 10,
      "notes": "Sold to customer",
      "created_at": "2024-11-30T10:35:00Z"
    },
    {
      "id": 1,
      "product_id": 1,
      "product_name": "Laptop",
      "movement_type": "IN",
      "quantity": 25,
      "notes": "Shipment received from supplier",
      "created_at": "2024-11-30T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 2,
    "limit": 10,
    "offset": 0,
    "page": 1,
    "pages": 1
  }
}
```

---

### 7. Update Product
**PUT** `http://localhost:5000/api/products/1`

```json
{
  "name": "Gaming Laptop Pro",
  "description": "High-end Gaming Laptop",
  "price": 1299.99,
  "stock": 65,
  "category_id": 1
}
```

---

### 8. Delete Product
**DELETE** `http://localhost:5000/api/products/1`

---

## 🎯 Key Features

✅ **Modular Architecture** - Clean separation of concerns (controllers, routes, middleware)
✅ **Error Handling** - Comprehensive error handling with meaningful messages
✅ **Database Transactions** - Stock movements use transactions for data consistency
✅ **Low Stock Alerts** - Automatic detection when stock falls below threshold
✅ **Stock Tracking** - Complete audit trail of all stock movements
✅ **Request Validation** - Input validation on all endpoints
✅ **CORS Enabled** - Ready for frontend integration
✅ **Environment Configuration** - .env based configuration management

## 📝 Response Format

All API responses follow this standardized format:

```json
{
  "success": true/false,
  "message": "Descriptive message",
  "data": {}
}
```

## 🔒 Stock Movement Rules

- **Stock IN**: Always allowed, increases product stock
- **Stock OUT**: Only allowed if available stock ≥ requested quantity
- **Low Stock Flag**: Automatically triggered when stock < LOW_STOCK_THRESHOLD
- **Transaction Logging**: All movements are logged with timestamps

## 🛠️ Development

### Run in Development Mode
```bash
npm run dev
```

This uses `nodemon` to automatically restart the server on file changes.

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| DB_HOST | PostgreSQL host | localhost |
| DB_PORT | PostgreSQL port | 5432 |
| DB_USER | Database user | postgres |
| DB_PASSWORD | Database password | - |
| DB_NAME | Database name | inventory_db |
| PORT | Server port | 5000 |
| NODE_ENV | Environment | development |
| LOW_STOCK_THRESHOLD | Stock alert threshold | 10 |

## 📚 Database Schema

The system uses three main tables:

- **categories** - Product categories
- **products** - Product inventory
- **stock_movements** - Transaction audit log

(See `database/schema.sql` for full schema)

## ✨ Next Steps

1. Install dependencies: `npm install`
2. Configure `.env` file with your database credentials
3. Setup PostgreSQL database with schema
4. Start server: `npm run dev`
5. Test endpoints using Postman

## 🤝 Contributing

This is a complete backend system ready for production use with proper error handling, validation, and database transaction management.

---

**Happy Coding! 🎉**
