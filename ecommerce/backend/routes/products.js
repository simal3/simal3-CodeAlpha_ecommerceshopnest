const express = require('express');
const router = express.Router();
const db = require('../database');
const { requireAdmin } = require('../middleware/auth');

// GET /api/products — list all (with optional search & category filter)
router.get('/', (req, res) => {
  const { search, category } = req.query;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (search) {
    query += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch products.' });
    res.json({ products: rows });
  });
});

// GET /api/products/categories
router.get('/categories', (req, res) => {
  db.all('SELECT DISTINCT category FROM products ORDER BY category', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch categories.' });
    res.json({ categories: rows.map(r => r.category) });
  });
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  db.get('SELECT * FROM products WHERE id = ?', [req.params.id], (err, row) => {
    if (err || !row) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product: row });
  });
});

// POST /api/products (admin)
router.post('/', requireAdmin, (req, res) => {
  const { name, description, price, stock, category, image } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required.' });

  db.run(
    'INSERT INTO products (name, description, price, stock, category, image) VALUES (?,?,?,?,?,?)',
    [name, description, price, stock || 0, category, image || 'default.jpg'],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to add product.' });
      db.get('SELECT * FROM products WHERE id = ?', [this.lastID], (e, row) => {
        res.status(201).json({ product: row });
      });
    }
  );
});

// PUT /api/products/:id (admin)
router.put('/:id', requireAdmin, (req, res) => {
  const { name, description, price, stock, category, image } = req.body;
  db.run(
    'UPDATE products SET name=?, description=?, price=?, stock=?, category=?, image=? WHERE id=?',
    [name, description, price, stock, category, image, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to update product.' });
      if (this.changes === 0) return res.status(404).json({ error: 'Product not found.' });
      res.json({ message: 'Product updated.' });
    }
  );
});

// DELETE /api/products/:id (admin)
router.delete('/:id', requireAdmin, (req, res) => {
  db.run('DELETE FROM products WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: 'Failed to delete product.' });
    res.json({ message: 'Product deleted.' });
  });
});

module.exports = router;
