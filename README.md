# ClutterFree NG — MVP v1.0

> Declutter. Sell. Trust.
> Nigeria's safest marketplace for pre-owned items — escrow-protected, Abuja-focused.

This MVP runs **entirely in the browser** using `localStorage` as its database — no
backend, no signup cost, no hosting bill. Open `index.html` and it just works.
When you're ready to scale beyond one device, follow the Supabase migration notes
at the bottom of this file.

---

## 🗂 File Structure

```
cfng/
├── index.html                     ← Landing page
│
├── pages/
│   ├── auth/
│   │   ├── register.html          ← Sign up (buyer or seller)
│   │   ├── login.html             ← Log in
│   │   └── forgot-password.html   ← Password reset (WhatsApp support in MVP mode)
│   │
│   ├── seller/
│   │   ├── dashboard.html         ← Seller overview
│   │   ├── sell.html              ← Create a new listing
│   │   ├── my-listings.html       ← Manage all listings
│   │   └── my-orders.html         ← Sales orders
│   │
│   ├── buyer/
│   │   ├── dashboard.html         ← Buyer overview
│   │   └── my-orders.html         ← Purchase history
│   │
│   └── shared/
│       ├── browse.html            ← Public marketplace
│       ├── listing.html           ← Single listing + buy flow
│       ├── order.html             ← Order detail + timeline (buyer & seller)
│       ├── notifications.html     ← In-app notifications
│       ├── profile.html           ← Account settings
│       └── how-it-works.html      ← Public explainer page
│
├── admin/
│   ├── index.html                 ← Revenue dashboard
│   ├── listings.html              ← Listing approval queue
│   ├── orders.html                ← Escrow order management
│   └── users.html                 ← User management
│
├── css/
│   ├── main.css                   ← Design system + global styles
│   ├── landing.css                ← Landing & auth page styles
│   ├── dashboard.css              ← Dashboard/seller/buyer styles
│   └── admin.css                  ← Admin panel styles
│
├── js/
│   ├── config.js                  ← ⚙️ Your keys go here (optional for MVP)
│   ├── db.js                      ← ALL data logic (users, listings, orders, notifs)
│   ├── auth.js                    ← Thin auth wrapper used by every page
│   ├── app.js                     ← Shared UI utilities (toasts, cards, badges…)
│   └── dashnav.js                 ← Dashboard sidebar renderer
│
└── supabase/
    └── schema.sql                 ← PostgreSQL schema for when you outgrow localStorage
```

**Why this structure:** pages are grouped by *who uses them* (auth / seller / buyer /
shared) instead of by feature, so it's obvious where to add new seller-only or
buyer-only screens later. `admin/` stays fully separate since it's a different
application surface with its own sidebar and its own security gate
(`Auth.requireAdmin()` on every page).

---

## 🚀 Running It (Zero Setup)

1. Unzip the folder.
2. Open `index.html` in your browser — or better, serve it locally so paths resolve correctly:
   ```bash
   cd cfng
   python3 -m http.server 8000
   # visit http://localhost:8000
   ```
3. That's it. A demo admin account and 8 sample listings are seeded automatically.

**Demo Admin Login:**
```
Email:    admin@clutterfreeng.com
Password: Admin@2026
```

Everything — accounts, listings, orders, notifications — is stored in your
browser's `localStorage` under keys prefixed `cfng_`. Clearing site data resets
the app back to the seeded demo state.

---

## 💻 Deploying for Real Users (GitHub Pages)

```bash
git init
git add .
git commit -m "ClutterFree NG MVP v1.0"
git remote add origin https://github.com/YOUR_USERNAME/clutterfreeng.git
git push -u origin main
```
Then: **GitHub → Settings → Pages → Source: main branch → / (root)**

⚠️ **Important limitation:** because this MVP uses `localStorage`, data is
**per-browser, per-device** — a seller's listing made on their phone won't be
visible to a buyer on a different laptop. This is fine for an internal demo,
investor walkthrough, or single-device pilot, but **not for real multi-user
traffic**. For that, follow the Supabase migration below before launching publicly.

---

## 💰 Business Model Implemented

| Feature | Status |
|---|---|
| 7% service fee on completed sales | ✅ Calculated automatically per order |
| Manual escrow confirmation (admin) | ✅ Admin → Escrow Orders → Confirm Payment |
| Paystack payment popup | ✅ Wired up — falls back to a simulated payment if no live key is set |
| Cloudinary image upload | ✅ Wired up — falls back to placeholder images if no key is set |
| Featured listings | ✅ Admin can toggle ⭐ on any listing |
| Listing approval queue | ✅ Full pending → approved/rejected workflow |
| User suspend/verify/blacklist | ✅ Admin → User Management |

---

## 🔄 Transaction Flow

```
Seller Lists Item  (pages/seller/sell.html)
       ↓
Admin Reviews       (admin/listings.html)
       ↓
Listing Goes Live   (pages/shared/browse.html)
       ↓
Buyer Places Order → Pays via Paystack   (pages/shared/listing.html)
       ↓
Admin Confirms Payment  (admin/orders.html → "Confirm Payment")
       ↓
Seller Notified → Delivers Item
       ↓
Buyer Confirms Receipt  (pages/buyer/dashboard.html or order.html)
       ↓
Funds marked released to seller (manual bank transfer, tracked in system)
       ↓
ClutterFree NG keeps the 7% service fee
```

---

## ⚙️ Optional: Connect Real Services

Open `js/config.js` and fill in any of these — each is independent, add them
whenever you're ready:

```javascript
CLOUDINARY_CLOUD_NAME:    'your-cloud-name',       // real image hosting
CLOUDINARY_UPLOAD_PRESET: 'clutterfreeng_listings', // unsigned preset, free tier
PAYSTACK_PUBLIC_KEY:      'pk_live_xxxxxxxxxxxx',   // real payments
COMPANY_ACCT_NO:          '0000000000',             // your Moniepoint account
```

Until these are filled in, the app runs in **dev/demo mode**: image uploads show
a placeholder graphic, and "Pay with Paystack" shows a confirm dialog that
simulates a successful payment — so you can demo the entire flow end-to-end
without spending anything.

---

## 🗃️ Migrating to Supabase (when you need multi-device data)

`supabase/schema.sql` contains the full PostgreSQL schema with Row Level
Security policies, ready to paste into the Supabase SQL editor. The migration
path:

1. Create a free Supabase project, run `schema.sql`.
2. Swap the internals of `js/db.js` — every method (`DB.Listings.create`,
   `DB.Orders.confirmPayment`, etc.) keeps the **same name and signature**, so
   no page-level code needs to change. Only the storage engine underneath swaps
   from `localStorage` to `supabase-js` queries.
3. Swap `js/auth.js` to call Supabase Auth instead of `DB.Auth` (bcrypt-hashed
   passwords, email verification, password reset — all handled by Supabase).

This is intentionally designed so you can launch today on localStorage, validate
the idea, and upgrade the data layer later without rewriting your UI.

---

## 🔒 Security Notes (MVP vs Production)

| Concern | MVP (now) | Production (after Supabase migration) |
|---|---|---|
| Passwords | Stored in localStorage (plain) | bcrypt-hashed by Supabase Auth |
| Data scope | Per-browser only | Shared PostgreSQL database |
| Admin access | Role check in JS | Role check in JS **+** database-level RLS policies |
| Payments | Paystack popup (or simulated) | Same — Paystack is already production-grade |

**Do not use the MVP's password storage for real user accounts in production.**
It is intentionally simple to remove all setup friction during early validation.

---

## 📞 Support Contact

WhatsApp: [080 7981 8241](https://wa.me/2348079818241)
Instagram / Facebook: @clutterfreeng

---

*Built with HTML · CSS · JavaScript · localStorage (MVP) → Supabase (production) · Cloudinary · Paystack*
*Current cost to run: ₦0*
