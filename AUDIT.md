# Taj Mahal Restaurant Web App — Comprehensive Production Audit & Upgrade Plan

**Platform**: React 19 + TanStack Start (SSR) + Supabase + Tailwind CSS v4  
**Date**: October 2026  
**Branch**: `audit/production-upgrade`  
**Author**: asmodeus-oos <mohamed20020093@gmail.com>  

---

## Executive Summary
Taj Mahal New Damietta is a high-end bilingual (Arabic RTL / English LTR) online food ordering platform and staff portal. This audit evaluates the entire stack across stability, UI/UX responsiveness, security, SEO, accessibility, and performance. Every identified issue is cataloged below with severity and resolution strategy.

---

## Phase 1: Bugs & Stability

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **BUG-01** | `role` variable undefined in `src/lib/staff-products.functions.ts` (line 231) causing compilation error and permission crashes | **Critical** | `src/lib/staff-products.functions.ts` | Replace undefined `role` with `roles` array check. |
| **BUG-02** | `supabase` client undeclared/unimported in `src/routes/staff.products.tsx` (line 149) | **Critical** | `src/routes/staff.products.tsx` | Import `supabase` from `@/integrations/supabase/client`. |
| **BUG-03** | `formData.variants` property mismatch in `ProductWizard.tsx` line 1945 | **High** | `src/components/staff/ProductWizard.tsx` | Standardize property check to form's variant collection. |
| **BUG-04** | Index signature property access (`TS4111`) for `full_name` and `phone` | **Medium** | `src/components/CustomerAuthDialog.tsx`, `src/routes/$branchSlug.checkout.tsx` | Use bracket notation `['full_name']` and `['phone']` or typed interface. |
| **BUG-05** | Promo code validation on client is hardcoded (`PROMOS`), ignoring dynamic database coupons from `coupons` table | **High** | `src/lib/cart.tsx`, `src/routes/$branchSlug.cart.tsx`, `src/routes/$branchSlug.checkout.tsx` | Connect client cart to server function `validateCoupon` with async validation and fallback. |
| **BUG-06** | `crypto.randomUUID()` invocation without fallback on older mobile WebViews | **Medium** | `src/lib/cart.tsx`, `src/routes/$branchSlug.checkout.tsx` | Implement resilient UUID utility with fallback generator. |
| **BUG-07** | Delivery fee in cart drawer is static (2500) rather than respecting selected branch/zone fees | **Medium** | `src/lib/cart.tsx`, `src/components/CartDrawer.tsx` | Support dynamic zone fee calculation in cart drawer. |

---

## Phase 2: Responsiveness & Layout

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **RESP-01** | Mobile browsers suffer 100vh toolbar jumps and bottom clipping | **High** | `src/styles.css`, layouts | Migrate height definitions to `100dvh` and add `pb-[env(safe-area-inset-bottom)]`. |
| **RESP-02** | Fixed container widths (`w-84`, `w-56`) causing cramped cards on 360px–390px viewports | **High** | `src/routes/$branchSlug.index.tsx`, `src/components/ScrollRail.tsx` | Use fluid layout with CSS container queries and clamp formulas. |
| **RESP-03** | Sidebar sliding translation in `staff.tsx` uses physical ternary classes | **Medium** | `src/routes/staff.tsx` | Standardize on logical RTL/LTR properties and transitions. |
| **RESP-04** | Interactive touch targets below 44px on mobile (table action icons, quantity steppers) | **Medium** | `src/components/ItemCard.tsx`, `src/routes/admin.tsx` | Ensure minimum 44×44px hit-box using `.tap` utility. |
| **RESP-05** | Header and search overlay spacing at 320px–375px screens | **Medium** | `src/components/Header.tsx`, `src/components/SearchOverlay.tsx` | Apply fluid padding and responsive logo/search input constraints. |

---

## Phase 3: UI Component Polish & Design System

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **UI-01** | Missing non-backdrop fallback for browsers lacking `backdrop-filter` | **Medium** | `src/styles.css` | Verify and harden `@supports not (backdrop-filter: blur(1px))` fallbacks. |
| **UI-02** | Switch/toggle components lack standard ARIA role and keyboard focus ring | **Medium** | `src/components/ui/switch.tsx`, `ProductWizard.tsx` | Add `role="switch"`, `aria-checked`, and visible focus rings. |
| **UI-03** | Text contrast in dark mode against secondary cards | **Low** | `src/styles.css` | Audit color contrast ratios for WCAG AA compliance (4.5:1 min). |
| **UI-04** | Micro-interactions respect `prefers-reduced-motion` | **Low** | `src/components/Ambient.tsx`, `src/components/ItemCard.tsx` | Guard framer-motion animations with reduced motion checks. |

---

## Phase 4: Missing Storefront Features

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **FEAT-01** | Customer account: Reorder previous order button | **High** | `src/routes/$branchSlug.order.$orderId.tsx`, `src/components/UserAvatarMenu.tsx` | Add 1-click reorder action that loads past order items into active cart. |
| **FEAT-02** | WhatsApp live customer support button for active orders | **Medium** | `src/routes/$branchSlug.order.$orderId.tsx`, `src/components/Footer.tsx` | Add dynamic WhatsApp floating button with prefilled order number. |
| **FEAT-03** | PWA install prompt & offline indicators | **Medium** | `public/manifest.webmanifest`, `src/routes/__root.tsx` | Ensure manifest completeness, theme colors, and PWA icons. |
| **FEAT-04** | Customer address book management | **Medium** | `src/routes/$branchSlug.checkout.tsx` | Enable editing and deleting saved addresses in checkout. |

---

## Phase 5: Missing Admin Features

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **ADM-01** | Sound & audio alert when new incoming orders arrive | **High** | `src/routes/admin.tsx` | Implement Web Audio chime trigger on Supabase Realtime order insert. |
| **ADM-02** | Printable kitchen ticket / receipt format (80mm POS slip) | **High** | `src/routes/admin.tsx` | Add dedicated `@media print` thermal ticket modal and print button. |
| **ADM-03** | Admin analytics dashboard overview (daily revenue, order count) | **Medium** | `src/routes/admin.tsx` | Add quick analytics statistics cards to the admin dashboard. |
| **ADM-04** | Server-side audit log tracking on order cancellations and refunds | **Medium** | `src/lib/admin.functions.ts` | Log all status changes to `audit_logs` table. |

---

## Phase 6: Security

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **SEC-01** | Unauthenticated execution of server functions in `admin.functions.ts` | **Critical** | `src/lib/admin.functions.ts` | Add mandatory authentication & staff role verification on every admin server function. |
| **SEC-02** | Server-side price recalculation verification | **High** | `src/lib/orders.functions.ts` | Confirmed server recalculates totals from base_price + variants + options. |
| **SEC-03** | Security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy) | **High** | `src/server.ts`, `src/routes/__root.tsx` | Enforce complete security headers suite on SSR server responses. |
| **SEC-04** | Rate limiting on authentication and order creation | **High** | `src/lib/orders.functions.ts`, `src/lib/staff-auth.functions.ts` | Verified in-memory sliding window rate limiters. |

---

## Phase 7: SEO

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **SEO-01** | JSON-LD schema markup for Restaurant, Menu, and LocalBusiness | **High** | `src/routes/$branchSlug.index.tsx`, `src/routes/__root.tsx` | Add schema.org structured data scripts in document head. |
| **SEO-02** | Dynamic `sitemap.xml` and `robots.txt` verification | **Medium** | `public/sitemap.xml`, `public/robots.txt` | Ensure both Arabic and English URLs are indexed with alternate hreflang. |
| **SEO-03** | Missing canonical links and bilingual OpenGraph tags | **Medium** | `src/routes/$branchSlug.tsx`, `src/routes/__root.tsx` | Add dynamic canonical links per branch and language. |

---

## Phase 8: Performance

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **PERF-01** | Image loading optimization (WebP/AVIF format, explicit width/height) | **High** | `src/components/ItemCard.tsx`, `src/routes/$branchSlug.index.tsx` | Add explicit dimensions and decoding="async" to eliminate layout shift. |
| **PERF-02** | Preconnect and preload for critical fonts | **Medium** | `src/routes/__root.tsx` | Preconnect to fonts.googleapis.com and fonts.gstatic.com with font-display: swap. |
| **PERF-03** | Database indexes on frequently filtered columns | **High** | `supabase/migrations/` | Ensure indexes on `orders(status, created_at)`, `items(category_id, sort_order)`. |

---

## Phase 9: Accessibility & QA

| ID | Issue Description | Severity | File(s) | Fix Plan |
|---|---|---|---|---|
| **A11Y-01** | Screen reader landmark tags and skip navigation link | **Medium** | `src/routes/__root.tsx`, `src/components/Header.tsx` | Add skip-to-content anchor and proper `<main>`, `<nav>`, `<header>` semantics. |
| **A11Y-02** | ARIA labels on icon-only buttons | **Medium** | `src/components/ItemCard.tsx`, `src/components/Header.tsx` | Ensure every button has descriptive `aria-label` or visible text. |
| **A11Y-03** | Full regression testing across AR/EN, Light/Dark, Mobile/Desktop | **High** | Full application | Execute complete user and admin journeys end-to-end. |

---

## Action Plan & Phased Rollout
1. **Phase 1**: Fix all TypeScript compilation errors, unhandled variables, secure admin RPCs, and cart coupon logic.
2. **Phase 2**: Harden fluid responsiveness, safe-area insets, 100dvh, and RTL logical properties.
3. **Phase 3**: Polish design tokens, liquid-glass fidelity, switch accessibility, and micro-interactions.
4. **Phase 4**: Add 1-click reorder, dynamic WhatsApp support, and PWA manifest enhancements.
5. **Phase 5**: Implement new order sound chime, 80mm printable kitchen receipt, and admin analytics overview.
6. **Phase 6**: Secure all admin RPCs with server-side role authentication, RLS hardening, and security headers.
7. **Phase 7**: Inject JSON-LD structured data and optimize bilingual meta/canonical tags.
8. **Phase 8**: Optimize images, fonts, and database indexes.
9. **Phase 9**: Add accessibility skip links, ARIA labels, and complete full QA verification.
