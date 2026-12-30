/* AgriConnect application logic — state persistence, filtering, cart, auth, and dashboards */
(function () {
  const STORAGE_KEY = 'agriconnect_state_v1';

  const defaultState = () => ({
    cart: [],
    wishlist: ['p-2', 'p-4'],
    currentUser: null,
    users: { customers: [], farmers: [] },
    products: JSON.parse(JSON.stringify(window.AGRICONNECT_SEED.products)),
    customerOrders: JSON.parse(JSON.stringify(window.AGRICONNECT_SEED.customerOrders)),
    farmerOrders: JSON.parse(JSON.stringify(window.AGRICONNECT_SEED.farmerOrders))
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let activeCategory = 'All';
  let searchQuery = '';
  let uploadedImageDataUrl = '';
  let currentPage = 'home';

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* Ignore storage quota errors in private browsing */
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateToday() {
    return new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function getGreeting() {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function renderStars(rating) {
    const full = Math.round(rating || 4.8);
    return '★'.repeat(Math.min(5, full)) + '☆'.repeat(Math.max(0, 5 - full));
  }

  function statusBadgeHtml(status) {
    const map = {
      delivered: '<span class="status-badge delivered">✓ Delivered</span>',
      transit: '<span class="status-badge transit">🚚 In Transit</span>',
      pending: '<span class="status-badge pending">⏳ Pending</span>',
      cancelled: '<span class="status-badge cancelled">✗ Cancelled</span>'
    };
    return map[status] || map.pending;
  }

  /* ─── ROUTER ─── */
  function goTo(page) {
    currentPage = page;
    closeMobileDrawer();
    document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
    const el = document.getElementById('page-' + page);
    if (el) {
      el.classList.add('active');
      window.scrollTo(0, 0);
    }
    if (page === 'home') {
      renderStorefront();
    } else if (page === 'customer-dashboard') {
      renderCustomerDashboard();
    } else if (page === 'farmer-dashboard') {
      renderFarmerDashboard();
    }
    initReveal();
  }

  /* ─── STOREFRONT RENDERING & FILTERING ─── */
  function getFilteredProducts() {
    return state.products.filter((p) => {
      if (p.status !== 'active') return false;
      const matchesCat = activeCategory === 'All' || p.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.farmer.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }

  function productCardHtml(p, isBig) {
    const wished = state.wishlist.includes(p.id);
    const tagHtml = p.tag
      ? `<span class="ptag ${escapeHtml(p.tagClass || 'o')}">${escapeHtml(p.tag)}</span>`
      : '';
    return `
      <div class="pcard ${isBig ? 'big' : ''} reveal vis" data-id="${escapeHtml(p.id)}">
        <div class="pcard-img">
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          ${tagHtml}
          <button type="button" class="pwish ${wished ? 'active' : ''}" aria-label="Toggle wishlist for ${escapeHtml(p.name)}" onclick="toggleWishlist('${escapeHtml(p.id)}')">${wished ? '♥' : '♡'}</button>
        </div>
        <div class="pinfo">
          <div class="pfarmer">${escapeHtml(p.farmer)}</div>
          <div class="pname">${escapeHtml(p.name)}</div>
          <div class="prat"><span class="stars">${renderStars(p.rating)}</span><span>${p.rating.toFixed(1)} (${p.reviews})</span></div>
          <div class="pfooter">
            <div><span class="pprice">₹${p.price}</span><span class="punit"> ${escapeHtml(p.unit)}</span></div>
            <button type="button" class="padd" onclick="addToCartById('${escapeHtml(p.id)}', this)">+ Add</button>
          </div>
        </div>
      </div>`;
  }

  function renderStorefront() {
    const grid = document.getElementById('homeProductGrid');
    if (!grid) return;
    const list = getFilteredProducts();
    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <div style="font-size:2.4rem;">🌾</div>
          <p>No produce matched your current filter${searchQuery ? ` for "<b>${escapeHtml(searchQuery)}</b>"` : ''}.</p>
          <button type="button" class="btn btn-outline btn-sm" onclick="resetCatalogFilters()">Show All Fresh Produce</button>
        </div>`;
      return;
    }
    const useBig = activeCategory === 'All' && !searchQuery.trim() && list.length >= 4;
    grid.innerHTML = list.map((p, idx) => productCardHtml(p, useBig && idx === 0)).join('');
  }

  function setCat(el, category) {
    activeCategory = category;
    document.querySelectorAll('.cat-pill').forEach((p) => p.classList.remove('active'));
    if (el) {
      el.classList.add('active');
    } else {
      document.querySelectorAll('.cat-pill').forEach((p) => {
        if (p.dataset.cat === category) p.classList.add('active');
      });
    }
    renderStorefront();
  }

  function handleSearch(val) {
    searchQuery = val;
    renderStorefront();
  }

  function resetCatalogFilters() {
    activeCategory = 'All';
    searchQuery = '';
    const inp = document.getElementById('homeSearch');
    if (inp) inp.value = '';
    setCat(null, 'All');
    scrollSection('shop');
  }

  function filterByFooterCat(category) {
    goTo('home');
    setCat(null, category);
    setTimeout(() => scrollSection('shop'), 60);
  }

  /* ─── WISHLIST ─── */
  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    const prod = state.products.find((p) => p.id === productId);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      showToast((prod ? prod.name : 'Item') + ' removed from wishlist.', '');
    } else {
      state.wishlist.push(productId);
      showToast('❤️ ' + (prod ? prod.name : 'Item') + ' saved to wishlist!', 'success');
    }
    saveState();
    renderStorefront();
    renderCustomerShop();
    renderWishlist();
    updateCustomerStats();
  }

  function renderWishlist() {
    const wrap = document.getElementById('wishlistGrid');
    if (!wrap) return;
    const items = state.products.filter((p) => state.wishlist.includes(p.id));
    if (!items.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <div style="font-size:2.2rem;">♡</div>
          <p>Your wishlist is empty. Tap the heart on any product to save it here.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="showDashSection('shop-dash')">Browse Produce</button>
        </div>`;
      return;
    }
    wrap.innerHTML = items.map((p) => `
      <div class="rec-card">
        <div class="rec-img"><img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" /></div>
        <div class="rec-info">
          <div class="rec-farmer">${escapeHtml(p.farmer)}</div>
          <div class="rec-name">${escapeHtml(p.name)}</div>
          <div class="rec-footer">
            <span class="rec-price">₹${p.price} <span style="font-size:.7rem;color:#9a8070;font-weight:400;">${escapeHtml(p.unit)}</span></span>
            <div style="display:flex;gap:.4rem;">
              <button type="button" class="rec-btn" onclick="addToCartById('${escapeHtml(p.id)}', this)">+ Add</button>
              <button type="button" class="btn btn-danger btn-sm" onclick="toggleWishlist('${escapeHtml(p.id)}')">✕</button>
            </div>
          </div>
        </div>
      </div>`).join('');
  }

  /* ─── CART ─── */
  function addToCartById(productId, btn, openDrawer = true) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    const existing = state.cart.find((c) => c.id === prod.id);
    if (existing) existing.qty += 1;
    else state.cart.push({ id: prod.id, name: prod.name, price: prod.price, unit: prod.unit, img: prod.thumb || prod.img, qty: 1 });

    if (btn) {
      const orig = btn.textContent;
      btn.textContent = '✓ Added';
      btn.style.background = 'var(--sage)';
      setTimeout(() => {
        btn.textContent = orig;
        btn.style.background = '';
      }, 1100);
    }
    saveState();
    updateCartUI();
    showToast('🥬 ' + prod.name + ' added to cart!', 'success');
    if (openDrawer) openCart();
  }

  function updateCartUI() {
    const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const count = state.cart.reduce((s, i) => s + i.qty, 0);
    ['homeCartCount', 'dashCartCount'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = count;
    });
    const totalEl = document.getElementById('cTotal');
    if (totalEl) totalEl.textContent = '₹' + total.toLocaleString('en-IN');

    const el = document.getElementById('cItems');
    if (!el) return;
    if (!state.cart.length) {
      el.innerHTML = '<div class="c-empty"><div class="ce">🌾</div><p>Your cart is empty.<br>Add some fresh produce!</p></div>';
      return;
    }
    el.innerHTML = state.cart.map((item, i) => `
      <div class="c-item">
        <div class="ci-img"><img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}" /></div>
        <div class="ci-info">
          <div class="ci-name">${escapeHtml(item.name)}</div>
          <div class="ci-price">₹${item.price}${escapeHtml(item.unit)}</div>
        </div>
        <div class="ci-qty">
          <button type="button" aria-label="Decrease quantity" onclick="chgCartQty(${i}, -1)">−</button>
          <span>${item.qty}</span>
          <button type="button" aria-label="Increase quantity" onclick="chgCartQty(${i}, 1)">+</button>
        </div>
      </div>`).join('');
  }

  function chgCartQty(idx, delta) {
    if (!state.cart[idx]) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
    saveState();
    updateCartUI();
  }

  function openCart() {
    document.getElementById('cSide').classList.add('open');
    document.getElementById('cOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    document.getElementById('cSide').classList.remove('open');
    document.getElementById('cOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  function handleCheckout() {
    if (!state.cart.length) {
      showToast('Your cart is empty. Add fresh produce first!', 'error');
      return;
    }
    if (!state.currentUser) {
      closeCart();
      showToast('Please sign in to place your order.', '');
      setTimeout(() => goTo('customer-login'), 500);
      return;
    }
    const orderNum = 'AC-' + String(Math.floor(10000 + Math.random() * 90000));
    const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const itemsLabel = state.cart.map((i) => (i.qty > 1 ? `${i.name} (×${i.qty})` : i.name)).join(', ');
    const productIds = state.cart.map((i) => i.id);

    state.customerOrders.unshift({
      id: orderNum,
      items: itemsLabel,
      amount: total,
      date: formatDateToday(),
      status: 'pending',
      productIds
    });

    state.farmerOrders.unshift({
      id: orderNum,
      customer: `${state.currentUser.name} · Online`,
      product: state.cart[0].name + (state.cart.length > 1 ? ` +${state.cart.length - 1} more` : ''),
      qty: state.cart.reduce((s, i) => s + i.qty, 0) + ' items',
      amount: total,
      date: formatDateToday().slice(0, 6),
      status: 'pending'
    });

    state.cart = [];
    saveState();
    updateCartUI();
    closeCart();
    renderCustomerDashboard();

    const modalIdEl = document.getElementById('orderModalId');
    if (modalIdEl) modalIdEl.textContent = '#' + orderNum;
    document.getElementById('orderModal').classList.add('open');
  }

  function closeOrderModal() {
    document.getElementById('orderModal').classList.remove('open');
  }

  /* ─── AUTHENTICATION ─── */
  function switchAuthTab(btn, formId) {
    const wrap = document.getElementById(formId).closest('.auth-box');
    wrap.querySelectorAll('.auth-tab').forEach((t) => t.classList.remove('active'));
    wrap.querySelectorAll('.auth-form-wrap').forEach((f) => f.classList.remove('active'));
    if (btn) {
      btn.classList.add('active');
    } else {
      wrap.querySelectorAll('.auth-tab').forEach((t) => {
        const txt = t.textContent.toLowerCase();
        if ((formId.includes('login') && txt.includes('sign')) || (formId.includes('register') && (txt.includes('create') || txt.includes('register')))) {
          t.classList.add('active');
        }
      });
    }
    document.getElementById(formId).classList.add('active');
  }

  function fillDemoCustomer() {
    document.getElementById('c-email').value = 'demo@example.com';
    document.getElementById('c-pass').value = 'demo1234';
    showToast('Demo customer credentials filled — click Sign In!', 'success');
  }

  function fillDemoFarmer() {
    document.getElementById('f-email').value = 'farmer@demo.com';
    document.getElementById('f-pass').value = 'farm1234';
    showToast('Demo farmer credentials filled — click Sign In!', 'success');
  }

  function customerLogin() {
    const email = document.getElementById('c-email').value.trim();
    const pass = document.getElementById('c-pass').value;
    const alertEl = document.getElementById('c-login-alert');
    alertEl.innerHTML = '';
    if (!email || !pass) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Please fill in all fields.</div>';
      return;
    }
    const found = state.users.customers.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.pass === pass);
    const demoLogin = email.toLowerCase() === 'demo@example.com' && pass === 'demo1234';
    if (found || demoLogin) {
      const firstName = found ? found.firstName : 'Ananya';
      const lastName = found ? found.lastName : 'Sharma';
      setCustomerSession(firstName, lastName, email);
    } else {
      alertEl.innerHTML = '<div class="alert alert-error">❌ Invalid email or password. Use demo@example.com / demo1234</div>';
    }
  }

  function setCustomerSession(firstName, lastName, email) {
    state.currentUser = { type: 'customer', name: firstName, lastName: lastName || '', email };
    saveState();
    applyUserUI();
    showToast('Welcome back, ' + firstName + '! 🎉', 'success');
    goTo('customer-dashboard');
    showDashSection('overview');
  }

  function customerRegister() {
    const fn = document.getElementById('c-fname').value.trim();
    const ln = document.getElementById('c-lname').value.trim();
    const email = document.getElementById('c-reg-email').value.trim();
    const phone = document.getElementById('c-phone').value.trim();
    const pass = document.getElementById('c-reg-pass').value;
    const pass2 = document.getElementById('c-reg-pass2').value;
    const terms = document.getElementById('c-terms').checked;
    const alertEl = document.getElementById('c-reg-alert');
    alertEl.innerHTML = '';
    if (!fn || !ln || !email || !pass) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Please fill in all required fields.</div>';
      return;
    }
    if (pass.length < 8) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Password must be at least 8 characters.</div>';
      return;
    }
    if (pass !== pass2) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Passwords do not match.</div>';
      return;
    }
    if (!terms) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Please accept the Terms of Service.</div>';
      return;
    }
    if (state.users.customers.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ An account with this email already exists.</div>';
      return;
    }
    state.users.customers.push({ firstName: fn, lastName: ln, email, phone, pass });
    setCustomerSession(fn, ln, email);
  }

  function farmerLogin() {
    const email = document.getElementById('f-email').value.trim();
    const pass = document.getElementById('f-pass').value;
    const alertEl = document.getElementById('f-login-alert');
    alertEl.innerHTML = '';
    if (!email || !pass) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Please fill in all fields.</div>';
      return;
    }
    const found = state.users.farmers.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.pass === pass);
    const demo = email.toLowerCase() === 'farmer@demo.com' && pass === 'farm1234';
    if (found || demo) {
      const name = found ? found.firstName : 'Rajan';
      const farm = found ? found.farmName : 'Rajan Organic Farms';
      setFarmerSession(name, email, farm);
    } else {
      alertEl.innerHTML = '<div class="alert alert-error">❌ Invalid credentials. Use farmer@demo.com / farm1234</div>';
    }
  }

  function setFarmerSession(firstName, email, farmName) {
    state.currentUser = { type: 'farmer', name: firstName, email, farmName };
    saveState();
    applyUserUI();
    showToast('Welcome, ' + firstName + '! Your farm dashboard is ready. 🌾', 'success');
    goTo('farmer-dashboard');
    showFarmerSection('f-overview');
  }

  function farmerRegister() {
    const fn = document.getElementById('f-fname').value.trim();
    const ln = document.getElementById('f-lname').value.trim();
    const farmName = document.getElementById('f-farmname').value.trim();
    const email = document.getElementById('f-reg-email').value.trim();
    const mobile = document.getElementById('f-mobile').value.trim();
    const stateVal = document.getElementById('f-state').value;
    const pass = document.getElementById('f-reg-pass').value;
    const terms = document.getElementById('f-terms').checked;
    const alertEl = document.getElementById('f-reg-alert');
    alertEl.innerHTML = '';
    if (!fn || !ln || !farmName || !email || !pass || !stateVal) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Please fill all required fields.</div>';
      return;
    }
    if (pass.length < 8) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Password must be at least 8 characters.</div>';
      return;
    }
    if (!terms) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ Please accept the Farmer Terms.</div>';
      return;
    }
    if (state.users.farmers.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      alertEl.innerHTML = '<div class="alert alert-error">⚠️ An account with this email already exists.</div>';
      return;
    }
    state.users.farmers.push({ firstName: fn, lastName: ln, farmName, email, mobile, state: stateVal, pass });
    setFarmerSession(fn, email, farmName);
  }

  function applyUserUI() {
    if (!state.currentUser) return;
    const u = state.currentUser;
    const initial = (u.name || 'U')[0].toUpperCase();
    if (u.type === 'customer') {
      document.getElementById('navAvatarC').textContent = initial;
      document.getElementById('navNameC').textContent = u.name;
      document.getElementById('sideAvatarC').textContent = initial;
      document.getElementById('sideNameC').textContent = u.lastName ? `${u.name} ${u.lastName}` : u.name;
      document.getElementById('greetPrefix').textContent = getGreeting();
      document.getElementById('greetName').textContent = u.name;
      const profFname = document.getElementById('prof-fname');
      const profEmail = document.getElementById('prof-email');
      if (profFname) profFname.value = u.name;
      if (profEmail && u.email) profEmail.value = u.email;
    } else {
      document.getElementById('navAvatarF').textContent = initial;
      document.getElementById('navNameF').textContent = u.name;
      document.getElementById('farmSideAvatar').textContent = initial;
      document.getElementById('farmSideName').textContent = `${u.name} · ${u.farmName || 'Farm'}`;
      document.getElementById('farmerGreet').textContent = u.name;
    }
  }

  function logout() {
    state.currentUser = null;
    saveState();
    showToast('You have been logged out.', '');
    goTo('home');
  }

  function togglePw(id, btn) {
    const inp = document.getElementById(id);
    if (!inp) return;
    if (inp.type === 'password') {
      inp.type = 'text';
      btn.textContent = '🙈';
    } else {
      inp.type = 'password';
      btn.textContent = '👁️';
    }
  }

  function forgotPassword(role) {
    showToast(`Password reset instructions for ${role} accounts require a backend email service.`, 'success');
  }

  function socialLogin(provider) {
    showToast(`${provider} OAuth is mocked in this frontend demo — use the Demo Account button!`, 'success');
  }

  /* ─── CUSTOMER DASHBOARD ─── */
  const dashSections = ['overview', 'orders', 'shop-dash', 'profile', 'address', 'payments', 'wishlist'];
  function showDashSection(sec, link) {
    closeMobileDrawer();
    dashSections.forEach((s) => {
      const el = document.getElementById('ds-' + s);
      if (el) el.style.display = 'none';
    });
    const target = document.getElementById('ds-' + sec);
    if (target) target.style.display = 'block';
    document.querySelectorAll('#page-customer-dashboard .sidebar-nav button').forEach((b) => {
      b.classList.toggle('active', b.dataset.sec === sec);
    });
    if (link) link.classList.add('active');
    if (sec === 'shop-dash') renderCustomerShop();
    if (sec === 'wishlist') renderWishlist();
  }

  function updateCustomerStats() {
    const ordersCount = document.getElementById('statCustomerOrders');
    const spentEl = document.getElementById('statCustomerSpent');
    const wishEl = document.getElementById('statCustomerWishlist');
    const totalSpent = state.customerOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + o.amount, 0);
    if (ordersCount) ordersCount.textContent = state.customerOrders.length;
    if (spentEl) spentEl.textContent = '₹' + totalSpent.toLocaleString('en-IN');
    if (wishEl) wishEl.textContent = state.wishlist.length;
  }

  function customerOrderRowHtml(o) {
    let actionHtml = `<button type="button" class="btn btn-outline btn-sm" onclick="reorderCustomerOrder('${escapeHtml(o.id)}')">Reorder</button>`;
    if (o.status === 'transit') {
      actionHtml = `<button type="button" class="btn btn-outline btn-sm" onclick="showToast('Order #${escapeHtml(o.id)} is out for delivery!','success')">Track</button>`;
    } else if (o.status === 'pending') {
      actionHtml = `<button type="button" class="btn btn-danger btn-sm" onclick="cancelCustomerOrder('${escapeHtml(o.id)}')">Cancel</button>`;
    }
    return `
      <tr>
        <td><b>#${escapeHtml(o.id)}</b></td>
        <td>${escapeHtml(o.items)}</td>
        <td>₹${o.amount.toLocaleString('en-IN')}</td>
        <td>${escapeHtml(o.date)}</td>
        <td>${statusBadgeHtml(o.status)}</td>
        <td>${actionHtml}</td>
      </tr>`;
  }

  function renderCustomerOrders() {
    const recentBody = document.getElementById('customerRecentOrdersBody');
    const allBody = document.getElementById('customerAllOrdersBody');
    const filterEl = document.getElementById('c-order-filter');
    const filterVal = filterEl ? filterEl.value : 'all';

    if (recentBody) {
      recentBody.innerHTML = state.customerOrders.slice(0, 4).map(customerOrderRowHtml).join('');
    }
    if (allBody) {
      const filtered = filterVal === 'all' ? state.customerOrders : state.customerOrders.filter((o) => o.status === filterVal);
      allBody.innerHTML = filtered.length
        ? filtered.map(customerOrderRowHtml).join('')
        : '<tr><td colspan="6" style="text-align:center;color:#8a7060;padding:1.5rem;">No orders match this status.</td></tr>';
    }
  }

  function cancelCustomerOrder(orderId) {
    const o = state.customerOrders.find((x) => x.id === orderId);
    if (!o) return;
    o.status = 'cancelled';
    saveState();
    renderCustomerOrders();
    updateCustomerStats();
    showToast(`Order #${orderId} cancelled.`, 'error');
  }

  function reorderCustomerOrder(orderId) {
    const o = state.customerOrders.find((x) => x.id === orderId);
    if (!o || !o.productIds || !o.productIds.length) {
      showToast('Items added to cart!', 'success');
      return;
    }
    o.productIds.forEach((pid) => addToCartById(pid, null, false));
    openCart();
  }

  function renderCustomerShop() {
    const grid = document.getElementById('dashShopGrid');
    if (!grid) return;
    const active = state.products.filter((p) => p.status === 'active');
    grid.innerHTML = active.map((p, idx) => productCardHtml(p, idx === 0)).join('');
  }

  function renderCustomerDashboard() {
    applyUserUI();
    updateCustomerStats();
    renderCustomerOrders();
    renderCustomerShop();
    renderWishlist();
  }

  function saveProfile() {
    const fn = document.getElementById('prof-fname').value.trim();
    const ln = document.getElementById('prof-lname').value.trim();
    const email = document.getElementById('prof-email').value.trim();
    if (!fn) {
      showToast('First name cannot be empty.', 'error');
      return;
    }
    if (state.currentUser) {
      state.currentUser.name = fn;
      state.currentUser.lastName = ln;
      state.currentUser.email = email;
      saveState();
      applyUserUI();
    }
    showToast('Profile saved successfully!', 'success');
  }

  function updatePassword() {
    const cur = document.getElementById('pw-current').value;
    const next = document.getElementById('pw-new').value;
    const conf = document.getElementById('pw-confirm').value;
    if (!cur || !next || !conf) {
      showToast('Please fill in all password fields.', 'error');
      return;
    }
    if (next.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (next !== conf) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    document.getElementById('pw-current').value = '';
    document.getElementById('pw-new').value = '';
    document.getElementById('pw-confirm').value = '';
    showToast('Password updated successfully!', 'success');
  }

  /* ─── FARMER DASHBOARD ─── */
  const farmerSections = ['f-overview', 'f-products', 'f-add', 'f-orders', 'f-earnings', 'f-profile'];
  function showFarmerSection(sec, link) {
    closeMobileDrawer();
    farmerSections.forEach((s) => {
      const el = document.getElementById('fs-' + s);
      if (el) el.style.display = 'none';
    });
    const target = document.getElementById('fs-' + sec);
    if (target) target.style.display = 'block';
    document.querySelectorAll('#page-farmer-dashboard .sidebar-nav button').forEach((b) => {
      b.classList.toggle('active', b.dataset.sec === sec);
    });
    if (link) link.classList.add('active');
    if (sec === 'f-overview') renderEarningsChart();
    if (sec === 'f-products') renderFarmerProducts();
    if (sec === 'f-orders') renderFarmerOrders();
  }

  function renderFarmerDashboard() {
    applyUserUI();
    renderEarningsChart();
    renderFarmerProducts();
    renderFarmerOrders();
    updateFarmerStats();
  }

  function updateFarmerStats() {
    const activeCount = state.products.filter((p) => p.status === 'active').length;
    const ordersCount = state.farmerOrders.length;
    const activeEl = document.getElementById('statFarmerActive');
    const ordersEl = document.getElementById('statFarmerOrders');
    if (activeEl) activeEl.textContent = activeCount;
    if (ordersEl) ordersEl.textContent = ordersCount;
  }

  function renderFarmerProducts() {
    const tbody = document.getElementById('farmerProductsTable');
    if (!tbody) return;
    tbody.innerHTML = state.products.map((p) => {
      const lowStock = p.stock <= 10;
      const isActive = p.status === 'active';
      return `
        <tr>
          <td>
            <div class="prod-info-cell">
              <div class="product-img-cell"><img src="${escapeHtml(p.thumb || p.img)}" alt="${escapeHtml(p.name)}" /></div>
              <div>
                <div style="font-size:.85rem;font-weight:600;">${escapeHtml(p.name)}</div>
                <div style="font-size:.7rem;color:#8a7060;">${escapeHtml(p.farmer)}</div>
              </div>
            </div>
          </td>
          <td>${escapeHtml(p.category)}</td>
          <td>₹${p.price}${escapeHtml(p.unit)}</td>
          <td style="color:${lowStock ? 'var(--amber)' : 'var(--green)'};font-weight:600;">${p.stock} ${escapeHtml(p.stockUnit || 'kg')}${lowStock ? ' ⚠️' : ''}</td>
          <td>${p.orders}</td>
          <td><span class="status-badge ${isActive ? 'delivered' : 'pending'}">● ${isActive ? 'Active' : 'Paused'}</span></td>
          <td>
            <div class="action-btns">
              <button type="button" class="btn ${isActive ? 'btn-danger' : 'btn-secondary'} btn-sm" onclick="toggleProductStatus('${escapeHtml(p.id)}')">${isActive ? 'Pause' : 'Activate'}</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function toggleProductStatus(productId) {
    const p = state.products.find((x) => x.id === productId);
    if (!p) return;
    p.status = p.status === 'active' ? 'paused' : 'active';
    saveState();
    renderFarmerProducts();
    updateFarmerStats();
    showToast(`"${p.name}" is now ${p.status}.`, p.status === 'active' ? 'success' : '');
  }

  function farmerOrderRowHtml(o, includeDate) {
    let actionHtml = '<span style="font-size:.76rem;color:#8a7060;">Completed</span>';
    if (o.status === 'pending') {
      actionHtml = `<button type="button" class="btn btn-secondary btn-sm" onclick="advanceFarmerOrder('${escapeHtml(o.id)}')">Accept</button>`;
    } else if (o.status === 'transit') {
      actionHtml = `<button type="button" class="btn btn-outline btn-sm" onclick="advanceFarmerOrder('${escapeHtml(o.id)}')">Mark Delivered</button>`;
    }
    return `
      <tr>
        <td><b>#${escapeHtml(o.id)}</b></td>
        <td>${escapeHtml(o.customer)}</td>
        <td>${escapeHtml(o.product)}</td>
        <td>${escapeHtml(o.qty)}</td>
        <td>₹${o.amount.toLocaleString('en-IN')}</td>
        ${includeDate ? `<td>${escapeHtml(o.date)}</td>` : ''}
        <td>${statusBadgeHtml(o.status)}</td>
        <td>${actionHtml}</td>
      </tr>`;
  }

  function renderFarmerOrders() {
    const recentBody = document.getElementById('farmerRecentOrdersBody');
    const allBody = document.getElementById('farmerAllOrdersBody');
    const filterEl = document.getElementById('f-order-filter');
    const filterVal = filterEl ? filterEl.value : 'all';

    if (recentBody) {
      recentBody.innerHTML = state.farmerOrders.slice(0, 4).map((o) => farmerOrderRowHtml(o, false)).join('');
    }
    if (allBody) {
      const filtered = filterVal === 'all' ? state.farmerOrders : state.farmerOrders.filter((o) => o.status === filterVal);
      allBody.innerHTML = filtered.length
        ? filtered.map((o) => farmerOrderRowHtml(o, true)).join('')
        : '<tr><td colspan="8" style="text-align:center;color:#8a7060;padding:1.5rem;">No orders match this status.</td></tr>';
    }
  }

  function advanceFarmerOrder(orderId) {
    const o = state.farmerOrders.find((x) => x.id === orderId);
    if (!o) return;
    if (o.status === 'pending') {
      o.status = 'transit';
      showToast(`Order #${orderId} accepted & dispatched!`, 'success');
    } else if (o.status === 'transit') {
      o.status = 'delivered';
      showToast(`Order #${orderId} marked as delivered!`, 'success');
    }
    saveState();
    renderFarmerOrders();
  }

  function handleProductImageSelect(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Please choose an image smaller than 5MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImageDataUrl = e.target.result;
      const prev = document.getElementById('np-preview');
      if (prev) {
        prev.src = uploadedImageDataUrl;
        prev.style.display = 'block';
      }
      showToast('Photo preview loaded!', 'success');
    };
    reader.readAsDataURL(file);
  }

  function submitProduct() {
    const name = document.getElementById('np-name').value.trim();
    const cat = document.getElementById('np-cat').value;
    const price = parseInt(document.getElementById('np-price').value, 10);
    const unit = document.getElementById('np-unit').value;
    const stock = parseInt(document.getElementById('np-stock').value, 10);
    const stockUnit = document.getElementById('np-sunit').value;

    if (!name || !cat || isNaN(price) || price <= 0 || isNaN(stock) || stock <= 0) {
      showToast('Please enter a valid name, category, positive price, and stock.', 'error');
      return;
    }

    const fallbackImg = window.AGRICONNECT_SEED.categoryFallbacks[cat] || window.AGRICONNECT_SEED.categoryFallbacks.Vegetables;
    const imgUrl = uploadedImageDataUrl || fallbackImg;
    const farmLabel = state.currentUser && state.currentUser.farmName ? state.currentUser.farmName : 'Rajan Organic Farms';

    state.products.unshift({
      id: 'p-' + Date.now(),
      name,
      category: cat,
      farmer: farmLabel,
      price,
      unit,
      stock,
      stockUnit,
      orders: 0,
      rating: 5.0,
      reviews: 1,
      tag: '🌱 Freshly Listed',
      tagClass: 'n',
      status: 'active',
      featured: false,
      img: imgUrl,
      thumb: imgUrl
    });

    /* Reset form */
    document.getElementById('np-name').value = '';
    document.getElementById('np-cat').value = '';
    document.getElementById('np-price').value = '';
    document.getElementById('np-stock').value = '';
    document.getElementById('np-desc').value = '';
    uploadedImageDataUrl = '';
    const prev = document.getElementById('np-preview');
    if (prev) prev.style.display = 'none';

    saveState();
    renderFarmerProducts();
    updateFarmerStats();
    showToast(`🌱 "${name}" published and now live in the storefront!`, 'success');
    showFarmerSection('f-products');
  }

  function renderEarningsChart() {
    const data = window.AGRICONNECT_SEED.earningsWeek;
    const max = Math.max(...data.map((d) => d.amount));
    const chartEl = document.getElementById('earningsChart');
    const labelsEl = document.getElementById('chartLabels');
    if (!chartEl || !labelsEl) return;
    chartEl.innerHTML = data.map((d) => `
      <div class="chart-bar" style="height:${(d.amount / max) * 100}%" title="₹${d.amount.toLocaleString('en-IN')}">
        <span class="bar-tip">₹${(d.amount / 1000).toFixed(1)}k</span>
      </div>`).join('');
    labelsEl.innerHTML = data.map((d) => `<span>${d.day}</span>`).join('');
  }

  /* ─── MOBILE DRAWER ─── */
  function openMobileDrawer(mode) {
    const drawer = document.getElementById('mobileDrawer');
    const overlay = document.getElementById('mobileDrawerOverlay');
    const links = document.getElementById('mobileDrawerLinks');
    if (!drawer || !links) return;

    if (mode === 'home') {
      links.innerHTML = `
        <button type="button" onclick="closeMobileDrawer();scrollSection('shop')">🛒 Shop Produce</button>
        <button type="button" onclick="closeMobileDrawer();scrollSection('how')">🌿 Our Produce</button>
        <button type="button" onclick="closeMobileDrawer();scrollSection('farmers')">👨‍🌾 Partner Farmers</button>
        <button type="button" onclick="goTo('customer-login')">👤 Customer Login</button>
        <button type="button" onclick="goTo('farmer-login')">🌾 Farmer Login</button>`;
    } else if (mode === 'customer') {
      links.innerHTML = `
        <button type="button" onclick="showDashSection('overview')">🏠 Overview</button>
        <button type="button" onclick="showDashSection('orders')">📦 My Orders</button>
        <button type="button" onclick="showDashSection('shop-dash')">🛒 Shop Fresh</button>
        <button type="button" onclick="showDashSection('wishlist')">❤️ Wishlist</button>
        <button type="button" onclick="showDashSection('profile')">👤 My Profile</button>
        <button type="button" onclick="showDashSection('address')">📍 Addresses</button>
        <button type="button" onclick="showDashSection('payments')">💳 Payment Methods</button>
        <button type="button" onclick="logout()">🚪 Log out</button>`;
    } else if (mode === 'farmer') {
      links.innerHTML = `
        <button type="button" onclick="showFarmerSection('f-overview')">📊 Dashboard</button>
        <button type="button" onclick="showFarmerSection('f-products')">🌱 My Listings</button>
        <button type="button" onclick="showFarmerSection('f-add')">➕ Add Product</button>
        <button type="button" onclick="showFarmerSection('f-orders')">📦 Orders</button>
        <button type="button" onclick="showFarmerSection('f-earnings')">💰 Earnings</button>
        <button type="button" onclick="showFarmerSection('f-profile')">👤 Farm Profile</button>
        <button type="button" onclick="logout()">🚪 Log out</button>`;
    }

    drawer.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileDrawer() {
    const drawer = document.getElementById('mobileDrawer');
    const overlay = document.getElementById('mobileDrawerOverlay');
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ─── UTILITIES ─── */
  function showToast(msg, type = '') {
    const wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    const t = document.createElement('div');
    t.className = 'toast' + (type ? ' ' + type : '');
    t.textContent = msg;
    wrap.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('show')));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 400);
    }, 3000);
  }

  function scrollSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function initReveal() {
    setTimeout(() => {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('vis');
              obs.unobserve(e.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      document.querySelectorAll('.page.active .reveal').forEach((el) => {
        if (!el.classList.contains('vis')) obs.observe(el);
      });
    }, 80);
  }

  /* Close overlays on Escape key */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCart();
      closeOrderModal();
      closeMobileDrawer();
    }
  });

  /* Expose handlers globally for HTML attributes */
  Object.assign(window, {
    goTo,
    setCat,
    handleSearch,
    resetCatalogFilters,
    filterByFooterCat,
    toggleWishlist,
    addToCartById,
    chgCartQty,
    openCart,
    closeCart,
    handleCheckout,
    closeOrderModal,
    switchAuthTab,
    fillDemoCustomer,
    fillDemoFarmer,
    customerLogin,
    customerRegister,
    farmerLogin,
    farmerRegister,
    logout,
    togglePw,
    forgotPassword,
    socialLogin,
    showDashSection,
    renderCustomerOrders,
    cancelCustomerOrder,
    reorderCustomerOrder,
    saveProfile,
    updatePassword,
    showFarmerSection,
    toggleProductStatus,
    renderFarmerOrders,
    advanceFarmerOrder,
    handleProductImageSelect,
    submitProduct,
    openMobileDrawer,
    closeMobileDrawer,
    showToast,
    scrollSection
  });

  /* ─── INIT ─── */
  updateCartUI();
  renderStorefront();
  applyUserUI();
  initReveal();
})();
