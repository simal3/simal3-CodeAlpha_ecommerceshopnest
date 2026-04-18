# 🛍️ ShopNest — E-commerce Store
### CodeAlpha Full Stack Internship — Task 1

---

## 📋 Project Overview
A full-stack e-commerce web application built with **Node.js + Express.js** backend and a pure **HTML/CSS/JS** frontend. Uses **SQLite** as the database (zero configuration required).

### ✅ Features Implemented
- 🛍️ **Product Listings** — Grid view with search & category filters
- 📄 **Product Details Page** — Full product info with quantity selector
- 🛒 **Shopping Cart** — Add/remove, adjust quantities, persistent in localStorage
- 🔐 **User Registration & Login** — Session-based auth with bcrypt password hashing
- 📦 **Order Processing** — Place orders, stock auto-deducted
- 📋 **Order History** — View all past orders with status
- 🌱 **Pre-seeded Database** — 8 sample products across 5 categories

---

## 🗂️ Project Structure
```
CodeAlpha_EcommerceStore/
├── server.js                  # Main Express server
├── package.json
├── database.db                # SQLite DB (auto-created on first run)
├── backend/
│   ├── database.js            # DB init & seeding
│   ├── middleware/
│   │   └── auth.js            # Auth middleware
│   └── routes/
│       ├── auth.js            # Register, Login, Logout
│       ├── products.js        # CRUD for products
│       └── orders.js          # Place & view orders
└── frontend/
    ├── index.html             # Single-page app shell
    ├── css/
    │   └── style.css          # Full styling
    └── js/
        └── app.js             # All frontend logic
```

---

## 🚀 Setup & Run

### Prerequisites
- Node.js (v16 or higher)
- npm

### Installation Steps

```bash
# 1. Clone / navigate to project
cd CodeAlpha_EcommerceStore

# 2. Install dependencies
npm install

# 3. Start the server
npm start

# For development with auto-restart:
npm run dev
```

### 4. Open in Browser
```
http://localhost:3000
```

The database and 8 sample products are **auto-created** on first run. No manual DB setup needed!

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| POST | `/api/auth/logout` | Logout user |
| GET  | `/api/auth/me` | Get current user |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | List all products (supports `?search=&category=`) |
| GET | `/api/products/categories` | Get all categories |
| GET | `/api/products/:id` | Get single product |
| POST | `/api/products` | Add product (admin only) |
| PUT | `/api/products/:id` | Update product (admin only) |
| DELETE | `/api/products/:id` | Delete product (admin only) |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders` | Place a new order |
| GET | `/api/orders` | Get user's orders |
| GET | `/api/orders/:id` | Get specific order |

---

## 🛠️ Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | SQLite (via sqlite3) |
| Auth | express-session + bcryptjs |

---

## 📸 Pages
1. **Home** — Hero section + featured products + category browsing
2. **Shop** — All products with search & filter
3. **Product Detail** — Full product view with quantity selector
4. **Cart** — Review items, update quantities
5. **Checkout** — Enter address, place order
6. **My Orders** — Order history with status
7. **Login / Register** — Auth forms

---

## 👤 Author
Built for CodeAlpha Full Stack Development Internship — Task 1
