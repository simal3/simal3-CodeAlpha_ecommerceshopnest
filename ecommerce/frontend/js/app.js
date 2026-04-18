/* ─────────────────────────────────────────────
   ShopNest — Frontend App Logic
───────────────────────────────────────────── */

// ── State ──────────────────────────────────────────
let currentUser = null;
let cart = JSON.parse(localStorage.getItem('shopnest_cart') || '[]');

// Product emojis map by category
const EMOJI = {
  Electronics: ['🎧','⌨️','⌚','📱','💻','🖥️'],
  Accessories: ['👜','👛','🎒','💼'],
  Footwear: ['👟','👠','🥿','👞'],
  Sports: ['🏋️','🧘','⚽','🏊'],
  Lifestyle: ['✨','🌿','☕','🕯️'],
  default: ['📦','🛍️','🎁','⭐']
};

function getEmoji(category, id) {
  const list = EMOJI[category] || EMOJI.default;
  return list[id % list.length];
}

// ── Page Navigation ────────────────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(`page-${name}`);
  if (page) {
    page.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // Load content for each page
  const loaders = {
    home: loadFeatured,
    products: loadProducts,
    cart: renderCart,
    orders: loadOrders,
    checkout: renderCheckout,
  };
  if (loaders[name]) loaders[name]();
}

// ── Toast ──────────────────────────────────────────
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => t.className = 'toast', 3000);
}

// ── Auth ───────────────────────────────────────────
async function checkAuth() {
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    if (data.user) setUser(data.user);
  } catch {}
}

function setUser(user) {
  currentUser = user;
  document.getElementById('auth-btns').style.display = 'none';
  document.getElementById('user-menu').style.display = 'flex';
  document.getElementById('user-greeting').textContent = `Hi, ${user.name.split(' ')[0]} 👋`;
  document.getElementById('nav-orders').style.display = 'inline';
}

function clearUser() {
  currentUser = null;
  document.getElementById('auth-btns').style.display = 'flex';
  document.getElementById('user-menu').style.display = 'none';
  document.getElementById('nav-orders').style.display = 'none';
}

async function register() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const errEl = document.getElementById('register-error');

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = data.error; errEl.classList.add('show'); return; }
    errEl.classList.remove('show');
    setUser(data.user);
    showToast('Account created! Welcome 🎉', 'success');
    showPage('home');
  } catch { errEl.textContent = 'Something went wrong.'; errEl.classList.add('show'); }
}

async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = data.error; errEl.classList.add('show'); return; }
    errEl.classList.remove('show');
    setUser(data.user);
    showToast('Welcome back! 👋', 'success');
    showPage('home');
  } catch { errEl.textContent = 'Something went wrong.'; errEl.classList.add('show'); }
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  clearUser();
  cart = [];
  saveCart();
  updateCartBadge();
  showPage('home');
  showToast('Logged out successfully.');
}

// ── Products ───────────────────────────────────────
async function loadFeatured() {
  const res = await fetch('/api/products');
  const data = await res.json();
  const grid = document.getElementById('featured-grid');
  grid.innerHTML = data.products.slice(0, 4).map(p => productCard(p)).join('');
}

async function loadProducts() {
  const search = document.getElementById('search-input')?.value || '';
  const category = document.getElementById('category-filter')?.value || '';
  let url = `/api/products?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`;
  const res = await fetch(url);
  const data = await res.json();
  document.getElementById('products-grid').innerHTML = data.products.map(p => productCard(p)).join('');

  // Populate categories
  const catRes = await fetch('/api/products/categories');
  const catData = await catRes.json();
  const sel = document.getElementById('category-filter');
  if (sel && sel.options.length <= 1) {
    catData.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c; opt.textContent = c;
      sel.appendChild(opt);
    });
  }
}

function filterCategory(cat) {
  showPage('products');
  setTimeout(() => {
    const sel = document.getElementById('category-filter');
    if (sel) sel.value = cat;
    searchProducts();
  }, 100);
}

function searchProducts() {
  loadProducts();
}

function productCard(p) {
  const emoji = getEmoji(p.category, p.id);
  let stockLabel = `${p.stock} in stock`;
  let stockClass = '';
  if (p.stock === 0) { stockLabel = 'Out of stock'; stockClass = 'out'; }
  else if (p.stock <= 5) { stockLabel = `Only ${p.stock} left!`; stockClass = 'low'; }

  return `
  <div class="product-card" onclick="viewProduct(${p.id})">
    <span class="stock-badge ${stockClass}">${stockLabel}</span>
    <div class="product-emoji">${emoji}</div>
    <div class="product-info">
      <div class="product-category">${p.category || 'General'}</div>
      <div class="product-name">${p.name}</div>
      <div class="product-desc">${p.description || ''}</div>
      <div class="product-footer">
        <span class="product-price">$${parseFloat(p.price).toFixed(2)}</span>
        <button class="add-btn" onclick="event.stopPropagation(); addToCart(${p.id}, '${p.name.replace(/'/g,"\\'")}', ${p.price}, '${p.category}', ${p.stock})" ${p.stock === 0 ? 'disabled style="opacity:0.4;cursor:not-allowed"' : ''}>+</button>
      </div>
    </div>
  </div>`;
}

async function viewProduct(id) {
  const res = await fetch(`/api/products/${id}`);
  const data = await res.json();
  const p = data.product;
  const emoji = getEmoji(p.category, p.id);

  document.getElementById('product-detail-content').innerHTML = `
    <div>
      <button class="back-btn" onclick="history.back()">← Back</button>
      <div class="detail-container">
        <div class="detail-emoji">${emoji}</div>
        <div class="detail-info">
          <div class="detail-category">${p.category || 'General'}</div>
          <h1>${p.name}</h1>
          <div class="detail-price">$${parseFloat(p.price).toFixed(2)}</div>
          <p class="detail-desc">${p.description || 'No description available.'}</p>
          <p class="detail-stock">${p.stock > 0 ? `✅ ${p.stock} units in stock` : '❌ Out of stock'}</p>
          ${p.stock > 0 ? `
          <div class="detail-actions">
            <div class="qty-control">
              <button onclick="changeDetailQty(-1)">−</button>
              <span id="detail-qty">1</span>
              <button onclick="changeDetailQty(1, ${p.stock})">+</button>
            </div>
            <button class="btn-primary" onclick="addToCartMulti(${p.id}, '${p.name.replace(/'/g,"\\'")}', ${p.price}, '${p.category}', ${p.stock})">Add to Cart</button>
          </div>` : ''}
        </div>
      </div>
    </div>`;
  showPage('product-detail');
}

function changeDetailQty(delta, max = 99) {
  const el = document.getElementById('detail-qty');
  let q = parseInt(el.textContent) + delta;
  if (q < 1) q = 1;
  if (q > max) q = max;
  el.textContent = q;
}

function addToCartMulti(id, name, price, category, stock) {
  const qty = parseInt(document.getElementById('detail-qty').textContent);
  for (let i = 0; i < qty; i++) addToCart(id, name, price, category, stock, false);
  showToast(`${qty}x ${name} added to cart 🛒`, 'success');
  updateCartBadge();
}

// ── Cart ───────────────────────────────────────────
function saveCart() {
  localStorage.setItem('shopnest_cart', JSON.stringify(cart));
}

function updateCartBadge() {
  const total = cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById('cart-badge').textContent = total;
}

function addToCart(id, name, price, category, stock, notify = true) {
  const existing = cart.find(i => i.product_id === id);
  const inCart = existing ? existing.quantity : 0;
  if (inCart >= stock) { showToast('Max stock reached!', 'error'); return; }

  if (existing) existing.quantity++;
  else cart.push({ product_id: id, name, price, category, stock, quantity: 1 });

  saveCart();
  updateCartBadge();
  if (notify) showToast(`${name} added to cart 🛒`, 'success');
}

function removeFromCart(id) {
  cart = cart.filter(i => i.product_id !== id);
  saveCart();
  updateCartBadge();
  renderCart();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.product_id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) return removeFromCart(id);
  if (item.quantity > item.stock) item.quantity = item.stock;
  saveCart();
  updateCartBadge();
  renderCart();
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const summary = document.getElementById('cart-summary');
  if (!container || !summary) return;

  if (cart.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🛒</div><h3>Your cart is empty</h3><p>Add some products to get started</p><br/><button class="btn-primary" onclick="showPage('products')">Browse Products</button></div>`;
    summary.innerHTML = '';
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-emoji">${getEmoji(item.category, item.product_id)}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</div>
      </div>
      <div class="cart-item-controls">
        <button onclick="changeQty(${item.product_id}, -1)">−</button>
        <span>${item.quantity}</span>
        <button onclick="changeQty(${item.product_id}, 1)">+</button>
        <button class="remove-btn" onclick="removeFromCart(${item.product_id})">🗑</button>
      </div>
    </div>`).join('');

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal > 100 ? 0 : 9.99;
  const total = subtotal + shipping;

  summary.innerHTML = `
    <h3>Order Summary</h3>
    <div class="summary-row"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
    <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'FREE 🎉' : '$' + shipping.toFixed(2)}</span></div>
    <div class="summary-total"><span>Total</span><span>$${total.toFixed(2)}</span></div>
    <br/>
    <button class="btn-primary full" onclick="goCheckout()">Proceed to Checkout</button>`;
}

function goCheckout() {
  if (!currentUser) { showToast('Please login to checkout', 'error'); showPage('login'); return; }
  showPage('checkout');
}

function renderCheckout() {
  const summary = document.getElementById('checkout-summary');
  if (!summary) return;
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal > 100 ? 0 : 9.99;
  const total = subtotal + shipping;

  summary.innerHTML = `
    <h3>Your Order (${cart.length} item${cart.length > 1 ? 's' : ''})</h3>
    ${cart.map(i => `<div class="summary-row"><span>${getEmoji(i.category, i.product_id)} ${i.name} ×${i.quantity}</span><span>$${(i.price * i.quantity).toFixed(2)}</span></div>`).join('')}
    <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : '$' + shipping.toFixed(2)}</span></div>
    <div class="summary-total"><span>Total</span><span>$${total.toFixed(2)}</span></div>`;
}

async function placeOrder() {
  if (!currentUser) { showToast('Please login first.', 'error'); return; }
  const address = document.getElementById('checkout-address').value.trim();
  if (!address) { showToast('Please enter your delivery address.', 'error'); return; }
  if (cart.length === 0) { showToast('Your cart is empty.', 'error'); return; }

  try {
    const res = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart.map(i => ({ product_id: i.product_id, quantity: i.quantity })), address })
    });
    const data = await res.json();
    if (!res.ok) { showToast(data.error, 'error'); return; }

    cart = []; saveCart(); updateCartBadge();
    showToast('Order placed successfully! 🎉', 'success');
    showPage('orders');
  } catch { showToast('Failed to place order.', 'error'); }
}

// ── Orders ─────────────────────────────────────────
async function loadOrders() {
  if (!currentUser) { showPage('login'); return; }
  const res = await fetch('/api/orders');
  const data = await res.json();
  const container = document.getElementById('orders-list');

  if (data.orders.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">📦</div><h3>No orders yet</h3><p>Your order history will appear here</p><br/><button class="btn-primary" onclick="showPage('products')">Start Shopping</button></div>`;
    return;
  }

  container.innerHTML = data.orders.map(o => `
    <div class="order-card">
      <div class="order-header">
        <span class="order-id">Order #${o.id}</span>
        <span class="order-status status-${o.status}">${o.status}</span>
      </div>
      <div class="order-items-list">${o.items ? o.items.map(i => `${i.name} ×${i.quantity}`).join(', ') : '—'}</div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="order-total">Total: $${parseFloat(o.total).toFixed(2)}</span>
        <span class="order-date">${new Date(o.created_at).toLocaleDateString('en-US', {year:'numeric',month:'short',day:'numeric'})}</span>
      </div>
      <div class="order-date" style="margin-top:0.4rem; font-size:0.8rem;">📍 ${o.address}</div>
    </div>`).join('');
}

// ── Init ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  checkAuth();
  showPage('home');
});

// Handle browser back button
window.addEventListener('popstate', () => showPage('home'));
