/**
 * ============================================================
 * CLUTTERFREENG — CONFIG
 * ============================================================
 * MVP MODE: Works immediately with localStorage — no setup needed.
 * Demo admin login: admin@clutterfreeng.com / Admin@2026
 *
 * TO GO LIVE (optional upgrades):
 *  - Cloudinary: real image hosting (replaces placeholder images)
 *  - Paystack:   real payments (replaces simulated payment popup)
 *  - Supabase:   real multi-device database (replaces localStorage)
 *    See /supabase/schema.sql for the full migration path.
 * ============================================================
 */
const CONFIG = {
  // ── Cloudinary (optional — leave as-is to use placeholder images) ──
  CLOUDINARY_CLOUD_NAME:    'YOUR_CLOUD_NAME',
  CLOUDINARY_UPLOAD_PRESET: 'clutterfreeng_listings',

  // ── Paystack (optional — leave as-is to simulate payments) ──
  PAYSTACK_PUBLIC_KEY: 'YOUR_PAYSTACK_PUBLIC_KEY',

  // ── Business rules ──
  SERVICE_FEE_RATE: 0.07,
  CURRENCY: 'NGN',
  COMPANY_BANK: 'Moniepoint',
  COMPANY_ACCT_NAME: 'ClutterFree NG',
  COMPANY_ACCT_NO: '0000000000',

  // ── Site ──
  SITE_NAME: 'ClutterFree NG',
  SITE_TAGLINE: 'Declutter. Sell. Trust.',
  ADMIN_EMAIL: 'admin@clutterfreeng.com',
};
window.CONFIG = CONFIG;
