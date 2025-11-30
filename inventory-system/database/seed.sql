INSERT INTO category(name) VALUES ('Beverages'), ('Snacks'), ('Stationery');

INSERT INTO product(name, category_id, cost_price, selling_price, stock, supplier)
VALUES
('Coca Cola 500ml', 1, 20, 30, 50, 'Coca Cola Distribution'),
('Pepsi 500ml', 1, 19, 29, 32, 'PepsiCo'),
('Lays Chips 50g', 2, 10, 20, 100, 'Lays Supplier'),
('Pen - Blue', 3, 5, 10, 200, 'OfficeMart');
