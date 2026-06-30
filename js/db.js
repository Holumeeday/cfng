/**
 * ============================================================
 * CLUTTERFREENG — DATABASE LAYER  (MVP v1)
 * ============================================================
 *
 * HOW IT WORKS NOW (no backend needed):
 *   All data lives in localStorage. Works immediately.
 *   To migrate to Supabase: swap the methods below with
 *   the Supabase equivalents in /supabase/schema.sql
 *
 * DATA SCHEMA:
 *   users[]         — buyers, sellers, admin accounts
 *   listings[]      — items posted for sale
 *   orders[]        — escrow transactions
 *   notifications[] — in-app alerts
 *   counters{}      — auto-increment IDs
 *
 * STATUS MACHINES:
 *
 *   LISTING:
 *   draft → pending_review → approved → reserved → sold
 *                         ↘ rejected
 *                                      ↘ suspended
 *
 *   ORDER:
 *   pending_payment → payment_confirmed → completed
 *                   ↘ cancelled          ↘ refunded | disputed
 * ============================================================
 */

const DB = (() => {

  // ──────────────────────────────────────────────
  // STORAGE KEYS
  // ──────────────────────────────────────────────
  const K = {
    USERS:    'cfng_users',
    LISTINGS: 'cfng_listings',
    ORDERS:   'cfng_orders',
    NOTIFS:   'cfng_notifications',
    COUNTERS: 'cfng_counters',
    SESSION:  'cfng_session',
  };

  // ──────────────────────────────────────────────
  // CORE STORAGE HELPERS
  // ──────────────────────────────────────────────
  function _get(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
  }
  function _getObj(key, fallback = {}) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch { return fallback; }
  }
  function _set(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function _nextId(entity) {
    const counters = _getObj(K.COUNTERS, {});
    counters[entity] = (counters[entity] || 1000) + 1;
    _set(K.COUNTERS, counters);
    return `${entity}_${counters[entity]}`;
  }

  function _now() { return new Date().toISOString(); }

  // ──────────────────────────────────────────────
  // SEED / INIT
  // ──────────────────────────────────────────────
  function _init() {
    // Admin account (only seeded once)
    if (!localStorage.getItem(K.USERS)) {
      _set(K.USERS, [{
        id:        'usr_admin_001',
        name:      'ClutterFree Admin',
        email:     'admin@clutterfreeng.com',
        password:  'Admin@2026',       // ← change this after first login
        role:      'admin',
        phone:     '08079818241',
        status:    'active',
        verified:  true,
        createdAt: _now(),
      }]);
    }

    if (!localStorage.getItem(K.LISTINGS)) _set(K.LISTINGS, _seedListings());
    if (!localStorage.getItem(K.ORDERS))   _set(K.ORDERS, []);
    if (!localStorage.getItem(K.NOTIFS))   _set(K.NOTIFS, []);
    if (!localStorage.getItem(K.COUNTERS)) _set(K.COUNTERS, {
      user: 1000, listing: 2000, order: 3000, notif: 4000,
    });
  }

  function _seedListings() {
    return [
      {
        id: 'lst_seed_001',
        sellerId: 'usr_seed_s1', sellerName: 'Chukwudi A.',
        title: 'LG 43" Smart TV (2022)',
        description: 'Barely used LG Smart TV with remote. Works perfectly. Selling because I upgraded to a 65 inch.',
        category: 'electronics', condition: 'excellent',
        price: 120000, location: 'Wuse 2, Abuja',
        images: [], status: 'approved', adminNote: '', isFeatured: false,
        views: 24, createdAt: new Date(Date.now()-2*86400000).toISOString(), approvedAt: new Date(Date.now()-86400000).toISOString(), soldAt: null,
      },
      {
        id: 'lst_seed_002',
        sellerId: 'usr_seed_s2', sellerName: 'Fatima M.',
        title: 'Samsung Washing Machine 7kg',
        description: 'Front-load washing machine, bought 2 years ago, excellent condition. Relocating abroad.',
        category: 'appliances', condition: 'good',
        price: 85000, location: 'Garki, Abuja',
        images: [], status: 'approved', adminNote: '', isFeatured: false,
        views: 18, createdAt: new Date(Date.now()-3*86400000).toISOString(), approvedAt: new Date(Date.now()-2*86400000).toISOString(), soldAt: null,
      },
      {
        id: 'lst_seed_003',
        sellerId: 'usr_seed_s3', sellerName: 'Emmanuel O.',
        title: 'iPhone 13 Pro Max 256GB',
        description: 'Mint condition, original box and all accessories. No scratches, no faults.',
        category: 'gadgets', condition: 'excellent',
        price: 350000, location: 'Maitama, Abuja',
        images: [], status: 'approved', adminNote: '', isFeatured: true,
        views: 67, createdAt: new Date(Date.now()-86400000).toISOString(), approvedAt: new Date(Date.now()-43200000).toISOString(), soldAt: null,
      },
      {
        id: 'lst_seed_004',
        sellerId: 'usr_seed_s4', sellerName: 'Amaka K.',
        title: '6-Seater L-Shaped Sofa',
        description: 'High-quality leather L-shaped sofa, cream colour. Perfect condition, only 1 year old.',
        category: 'furniture', condition: 'good',
        price: 200000, location: 'Asokoro, Abuja',
        images: [], status: 'approved', adminNote: '', isFeatured: false,
        views: 31, createdAt: new Date(Date.now()-4*86400000).toISOString(), approvedAt: new Date(Date.now()-3*86400000).toISOString(), soldAt: null,
      },
      {
        id: 'lst_seed_005',
        sellerId: 'usr_seed_s5', sellerName: 'Ibrahim B.',
        title: 'Toyota Camry 2014 (Tokunbo)',
        description: 'Super clean Camry, full option, AC super cold, reverse camera, leather seats. No engine issues.',
        category: 'cars', condition: 'good',
        price: 5500000, location: 'Kubwa, Abuja',
        images: [], status: 'approved', adminNote: '', isFeatured: true,
        views: 89, createdAt: new Date(Date.now()-5*86400000).toISOString(), approvedAt: new Date(Date.now()-4*86400000).toISOString(), soldAt: null,
      },
      {
        id: 'lst_seed_006',
        sellerId: 'usr_seed_s1', sellerName: 'Chukwudi A.',
        title: 'HP Laptop 15" Core i7 (2021)',
        description: 'HP Pavilion i7 11th gen, 16GB RAM, 512GB SSD. Great for office and school use.',
        category: 'electronics', condition: 'excellent',
        price: 280000, location: 'Wuse 2, Abuja',
        images: [], status: 'pending_review', adminNote: '', isFeatured: false,
        views: 0, createdAt: _now(), approvedAt: null, soldAt: null,
      },
      {
        id: 'lst_seed_007',
        sellerId: 'usr_seed_s3', sellerName: 'Emmanuel O.',
        title: 'PS5 Console + 2 Controllers',
        description: 'PlayStation 5 disc edition, bought from UK. Comes with 2 pads and 3 games.',
        category: 'gadgets', condition: 'excellent',
        price: 480000, location: 'Maitama, Abuja',
        images: [], status: 'approved', adminNote: '', isFeatured: false,
        views: 44, createdAt: new Date(Date.now()-2*86400000).toISOString(), approvedAt: new Date(Date.now()-86400000).toISOString(), soldAt: null,
      },
      {
        id: 'lst_seed_008',
        sellerId: 'usr_seed_s2', sellerName: 'Fatima M.',
        title: 'Office Desk + Chair Set',
        description: 'Executive office desk and ergonomic chair, both in great condition. Bought 8 months ago.',
        category: 'furniture', condition: 'good',
        price: 95000, location: 'Garki, Abuja',
        images: [], status: 'approved', adminNote: '', isFeatured: false,
        views: 12, createdAt: new Date(Date.now()-6*86400000).toISOString(), approvedAt: new Date(Date.now()-5*86400000).toISOString(), soldAt: null,
      },
    ];
  }

  // ──────────────────────────────────────────────
  // SESSION / AUTH
  // ──────────────────────────────────────────────
  const Auth = {
    getSession() {
      return _getObj(K.SESSION, null);
    },

    setSession(user) {
      const { password, ...safe } = user; // never store password in session
      _set(K.SESSION, safe);
      return safe;
    },

    clearSession() {
      localStorage.removeItem(K.SESSION);
    },

    isLoggedIn()  { return !!this.getSession(); },
    isAdmin()     { return this.getSession()?.role === 'admin'; },
    isSeller()    { return ['seller','admin'].includes(this.getSession()?.role); },
    currentUser() { return this.getSession(); },
    userId()      { return this.getSession()?.id || null; },

    login(email, password) {
      const users = _get(K.USERS);
      const user  = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user)                return { error: 'No account found with that email.' };
      if (user.password !== password) return { error: 'Incorrect password.' };
      if (user.status === 'suspended')   return { error: 'Your account has been suspended. Contact support.' };
      if (user.status === 'blacklisted') return { error: 'Your account has been blacklisted.' };
      const session = this.setSession(user);
      return { user: session };
    },

    register({ name, email, password, role = 'buyer', phone = '' }) {
      const users = _get(K.USERS);
      if (users.find(u => u.email.toLowerCase() === email.toLowerCase()))
        return { error: 'An account with this email already exists.' };
      if (!name || !email || !password) return { error: 'Please fill all required fields.' };
      if (password.length < 6)          return { error: 'Password must be at least 6 characters.' };

      const user = {
        id:        _nextId('user'),
        name, email, password, role, phone,
        status:    'active',
        verified:  false,
        createdAt: _now(),
      };
      users.push(user);
      _set(K.USERS, users);
      const session = this.setSession(user);
      return { user: session };
    },

    logout() {
      this.clearSession();
      window.location.href = '/index.html';
    },

    updatePassword(userId, newPassword) {
      const users = _get(K.USERS);
      const idx   = users.findIndex(u => u.id === userId);
      if (idx === -1) return { error: 'User not found.' };
      users[idx].password = newPassword;
      _set(K.USERS, users);
      return { success: true };
    },

    requireLogin(redirect = '/pages/auth/login.html') {
      if (!this.isLoggedIn()) { window.location.href = redirect; return false; }
      return true;
    },

    requireAdmin() {
      if (!this.isAdmin()) { window.location.href = '/index.html'; return false; }
      return true;
    },
  };

  // ──────────────────────────────────────────────
  // USERS
  // ──────────────────────────────────────────────
  const Users = {
    getAll({ role, status, search } = {}) {
      let list = _get(K.USERS).filter(u => u.role !== 'admin');
      if (role)   list = list.filter(u => u.role === role);
      if (status) list = list.filter(u => u.status === status);
      if (search) list = list.filter(u =>
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
      );
      return list.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
    },

    getById(id) {
      return _get(K.USERS).find(u => u.id === id) || null;
    },

    update(id, updates) {
      const users = _get(K.USERS);
      const idx   = users.findIndex(u => u.id === id);
      if (idx === -1) return { error: 'User not found.' };
      const { password, ...safeUpdates } = updates; // block password change via this method
      users[idx] = { ...users[idx], ...safeUpdates, updatedAt: _now() };
      _set(K.USERS, users);
      // Refresh session if updating self
      if (Auth.userId() === id) Auth.setSession(users[idx]);
      return { data: users[idx] };
    },

    suspend(id, reason = '') {
      return this.update(id, { status: 'suspended', suspendReason: reason });
    },

    reactivate(id) {
      return this.update(id, { status: 'active', suspendReason: '' });
    },

    verify(id) {
      return this.update(id, { verified: true });
    },

    blacklist(id) {
      return this.update(id, { status: 'blacklisted' });
    },
  };

  // ──────────────────────────────────────────────
  // LISTINGS
  // ──────────────────────────────────────────────
  const Listings = {
    _all() { return _get(K.LISTINGS); },

    getById(id) {
      const l = this._all().find(l => l.id === id) || null;
      if (l) {
        // increment views
        this._update(id, { views: (l.views || 0) + 1 });
      }
      return l;
    },

    // Public marketplace — approved only
    getApproved({ category, search, minPrice, maxPrice, page = 0, limit = 12 } = {}) {
      let list = this._all().filter(l => l.status === 'approved');
      if (category) list = list.filter(l => l.category === category);
      if (search)   list = list.filter(l =>
        l.title.toLowerCase().includes(search.toLowerCase()) ||
        (l.description||'').toLowerCase().includes(search.toLowerCase())
      );
      if (minPrice) list = list.filter(l => l.price >= parseFloat(minPrice));
      if (maxPrice) list = list.filter(l => l.price <= parseFloat(maxPrice));
      // Featured first, then by date
      list.sort((a,b) => {
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      return list.slice(page * limit, page * limit + limit);
    },

    // Seller's own listings
    getBySeller(sellerId) {
      return this._all()
        .filter(l => l.sellerId === sellerId)
        .sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
    },

    // Admin — get all with optional filters
    getAdmin({ status, category, search, page = 0, limit = 30 } = {}) {
      let list = this._all();
      if (status)   list = list.filter(l => l.status === status);
      if (category) list = list.filter(l => l.category === category);
      if (search)   list = list.filter(l =>
        l.title.toLowerCase().includes(search.toLowerCase())
      );
      return list
        .sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt))
        .slice(page * limit, page * limit + limit);
    },

    create({ sellerId, sellerName, title, description, category, condition, price, location, images = [] }) {
      const listing = {
        id:          _nextId('listing'),
        sellerId, sellerName,
        title, description, category, condition,
        price:       parseFloat(price),
        location,
        images,
        status:      'pending_review',
        adminNote:   '',
        isFeatured:  false,
        views:       0,
        reservedOrderId: null,
        approvedAt:  null,
        soldAt:      null,
        createdAt:   _now(),
      };
      const list = this._all();
      list.push(listing);
      _set(K.LISTINGS, list);

      Notifications.add(sellerId, 'listing_submitted',
        `Your listing "${title}" has been submitted. We will review it within 24 hours.`, listing.id);

      return { data: listing };
    },

    _update(id, updates) {
      const list = this._all();
      const idx  = list.findIndex(l => l.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...updates, updatedAt: _now() };
      _set(K.LISTINGS, list);
      return list[idx];
    },

    // Admin actions
    approve(id, adminNote = '') {
      const l = this._update(id, { status: 'approved', adminNote, approvedAt: _now() });
      if (l) Notifications.add(l.sellerId, 'listing_approved',
        `Great news! Your listing "${l.title}" has been approved and is now live on the marketplace.`, id);
      return { data: l };
    },

    reject(id, adminNote = 'Does not meet listing guidelines.') {
      const l = this._update(id, { status: 'rejected', adminNote });
      if (l) Notifications.add(l.sellerId, 'listing_rejected',
        `Your listing "${l.title}" was not approved. Reason: ${adminNote}`, id);
      return { data: l };
    },

    suspend(id) {
      const l = this._update(id, { status: 'suspended' });
      if (l) Notifications.add(l.sellerId, 'listing_suspended',
        `Your listing "${l.title}" has been suspended by admin. Contact support for details.`, id);
      return { data: l };
    },

    toggleFeatured(id) {
      const l  = this._all().find(x => x.id === id);
      if (!l) return { error: 'Listing not found.' };
      const updated = this._update(id, { isFeatured: !l.isFeatured });
      return { data: updated };
    },

    reserve(id, orderId) {
      return this._update(id, { status: 'reserved', reservedOrderId: orderId });
    },

    markSold(id) {
      return this._update(id, { status: 'sold', soldAt: _now(), reservedOrderId: null });
    },

    restore(id) { // back to approved if order cancelled
      return this._update(id, { status: 'approved', reservedOrderId: null });
    },
  };

  // ──────────────────────────────────────────────
  // ORDERS — ESCROW ENGINE
  // ──────────────────────────────────────────────
  const Orders = {
    _all() { return _get(K.ORDERS); },

    getById(id) {
      return this._all().find(o => o.id === id) || null;
    },

    getByBuyer(buyerId) {
      return this._all()
        .filter(o => o.buyerId === buyerId)
        .sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
    },

    getBySeller(sellerId) {
      return this._all()
        .filter(o => o.sellerId === sellerId)
        .sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
    },

    getAdmin({ status, search, page = 0, limit = 50 } = {}) {
      let list = this._all();
      if (status) list = list.filter(o => o.status === status);
      if (search) list = list.filter(o =>
        o.listingTitle.toLowerCase().includes(search.toLowerCase()) ||
        o.buyerName.toLowerCase().includes(search.toLowerCase()) ||
        o.sellerName.toLowerCase().includes(search.toLowerCase())
      );
      return list
        .sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt))
        .slice(page * limit, page * limit + limit);
    },

    create({ buyerId, buyerName, buyerPhone = '', listingId }) {
      const listing = Listings._all().find(l => l.id === listingId);
      if (!listing)                    return { error: 'Listing not found.' };
      if (listing.status !== 'approved') return { error: 'This item is no longer available.' };
      if (listing.sellerId === buyerId)  return { error: 'You cannot buy your own listing.' };

      const FEE_RATE    = 0.07;
      const serviceFee  = Math.round(listing.price * FEE_RATE);
      const sellerPayout = listing.price - serviceFee;

      const order = {
        id:            _nextId('order'),
        buyerId, buyerName, buyerPhone,
        sellerId:      listing.sellerId,
        sellerName:    listing.sellerName,
        listingId,
        listingTitle:  listing.title,
        listingImage:  listing.images?.[0] || null,
        listingCategory: listing.category,
        itemPrice:     listing.price,
        serviceFee,
        sellerPayout,
        status:        'pending_payment',
        paymentRef:    null,
        paymentMethod: null,
        cancelReason:  null,
        paymentConfirmedAt:   null,
        deliveryConfirmedAt:  null,
        escrowReleasedAt:     null,
        createdAt:     _now(),
        timeline: [{
          status: 'pending_payment',
          at:     _now(),
          note:   'Order created. Awaiting payment to ClutterFree NG escrow.',
        }],
      };

      const orders = this._all();
      orders.push(order);
      _set(K.ORDERS, orders);

      // Reserve the listing so no one else can buy it
      Listings.reserve(listingId, order.id);

      // Notifications
      Notifications.add(buyerId, 'order_created',
        `Order placed for "${listing.title}". Please pay ₦${listing.price.toLocaleString()} to ClutterFree NG to continue.`, order.id);
      Notifications.add(listing.sellerId, 'order_incoming',
        `Someone wants to buy "${listing.title}"! Waiting for payment confirmation.`, order.id);

      return { data: order };
    },

    // ── ADMIN: confirm payment received ──────────
    confirmPayment(orderId, paymentRef, paymentMethod = 'bank_transfer') {
      const order = this.getById(orderId);
      if (!order)                           return { error: 'Order not found.' };
      if (order.status !== 'pending_payment') return { error: 'Order is not pending payment.' };

      const newTimeline = [
        ...order.timeline,
        { status:'payment_confirmed', at:_now(), note:`Payment confirmed by admin. Ref: ${paymentRef}. Seller notified to deliver.` },
      ];
      const updated = this._update(orderId, {
        status:             'payment_confirmed',
        paymentRef,
        paymentMethod,
        paymentConfirmedAt: _now(),
        timeline:           newTimeline,
      });

      // Mark listing sold (funds in escrow, won't re-list)
      Listings.markSold(order.listingId);

      // Notifications
      Notifications.add(order.sellerId, 'payment_confirmed',
        `Payment of ₦${order.itemPrice.toLocaleString()} has been confirmed for "${order.listingTitle}". Please deliver the item to the buyer immediately.`, orderId);
      Notifications.add(order.buyerId, 'payment_confirmed',
        `Your payment for "${order.listingTitle}" is confirmed and held in escrow. The seller has been notified to deliver.`, orderId);

      return { data: updated };
    },

    // ── BUYER: confirm they received item ─────────
    confirmDelivery(orderId, buyerId) {
      const order = this.getById(orderId);
      if (!order)                              return { error: 'Order not found.' };
      if (order.buyerId !== buyerId)           return { error: 'Access denied.' };
      if (order.status !== 'payment_confirmed') return { error: 'Order is not in escrow state.' };

      const newTimeline = [
        ...order.timeline,
        { status:'completed', at:_now(), note:'Buyer confirmed delivery. Escrow released to seller.' },
      ];
      const updated = this._update(orderId, {
        status:               'completed',
        deliveryConfirmedAt:  _now(),
        escrowReleasedAt:     _now(),
        timeline:             newTimeline,
      });

      Notifications.add(order.sellerId, 'funds_released',
        `Delivery confirmed! ₦${order.sellerPayout.toLocaleString()} will be transferred to your bank account within 24 hours.`, orderId);
      Notifications.add(order.buyerId, 'order_completed',
        `Order complete! Thank you for using ClutterFree NG.`, orderId);

      return { data: updated };
    },

    // ── Admin/buyer: cancel order ──────────────────
    cancel(orderId, reason = '', actorId = null) {
      const order = this.getById(orderId);
      if (!order) return { error: 'Order not found.' };
      if (['completed','refunded'].includes(order.status)) return { error: 'Cannot cancel a completed order.' };

      const newTimeline = [
        ...order.timeline,
        { status:'cancelled', at:_now(), note:`Cancelled. Reason: ${reason || 'No reason given.'}` },
      ];
      const updated = this._update(orderId, {
        status:       'cancelled',
        cancelReason: reason,
        timeline:     newTimeline,
      });

      // Restore listing to marketplace
      Listings.restore(order.listingId);

      Notifications.add(order.buyerId,  'order_cancelled', `Your order for "${order.listingTitle}" was cancelled. ${reason}`, orderId);
      Notifications.add(order.sellerId, 'order_cancelled', `The order for "${order.listingTitle}" was cancelled.`, orderId);

      return { data: updated };
    },

    _update(id, updates) {
      const orders = this._all();
      const idx    = orders.findIndex(o => o.id === id);
      if (idx === -1) return null;
      orders[idx] = { ...orders[idx], ...updates };
      _set(K.ORDERS, orders);
      return orders[idx];
    },
  };

  // ──────────────────────────────────────────────
  // NOTIFICATIONS
  // ──────────────────────────────────────────────
  const Notifications = {
    _all() { return _get(K.NOTIFS); },

    getByUser(userId, { unreadOnly = false, limit = 40 } = {}) {
      let list = this._all().filter(n => n.userId === userId);
      if (unreadOnly) list = list.filter(n => !n.read);
      return list
        .sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt))
        .slice(0, limit);
    },

    getUnreadCount(userId) {
      return this._all().filter(n => n.userId === userId && !n.read).length;
    },

    add(userId, type, message, refId = null) {
      const notifs = this._all();
      notifs.push({
        id:        _nextId('notif'),
        userId, type, message, refId,
        read:      false,
        createdAt: _now(),
      });
      _set(K.NOTIFS, notifs);
    },

    markRead(id) {
      const notifs = this._all();
      const n = notifs.find(x => x.id === id);
      if (n) { n.read = true; _set(K.NOTIFS, notifs); }
    },

    markAllRead(userId) {
      const notifs = this._all();
      notifs.forEach(n => { if (n.userId === userId) n.read = true; });
      _set(K.NOTIFS, notifs);
    },
  };

  // ──────────────────────────────────────────────
  // ANALYTICS — ADMIN STATS
  // ──────────────────────────────────────────────
  const Analytics = {
    getStats() {
      const users    = _get(K.USERS).filter(u => u.role !== 'admin');
      const listings = _get(K.LISTINGS);
      const orders   = _get(K.ORDERS);
      const completed = orders.filter(o => o.status === 'completed');
      const inEscrow  = orders.filter(o => o.status === 'payment_confirmed');
      const revenue   = completed.reduce((s,o) => s + (o.serviceFee   || 0), 0);
      const gmv       = completed.reduce((s,o) => s + (o.itemPrice     || 0), 0);
      const escrow    = inEscrow.reduce( (s,o) => s + (o.itemPrice     || 0), 0);

      return {
        totalUsers:       users.length,
        totalListings:    listings.length,
        pendingListings:  listings.filter(l => l.status === 'pending_review').length,
        approvedListings: listings.filter(l => l.status === 'approved').length,
        totalOrders:      orders.length,
        completedOrders:  completed.length,
        pendingOrders:    orders.filter(o => o.status === 'pending_payment').length,
        inEscrow:         inEscrow.length,
        totalRevenue:     revenue,
        totalGMV:         gmv,
        escrowBalance:    escrow,
      };
    },

    getMonthlyRevenue(months = 6) {
      const since  = new Date();
      since.setMonth(since.getMonth() - months);
      return _get(K.ORDERS)
        .filter(o => o.status === 'completed' && new Date(o.createdAt) >= since)
        .map(o => ({ createdAt: o.createdAt, serviceFee: o.serviceFee, itemPrice: o.itemPrice }));
    },
  };

  // ──────────────────────────────────────────────
  // IMAGE UPLOAD — Cloudinary
  // ──────────────────────────────────────────────
  async function uploadImage(file, folder = 'listings') {
    const cfg = window.CONFIG;
    if (!cfg?.CLOUDINARY_CLOUD_NAME || cfg.CLOUDINARY_CLOUD_NAME.includes('YOUR')) {
      // Dev fallback: return a placeholder URL
      return { url: `https://placehold.co/600x400/7C3AED/FFFFFF?text=${encodeURIComponent(file.name)}` };
    }
    const fd = new FormData();
    fd.append('file',          file);
    fd.append('upload_preset', cfg.CLOUDINARY_UPLOAD_PRESET);
    fd.append('folder',        `clutterfreeng/${folder}`);
    try {
      const res  = await fetch(`https://api.cloudinary.com/v1_1/${cfg.CLOUDINARY_CLOUD_NAME}/image/upload`, { method:'POST', body:fd });
      const json = await res.json();
      if (json.secure_url) return { url: json.secure_url, publicId: json.public_id };
      return { error: json.error?.message || 'Upload failed.' };
    } catch(e) {
      return { error: e.message };
    }
  }

  // ──────────────────────────────────────────────
  // PAYSTACK HELPER
  // ──────────────────────────────────────────────
  function payWithPaystack({ email, amount, orderId, onSuccess, onClose }) {
    const key = window.CONFIG?.PAYSTACK_PUBLIC_KEY;
    if (!key || key.includes('YOUR')) {
      // Dev mode: simulate payment
      const fakeRef = `DEV_${Date.now()}`;
      if (confirm(`[DEV MODE] Simulate Paystack payment of ₦${amount.toLocaleString()}?\nThis would charge the buyer in production.`)) {
        onSuccess && onSuccess({ reference: fakeRef });
      } else {
        onClose && onClose();
      }
      return;
    }
    const handler = PaystackPop.setup({
      key,
      email,
      amount:   Math.round(amount * 100),  // kobo
      currency: 'NGN',
      ref:      `CFNG-${orderId}-${Date.now()}`,
      metadata: { order_id: orderId },
      callback: (res)  => onSuccess && onSuccess(res),
      onClose:  ()     => onClose   && onClose(),
    });
    handler.openIframe();
  }

  // ──────────────────────────────────────────────
  // INIT ON LOAD
  // ──────────────────────────────────────────────
  _init();

  // ──────────────────────────────────────────────
  // PUBLIC API
  // ──────────────────────────────────────────────
  return {
    Auth,
    Users,
    Listings,
    Orders,
    Notifications,
    Analytics,
    uploadImage,
    payWithPaystack,

    // Convenience shortcuts used in pages:
    // DB.getSession()   → DB.Auth.getSession()
    getSession:       ()  => Auth.getSession(),
    currentUser:      ()  => Auth.currentUser(),
    isAdmin:          ()  => Auth.isAdmin(),
  };

})();

// Make globally available
window.DB = DB;
