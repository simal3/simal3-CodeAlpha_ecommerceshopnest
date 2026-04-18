const express = require('express');
const router = express.Router();
const db = require('../database');
const { requireAuth } = require('../middleware/auth');

// POST /api/orders — place order from cart
router.post('/', requireAuth, (req, res) => {
  const { items, address } = req.body; // items: [{product_id, quantity}]
  const userId = req.session.user.id;

  if (!items || items.length === 0)
    return res.status(400).json({ error: 'Cart is empty.' });
  if (!address)
    return res.status(400).json({ error: 'Delivery address is required.' });

  // Fetch product prices
  const ids = items.map(i => i.product_id);
  db.all(
    `SELECT * FROM products WHERE id IN (${ids.map(() => '?').join(',')})`,
    ids,
    (err, products) => {
      if (err) return res.status(500).json({ error: 'Failed to process order.' });

      // Validate stock and calc total
      let total = 0;
      const orderItems = [];

      for (const item of items) {
        const product = products.find(p => p.id === item.product_id);
        if (!product) return res.status(404).json({ error: `Product ${item.product_id} not found.` });
        if (product.stock < item.quantity)
          return res.status(400).json({ error: `Insufficient stock for "${product.name}".` });
        total += product.price * item.quantity;
        orderItems.push({ product, quantity: item.quantity, price: product.price });
      }

      // Insert order
      db.run(
        'INSERT INTO orders (user_id, total, address) VALUES (?, ?, ?)',
        [userId, total.toFixed(2), address],
        function (err) {
          if (err) return res.status(500).json({ error: 'Failed to create order.' });
          const orderId = this.lastID;

          // Insert order items & update stock
          const stmt = db.prepare(
            'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?,?,?,?)'
          );
          orderItems.forEach(({ product, quantity, price }) => {
            stmt.run([orderId, product.id, quantity, price]);
            db.run('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, product.id]);
          });
          stmt.finalize();

          res.status(201).json({
            message: 'Order placed successfully!',
            order: { id: orderId, total: total.toFixed(2), status: 'pending' }
          });
        }
      );
    }
  );
});

// GET /api/orders — user's own orders
router.get('/', requireAuth, (req, res) => {
  const userId = req.session.user.id;
  db.all(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [userId],
    (err, orders) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch orders.' });

      if (orders.length === 0) return res.json({ orders: [] });

      // Fetch items for each order
      const orderIds = orders.map(o => o.id);
      db.all(
        `SELECT oi.*, p.name, p.image FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id IN (${orderIds.map(() => '?').join(',')})`,
        orderIds,
        (err, items) => {
          const result = orders.map(order => ({
            ...order,
            items: items.filter(i => i.order_id === order.id)
          }));
          res.json({ orders: result });
        }
      );
    }
  );
});

// GET /api/orders/:id
router.get('/:id', requireAuth, (req, res) => {
  const userId = req.session.user.id;
  db.get(
    'SELECT * FROM orders WHERE id = ? AND user_id = ?',
    [req.params.id, userId],
    (err, order) => {
      if (err || !order) return res.status(404).json({ error: 'Order not found.' });

      db.all(
        `SELECT oi.*, p.name, p.image FROM order_items oi
         JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?`,
        [order.id],
        (err, items) => {
          res.json({ order: { ...order, items } });
        }
      );
    }
  );
});

module.exports = router;
