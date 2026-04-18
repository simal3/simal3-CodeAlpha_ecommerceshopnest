const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../database');

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ error: 'All fields are required.' });

  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  const hash = bcrypt.hashSync(password, 10);

  db.run(
    'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
    [name.trim(), email.toLowerCase().trim(), hash],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE'))
          return res.status(409).json({ error: 'Email already registered.' });
        return res.status(500).json({ error: 'Registration failed.' });
      }

      db.get('SELECT id, name, email, role FROM users WHERE id = ?', [this.lastID], (err, user) => {
        req.session.user = user;
        res.status(201).json({ message: 'Registered successfully!', user });
      });
    }
  );
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: 'Email and password required.' });

  db.get('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()], (err, user) => {
    if (err || !user)
      return res.status(401).json({ error: 'Invalid email or password.' });

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid)
      return res.status(401).json({ error: 'Invalid email or password.' });

    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.json({ message: 'Login successful!', user: req.session.user });
  });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (req.session && req.session.user)
    return res.json({ user: req.session.user });
  res.status(401).json({ user: null });
});

module.exports = router;
