const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '../database.db');

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('✅ Connected to SQLite database.');
    initDB();
  }
});

function initDB() {
  db.serialize(() => {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Products table
    db.run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0,
      category TEXT,
      image TEXT DEFAULT 'default.jpg',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Orders table
    db.run(`CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`);

    // Order items table
    db.run(`CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )`);

    // Seed products if empty
    db.get('SELECT COUNT(*) as count FROM products', (err, row) => {
      if (!err && row.count === 0) {
        seedProducts();
      }
    });
  });
}

function seedProducts() {
  const products = [
    ['Wireless Headphones Pro', 'Premium noise-cancelling wireless headphones with 30hr battery life.', 129.99, 50, 'Electronics', 'headphones.jpg'],
    ['Mechanical Keyboard RGB', 'Tactile mechanical switches with full RGB backlight and USB-C.', 89.99, 30, 'Electronics', 'keyboard.jpg'],
    ['Minimalist Leather Wallet', 'Slim RFID-blocking genuine leather wallet. Holds 8 cards.', 39.99, 100, 'Accessories', 'wallet.jpg'],
    ['Running Shoes X9', 'Lightweight breathable running shoes with memory foam insole.', 74.99, 45, 'Footwear', 'shoes.jpg'],
    ['Smart Watch Series 5', 'Health & fitness tracker with GPS, heart rate, and sleep monitoring.', 199.99, 25, 'Electronics', 'watch.jpg'],
    ['Stainless Steel Bottle', '1L vacuum-insulated keeps drinks cold 24hr, hot 12hr.', 34.99, 80, 'Lifestyle', 'bottle.jpg'],
    ['Yoga Mat Premium', 'Non-slip 6mm thick eco-friendly TPE yoga mat with carry strap.', 49.99, 60, 'Sports', 'yoga.jpg'],
    ['Backpack Urban 30L', 'Waterproof laptop backpack with USB charging port and hidden pockets.', 69.99, 40, 'Accessories', 'backpack.jpg'],
  ];

  const stmt = db.prepare(
    'INSERT INTO products (name, description, price, stock, category, image) VALUES (?, ?, ?, ?, ?, ?)'
  );
  products.forEach(p => stmt.run(p));
  stmt.finalize();
  console.log('🌱 Products seeded successfully.');
}

module.exports = db;
