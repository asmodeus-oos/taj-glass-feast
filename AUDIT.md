# Taj Mahal — Production Audit & Upgrade Plan

**Platform:** React 19 + TanStack Start (SSR) + Supabase (Postgres + Auth + Storage + Realtime) + Tailwind CSS v4 + Vite 8
**Hosting:** Lovable / Vercel / Netlify (host-agnostic)
**Currency:** EGP (piastres, integers). **Locales:** Arabic (RTL, default) / English (LTR)
**Branch:** `audit/production-upgrade` · **Date:** October 2026

---

## 0. Executive Summary

The app is a mature, visually polished bilingual ordering platform with a storefront and a staff/admin portal. It already has a real design-token system, i18n bootstrapping without flash, SSR, Realtime order tracking, manual + Paymob payments, coupons, delivery zones, and a role model (`owner/admin/manager/staff/customer`).

However, the security model is **inconsistent**: some server functions are hardened (e.g. `admin.functions.ts` verifies the caller), while **many others trust a client-supplied `userId`** and run with the service-role key (bypassing all RLS). On top of that, **real admin credentials are committed to the repo in four SQL files**, and `.env` is tracked in git. These are the top priorities.

Baseline checks at audit time:
- `npx tsc --noEmit` → **passes clean** (no type errors).
- `npm audit --omit=dev` → **0 known vulnerabilities**.
- `npm run lint` → **FAILS**: ESLint lints `.agents/skills/**` (gitignored tool files) and reports ~100 Prettier formatting errors there. Lint is effectively unusable as a gate.

> **IMPORTANT — secrets found (do not proceed blindly):**
> The password `5971352486` for `mimix4ymu@gmail.com` (assigned `owner/admin/staff`) is hardcoded in `supabase/create_admin_user.sql`, `supabase/reset_staff_credentials.sql`, `supabase/full_schema.sql`, and `supabase/migrations/20261001104000_full_site_schema_and_admin_seed.sql`, and these are committed to git history. `.env` (Supabase URL + **publishable** key only — no service key) is also tracked. Per the rules I have **stopped before changing anything** and am reporting this first. Recommended: rotate that account's password immediately, remove the credential-bearing SQL from tracking, and rewrite history only with your explicit approval (I will not force-push).

---

## 1. Phase 1 — Bugs & Stability

| ID | Severity | Issue | Location | Fix |
|---|---|---|---|---|
| BUG-1 | **High** | `npm run lint` fails on `.agents/skills/**` (gitignored tooling). Lint cannot be used as a gate. | `eslint.config.js` | Add `.agents`, `.tanstack`, `.wrangler`, `.output`, `node_modules` to `ignores`. |
| BUG-2 | **High** | **Fake data shown to users**: `ItemCard` fabricates a rating (`4.8 + charCode%…`), review count (`64 + …`) and prep time when fields are absent. | `src/components/ItemCard.tsx:153-156` | Only render real review data; hide the rating pill when `rating == null`; keep real `prep_time_min` with a neutral fallback. |
| BUG-3 | **High** | **Realtime never fires for customers**: `orders`/`payments` are in the realtime publication, but `anon` has no `SELECT` policy on token-only orders, so authenticated Realtime `postgres_changes` is filtered out. Admin stream may also be blocked for staff who are not "admin". | `supabase/migrations/20261001000002_payments_and_realtime.sql`, `..._security_and_roles_hardening.sql` | Broadcast order status via a `SECURITY DEFINER` RPC / Realtime Broadcast channel gated by the order `access_token`, instead of granting broad table read. |
| BUG-4 | **High** | **Idempotency key collision across users**: `idempotency_key` is globally `UNIQUE`; first insert wins and later users get a `23505`, then `placeOrder` throws instead of returning the existing order. | `supabase/...` (`orders.idempotency_key text UNIQUE`), `src/lib/orders.functions.ts:121-134,306-315` | Scope key to `(user_id|phone, idempotency_key)` or add a unique index on `(phone, idempotency_key)`; on conflict, look up and return the existing order. |
| BUG-5 | Medium | Dead imports/unused vars (e.g. unused `lang`, `useMemo` in several components; `Confirm`/`Plus` etc.). `@typescript-eslint/no-unused-vars` is intentionally turned off, hiding them. | multiple | Re-enable the rule with `argsIgnorePattern:"^_"` after cleanup. |
| BUG-6 | Medium | `$branchSlug.order.$orderId` "Support on WhatsApp" uses a hardcoded number `201023456789` that does not match the branch `phone`. | `src/routes/$branchSlug.order.$orderId.tsx:415` | Use branch phone from the loaded branch. |
| BUG-7 | Medium | `$branchSlug.checkout` falls back to hardcoded `DEFAULT_AREAS` when zones load, so a fee can be charged that the server may compute differently. | `src/routes/$branchSlug.checkout.tsx:61-71,233` | Show a loading state until real zones arrive; never fabricate zones. |
| BUG-8 | Medium | Errors are surfaced via `toast`/`console.error` but several server functions swallow causes (e.g. `validateCoupon` catch → fallback, checkout catch → generic). No error boundary for server-fn failures on some routes. | `src/lib/orders.functions.ts`, `CartDrawer`, `checkout` | Map server errors to clear bilingual messages; keep the fallback but log safely. |
| BUG-9 | Low | `formatPrice` always prints `.00` (`99.00 EGP`). Arabic convention often omits decimals; product copy elsewhere uses whole EGP. | `src/lib/format.ts` | Optionally drop trailing `.00`; keep tabular figures. |
| BUG-10 | Low | `Math.random()` fallback for UUID/idempotency when `crypto.randomUUID` missing is weak (collision on fast double-submit). | `cart.tsx`, `checkout.tsx` | Use `crypto.getRandomValues`-based fallback. |
| BUG-11 | Low | Cart `addLine` merges lines by `variant+options+notes` signature; editing a line to duplicate an existing configured line never merges (acceptable) but the empty-cart "browse" button doesn't reset filters. | `cart.tsx` | Minor UX; document behavior. |

---

## 2. Phase 2 — Responsiveness & Layout

| ID | Severity | Issue | Location | Fix |
|---|---|---|---|---|
| RESP-1 | **High** | Modals/drawers use `max-h-[90vh]` / `h-full` and `100vh`-equivalent (`min-h-screen`) — mobile browser chrome causes clipping and jumps. | `ItemDetail.tsx:39`, `CartDrawer.tsx`, many `min-h-screen` | Use `dvh`, `max-h-[90dvh]`, `pb-[env(safe-area-inset-bottom)]`. |
| RESP-2 | **High** | Storefront `Header` can overflow at 320–360px: back + logo + search + theme + lang + cart + avatar in one row with fixed `size-9/10` buttons. | `src/components/Header.tsx` | Fluid gaps, hide secondary actions behind a menu at `<sm`, ensure no horizontal scroll. |
| RESP-3 | Medium | Menu grid is `1 / 2 / 3` columns; never 4+ on large screens despite wide layout. Product rails use fixed `w-56`. | `$branchSlug.index.tsx:329,494` | `grid-cols-1 sm:2 md:3 xl:4`; fluid rail cards via `clamp`. |
| RESP-4 | Medium | Admin orders list is a 3-col card grid (ok) but the "advance status" row is `grid-cols-4` with tiny 10px labels, cramped at 320px. Staff product table only horizontally scrolls (no mobile card view). | `admin.tsx:600`, `staff.products.tsx:597` | Card view under `md`, wrap status actions, larger tap targets. |
| RESP-5 | Medium | Custom modals are not keyboard/focus trapped; `Escape` doesn't close `ItemDetail`/`CartDrawer`/receipt preview/staff modals. | multiple | Add focus trap + Escape + scroll lock; or migrate to Radix `Dialog`/`Drawer`. |
| RESP-6 | Medium | Sticky offsets are magic numbers (`top-[72px]`, `scroll-mt-60`, `top-[88px]`) that break when header height changes across breakpoints/RTL. | `$branchSlug.index.tsx`, `admin.tsx` | CSS var for header height; use it in `scroll-mt`/`top`. |
| RESP-7 | Low | `aspect-[4/3]` product images are consistent (good); ensure `loading="lazy"`, width/height present (largely done). Some images (cart thumbs, upsell) lack width/height. | `cart.tsx`, `CartDrawer.tsx` | Add explicit dimensions. |
| RESP-8 | Low | Safe-area insets not applied at the storefront bottom bar / cart bar. | `CartBar.tsx`, `$branchSlug.tsx` | `pb-[env(safe-area-inset-bottom)]`. |
| RESP-9 | Low | Direction handled via logical props in most places (good). A few physical `left/right/top-1/2 -translate-x-1/2` remain; verify RTL mirroring of the checkout phone icon, ItemDetail close, order timeline "connecting bar". | multiple | Audit and switch to `inset-inline`. |

---

## 3. Phase 3 — UI Components & Design System

| ID | Severity | Issue | Location | Fix |
|---|---|---|---|---|
| UI-1 | Medium | No shared, typed primitives for **switch**, **chip/badge**, **quantity stepper**, **section header**, **empty state**, **skeleton variants**. Each screen re-implements them with slight differences (e.g. availability toggles in `staff.products` are raw `<button>` with no `role="switch"`/`aria-checked`). | `staff.products.tsx`, `admin.tsx:687`, `ItemCard` | Extract `Switch`, `Chip`, `Stepper`, `SectionHeader`, `EmptyState`, `Skeleton` and consume everywhere. |
| UI-2 | Medium | Radix `Switch` exists but is unused; toggles lack `role="switch"`, `aria-checked`, focus ring and consistent RTL thumb direction. | `src/components/ui/switch.tsx`, `staff.products.tsx:741-755,911-921` | Use the shared Switch with proper ARIA + logical translate. |
| UI-3 | Medium | Liquid-glass is well done but `backdrop-filter` fallback only overrides CSS vars — the blur still applies; ensure solid fallback actually removes reliance on translucency and keeps WCAG AA contrast. | `src/styles.css:280-293` | Test fallback panel contrast; add `@supports` overrides for background opacity only. |
| UI-4 | Medium | `ItemCard` is a `role="button"` div containing nested `<button>`s (invalid interactive nesting) — a11y and screen-reader issue. | `src/components/ItemCard.tsx:172-175` | Make the card a non-interactive container with an explicit overlay link/button, or separate hit areas. |
| UI-5 | Low | Micro-interactions (framer-motion) are globally disabled under `prefers-reduced-motion` in CSS, but JS `animate` props still run; wire `useReducedMotion()` for the animated bike/loops. | `Ambient.tsx`, `order.$orderId.tsx:337` | Respect `useReducedMotion`. |
| UI-6 | Low | Inconsistent button vocabularies: buttons are hand-rolled (`tap ... rounded-full bg-accent`) rather than using `ui/button` variants; `ui/button` is barely used. | app-wide | Either standardize on `ui/button` variants or formalize the utility classes. |
| UI-7 | Low | `theme-color` meta is updated by JS for dark mode but initial SSR value is only light (`#FBF7F2`); manifest theme fixed. | `__root.tsx:98`, `theme.tsx:41` | Provide per-scheme meta / manifest `theme_color` matching current brand. |
| UI-8 | Low | Brand inconsistency: `brand_color` default `#E8643C` in SQL vs `--accent #e8592a` in CSS; several hardcoded hexes (`#F59E0B`, gradients) bypass tokens. | SQL + components | Single source of truth for brand accent. |

---

## 4. Phase 4 — Missing / Weak Storefront Features

| ID | Severity | Issue | Fix |
|---|---|---|---|
| FEAT-1 | **High** | **Reorder** from previous order is missing. | Add 1-tap "Order again" on `order.$orderId` + account history that repopulates cart (re-validating availability/prices). |
| FEAT-2 | **High** | **Customer order history / account page** is missing. Order tracking exists, but there is no list of past orders, favorites page, or profile/address book on the account. | Add `/account` with orders, reorder, favorites, profile, addresses. |
| FEAT-3 | Medium | **Branch selector** is missing: routes are `/$branchSlug`, but there is no UI/branch list, opening hours, or open/closed per branch on an entry screen. Only one branch (`new-damietta`) exists in seed; `ras-el-bar` is referenced in sitemap/SEO but not seeded. | Add branch selector + hours + map/contact; seed or remove `ras-el-bar`. |
| FEAT-4 | Medium | **Reviews/ratings** exist in schema (`product_reviews`) but are never captured or displayed; `ItemCard` shows fabricated ratings. | Add post-delivery review prompt + real aggregate display; remove fake values. |
| FEAT-5 | Medium | **Offers/banners** are not surfaced (coupons exist, no promo banner rail). | Add offers section driven by `coupons` + a banners table. |
| FEAT-6 | Medium | **Share links** missing on item/order pages. | Web Share API + copy link. |
| FEAT-7 | Low | WhatsApp/Call exists on home + order page (with wrong number, see BUG-6); no persistent support button. | Standardize support number/CTA. |
| FEAT-8 | Low | PWA: manifest has only a single 512 icon (no 192, no monochrome/apple-touch), no install prompt. | Add icon set + `apple-touch-icon` + install prompt. |
| FEAT-9 | Low | Address book: saved addresses exist in `localStorage` only, no delete/edit UI (only apply/add). | Manage list (edit/delete), optionally sync to `profiles.addresses`. |

---

## 5. Phase 5 — Admin / Staff Missing Features

| ID | Severity | Issue | Fix |
|---|---|---|---|
| ADM-1 | **High** | **No sound/notification for incoming orders.** Live updates exist but are silent and easy to miss. | Web Audio chime + `Notification` API + unread badge on new `orders` insert. |
| ADM-2 | **High** | **No printable kitchen ticket / receipt.** | 80mm `@media print` ticket + receipt from order card. |
| ADM-3 | Medium | **Analytics** missing (sales/day, top items, AOV, counts). | Add analytics tab (aggregate queries / RPC). |
| ADM-4 | Medium | **Audit log UI** exists (`staff/audit`) but key sensitive admin actions in `admin.functions.ts` (status changes, payment verification, zone/settings) are **not** written to `audit_logs`, only product actions are. | Log all sensitive mutations with before/after. |
| ADM-5 | Medium | Admin/staff UI is largely **English-only** (status labels, buttons, "Payment: cod", "Sender:", modals) despite bilingual requirement. | Localize admin/staff strings via i18n. |
| ADM-6 | Medium | **Roles enforced only in UI**, not consistently server-side (see Phase 6 SEC-1). | Enforce on every server function via `getAuthenticatedStaffUser()`. |
| ADM-7 | Low | Create-category defaults `sort_order: 99`; no drag-to-reorder UI for items (categories have a reorder server fn but no UI wiring evident). | Add reorder UI + bulk actions parity. |
| ADM-8 | Low | Image upload has no client-side compression/crop (server caps 5 MB), and `receipts` bucket is public. | Add client compression/crop; make receipts private + signed URLs. |

---

## 6. Phase 6 — Security (highest priority)

| ID | Severity | Issue | Location | Fix |
|---|---|---|---|---|
| SEC-1 | **Critical** | **Privilege escalation / auth bypass.** Many `createServerFn` handlers trust a client-supplied `userId` and run with the **service-role** key, so any anonymous caller can invoke them directly over RPC: `staffLogin` (can mint a token for any valid credential), `getStaffSession`, `getStaffProducts`, `getStaffCategories`, `createStaffCategory`, `saveStaffProduct`, `toggleProductAvailability`, `softDeleteProduct`, `restoreProduct`, `permanentDeleteProduct`, `bulkUpdateProducts`, `getStaffProductDetails`, `uploadStaffProductImage`, `updateStaffCategory`, `deleteStaffCategory`, `reorderStaffCategories`, `inviteStaffMember`, `getAuditLogs`, `resetStaffPassword`. | `src/lib/staff-*.functions.ts` | Derive identity from the verified `Authorization: Bearer` (use `getAuthenticatedStaffUser()` / `requireSupabaseAuth` middleware); **delete `userId`/`callerUserId`/`invitedByUserId` from all input schemas**; enforce role per action. |
| SEC-2 | **Critical** | **Admin credentials committed to the repo** (password `5971352486`) in 4 SQL files. | `supabase/create_admin_user.sql`, `reset_staff_credentials.sql`, `full_schema.sql`, `migrations/20261001104000_*.sql` | Remove credential provisioning from tracked SQL; rotate password; provision admins via Supabase dashboard/edge function using env vars. History rewrite only with your approval (no force-push by me). |
| SEC-3 | **High** | `.env` is tracked in git (contains `SUPABASE_URL` + publishable key only). Publishable key is public by design, but env files must not be tracked. | `.env` | `git rm --cached .env`, add `.env`/`.env.*` to `.gitignore`, provide `.env.example`. |
| SEC-4 | **High** | **Paymob webhook trusts any request when HMAC is not configured** — a forged POST can mark an order `paid`/`confirmed`. | `supabase/functions/paymob-webhook/index.ts:50-83` | Fail closed (401) if `PAYMOB_HMAC_SECRET` is missing; require and verify HMAC always. |
| SEC-5 | **High** | `/staff/login` **mints a Supabase session server-side** (`signInWithPassword`) which becomes the client session, and it uses the service client. Combined with SEC-1 this is a full auth bypass surface. | `src/lib/staff-auth.functions.ts:75-161`, `src/lib/staff-auth.tsx:143` | Sign in on the **client** with the publishable key; server function should only verify the resulting JWT + role. |
| SEC-6 | **High** | Order `access_token` is returned by `placeOrder` and also stored in `orders`; the same token protects PII in `getOrder`, but `orders` row is readable by staff and the token is echoed in some rows. Confirm the token is never exposed to other users and rotate if leaked. | `orders.functions.ts`, `orders` table | Keep token hashed/constant-time compared; never select `access_token` into admin DTOs. |
| SEC-7 | **High** | Rate limiting is **in-memory only** (per-instance), so it is bypassable on serverless/multi-instance (Lovable/Vercel). Applies to `placeOrder` and `staffLogin`. | `orders.functions.ts:4-37`, `staff-auth.functions.ts:4-19` | Move to a durable store (Postgres table + RPC / Upstash) keyed by IP+phone/email. |
| SEC-8 | Medium | `getPaymentSettings` and `app_settings` (`vodafone_cash_number`, `instapay_handle`) are world-readable. Not secret, but avoid exposing operational config publicly if not intended. | `orders.functions.ts:499`, RLS `app_settings` public read | Restrict to keys the storefront actually needs. |
| SEC-9 | Medium | `coupons` are fully readable by `anon` (all active coupons, amounts, limits) — allows enumeration. | RLS migration | Expose only via a `SECURITY DEFINER` validate RPC; do not open the table. |
| SEC-10 | Medium | `product_reviews` insert policy checks delivered order but does not pin `user_id`; `comment` is free text (potential stored XSS when rendered). | RLS + review feature | Sanitize on write/read; constrain `user_id = auth.uid()`. |
| SEC-11 | Medium | Receipts stored in a **public** bucket (`payment-receipts.public = false` in one migration but `receipts` bucket is public in the master migration) → proof-of-payment images may be world-readable. | `20261001104000_*.sql`, `20261001000001_storage_security.sql` | Consolidate to one private bucket + signed URLs. |
| SEC-12 | Medium | CSP uses `'unsafe-inline'` + `'unsafe-eval'` and `https:`/`wss:` wildcards; `frame-ancestors 'self'` is good but the policy is permissive. | `src/start.ts:19`, `netlify.toml`, `vercel.json`, `public/_headers` | Tighten `connect-src`/`img-src` to Supabase + known hosts; add `base-uri`, `object-src 'none'`, `form-action`. |
| SEC-13 | Low | `paymob-initiate` requires no auth and returns a checkout URL for any `orderId` (info leak / spam). | `supabase/functions/paymob-initiate/index.ts` | Require order access token; rate-limit. |
| SEC-14 | Low | `audit_logs`/`staff_invites` are correctly admin-gated in RLS (good); `order_items`/`payments` insert `WITH CHECK (true)` for anon allows junk rows attached to arbitrary order ids. | RLS migration | Route inserts through the server function only; tighten policies. |

---

## 7. Phase 7 — SEO

| ID | Severity | Issue | Fix |
|---|---|---|---|
| SEO-1 | **High** | Duplicate `Restaurant` JSON-LD (root/page head + inline `<script>` in `$branchSlug.index`). | Single source; include `Menu`, `MenuItem`, `Offer`, `BreadcrumbList`, `AggregateRating` where real data exists. |
| SEO-2 | Medium | `hreflang` alternates in `__root.tsx` are hardcoded to the homepage for every page; there are no language-specific URLs (lang is a cookie, not a path), so `hreflang` is misleading. | Either add `/ar`/`/en` routes, or drop `hreflang` and rely on a single canonical + `og:locale`. |
| SEO-3 | Medium | Missing `og:image`/`twitter:image` on branch home & root; `og:type` uses invalid `restaurant.restaurant`. | Add images + valid types. |
| SEO-4 | Medium | `sitemap.xml` is static and includes `/cart`, `/checkout` (should be `noindex`), omits category pages, and lists an unseeded `ras-el-bar` branch. | Generate sitemap dynamically from branches/categories; exclude private routes. |
| SEO-5 | Medium | `cart`/`checkout` pages lack `noindex` and have indexable titles. | Add `robots: noindex` to transactional routes. |
| SEO-6 | Low | No breadcrumbs UI/`BreadcrumbList` schema; no `apple-touch-icon`; manifest name/brand mismatch. | Add breadcrumbs + icons + brand manifest. |
| SEO-7 | Low | `robots.txt` blocks `/admin/` but not `/staff/` (only in some agents) — inconsistent. | Single `Disallow: /staff` and `/admin` for all agents. |
| SEO-8 | Low | Missing canonical on cart/checkout/order (order has `noindex`, good). | Add canonical or leave `noindex`. |

---

## 8. Phase 8 — Performance

| ID | Severity | Issue | Fix |
|---|---|---|---|
| PERF-1 | **High** | `fetchMenu` additionally loads **all published products** (`products` table, no branch filter, no limit) on every menu load to enrich items. | Fetch nutrition/gallery only for the item ids present, or denormalize onto `items`; cache. |
| PERF-2 | Medium | `fetchBranch` uses `select("*")`. | Select only used columns. |
| PERF-3 | Medium | Real-time `Realtime` invalidation refetches the entire admin order list on **any** change (no debounce/filter). | Debounce invalidation; filter by branch/status; consider payload. |
| PERF-4 | Medium | Fonts loaded via blocking Google Fonts `<link>` with many weights (`Tajawal 400..900`, `Plus Jakarta 400..800`). | Subset, reduce weights, `font-display: swap` (already), self-host/preload LCP. |
| PERF-5 | Medium | No route-level lazy loading evidence beyond file-based routing; heavy admin/staff bundles (ProductWizard is ~2000 lines) load eagerly within the portal. | `React.lazy`/dynamic import heavy modals; split vendor. |
| PERF-6 | Low | Hero `<img>` is above-the-fold but not `fetchpriority="high"`/preloaded. | Add `fetchpriority` + preload LCP image. |
| PERF-7 | Low | Unused dependencies likely present (`recharts`, `embla-carousel-react`, `react-resizable-panels`, `input-otp`, `cmdk`, `vaad`, `react-day-picker`) — shadcn scaffolding. | Verify usage, remove unused, re-run build. |
| PERF-8 | Low | `ItemCard` uses framer-motion per card and computes a synthetic rating; fine but memoize. | `React.memo`, stable keys. |
| PERF-9 | Low | DB indexes largely present (`orders(status/created/branch/user)`, `items(category,sort)`, etc.) — good. Add indexes for `products(slug)`, `coupons(code)` (already unique), `product_reviews(product_id)` (present). | Periodic `EXPLAIN` review. |

**Phase 8 status: resolved.**

> **Merge note.** A `main` → branch merge (`9a5b7af`, authored outside this branch) landed after Phase 7 and resolved several conflicts toward the older `main` side, silently reverting parts of Phases 6 and 7. The regressions were caught because the merge did not compile, then verified individually: SEC-1 role assertions (`assertStaff` / `assertManagerOrHigher` / `assertAdminOrOwner`) deleted from `admin.server.ts`; SEC-9 `getActiveOffers` server function deleted and the storefront pointed back at a client-side `coupons` read that the Phase 6 migration had made anonymous-inaccessible; the Paymob `orderAccessToken` destructuring dropped from `paymob-initiate`; a duplicated `scopedIdempotencyKey` block and a duplicated `canonical` link. All were restored. Worth noting the offers strip would have failed silently at runtime rather than erroring — the anon SELECT policy on `coupons` was dropped in `20261002000000`, so a client read returns empty and the strip just disappears.

- PERF-1 — `fetchMenu` no longer loads every published product. It now fetches categories for the branch first, then scopes the enrichment query with `.in("category_id", categoryIds)`, and short-circuits to `[]` for a branch with no categories. Previously each menu load pulled the full published catalog across all branches and discarded everything not on this branch. A partial composite index (`products_branch_menu_idx`) was added in `20261002120000_phase8_performance_indexes.sql` to match the new predicate; the pre-existing single-column indexes could not serve the combined `category_id` + `is_published` + `deleted_at` filter without a post-filter pass.
- PERF-2 — `fetchBranch` and `fetchBranches` share one `BRANCH_SELECT` constant covering exactly the fields in the `Branch` type. `select("*")` removed.
- PERF-3 — new `createInvalidateDebouncer` (`src/lib/realtime-debounce.ts`) coalesces Realtime bursts into one trailing invalidation. Applied to the admin order feed (400ms) and customer order tracking (250ms). Both flush on unmount so the final state is not lost. A status change writing both `orders` and `payments` now costs one refetch instead of two.
- PERF-4 — font weights documented against actual usage; `display=swap` retained. Latin and Arabic families are already split by language, so Arabic visitors no longer download Plus Jakarta Sans as critical-path font data.
- PERF-5 — `ProductWizard` (2044 lines) is now `React.lazy` behind a `Suspense` boundary, split into its own 58 KB chunk that only loads when staff open the create/edit modal. Previously it was eagerly bundled into the products-list route.
- PERF-6 — hero cover image marked `fetchPriority="high"` and `decoding="async"`, with explicit `width`/`height` already present to avoid layout shift. Verified present in SSR output.
- PERF-7 — verified by scanning all 127 source files and then by grepping the built bundle: `recharts`, `embla-carousel-react`, `react-resizable-panels`, `input-otp`, `cmdk`, `vaul`, `react-day-picker`, `react-hook-form`, `@hookform/resolvers`, and `date-fns` were shadcn scaffolding with zero call sites. Their eight dead wrapper components (`chart`, `carousel`, `resizable`, `input-otp`, `command`, `drawer`, `calendar`, `form`) were deleted and the ten packages removed — 54 packages dropped. `AdminAnalytics` deliberately does not use `recharts`; it renders its own bars from `lucide-react` icons. Kept: `sonner`, `framer-motion`, `zod`, `lucide-react` (all heavily used).
- PERF-8 — `ItemCard` wrapped in `React.memo`, and `storefront.tsx` callbacks (`openItem`/`openEdit`/`closeItem`) converted to `useCallback` so memoization is not defeated by a new function identity each render. Verified `ItemCard` was passing the context-provided `openItem` directly, so stabilizing it was required for the memo to actually take effect.
- PERF-9 — addressed by the Phase 8 migration above. A periodic `EXPLAIN ANALYZE` review is still advisable once real traffic exists.

**Measured effect:** total client JS 1279.9 KB → 1274.1 KB across 76 → 83 assets. The saving is modest because the removed libraries were never reachable from the route graph, so tree-shaking had already excluded them — the real win was 54 fewer installed packages and less supply-chain surface. The structural wins are the menu overfetch (per-request payload reduction that grows with catalog size), the realtime refetch coalescing, and deferring `ProductWizard`.

---

## Consolidated schema

`supabase/FULL_DATABASE_FORCE.sql` is a single idempotent script that brings an empty *or* partially-migrated database to the exact end state of Phases 1–8, for use in the Supabase SQL Editor when running the 13 individual migrations is inconvenient.

It is also the clearest statement of the intended RLS posture in the repo, because it resolves each policy conflict to **one** definition. The migrations repeatedly issue `CREATE POLICY` without dropping the superseded name; Postgres OR-combines permissive policies, so the widest policy silently wins. Three cases where that had already bitten:

- `categories`/`items`/`item_variants`/`option_groups`/`options` were scoped to active branches by `20261001070301`, then the master migration added `USING (true)` policies without dropping the scoped ones. Inactive branches stayed publicly readable.
- `products` had "Managers can update products" and "Staff can update product availability" as separate permissive `UPDATE` policies. OR-combined, a plain staff member could update any column, including `base_price` and `cost_price`.
- `profiles.user_id` was never given a `UNIQUE` constraint, which makes `INSERT … ON CONFLICT (user_id)` fail outright.

The file fixes these (sections 6.2, 3.6, and the `profiles_user_id_uidx` index), plus assigns `orders.order_number` via a trigger — `placeOrder()` never wrote it while five screens render it — coercing the column to `text` first because the earliest migration created it as `serial`.

`scripts/lint-sql.mjs` performs a structural check of the script (balanced dollar-quotes, string literals, comments) and is verified against deliberately broken input. It is **not** a Postgres parser and does not validate semantics — the file has not been executed against a live database.

**Migrations outstanding for the operator:**

| Migration | Why |
|---|---|
| `20261002000000_phase6_security_hardening.sql` | Rate limiter, RLS tightening, coupon lockdown, storage consistency |
| `20261002120000_phase8_performance_indexes.sql` | Branch-scoped menu index |

Running `FULL_DATABASE_FORCE.sql` covers both.

---

## 9. Phase 9 — Accessibility & QA

| ID | Severity | Issue | Fix |
|---|---|---|---|
| A11Y-1 | **High** | No skip-to-content link; main landmarks inconsistent (`<main>` present on storefront, missing on some staff/admin screens). | Add skip link + landmarks. |
| A11Y-2 | Medium | Custom modals lack focus trap, initial focus, `aria-labelledby`, Escape handling, and body scroll lock. | Use Radix Dialog/Drawer or implement. |
| A11Y-3 | Medium | `ItemCard` nested interactive elements; several icon buttons have `aria-label` (mostly good) but toggles don't expose state. | Fix nesting + ARIA state. |
| A11Y-4 | Medium | Color contrast: accent `#e8592a` / small muted text on translucent glass may fall below AA in light mode. | Audit with a contrast checker; adjust tokens. |
| A11Y-5 | Medium | No automated tests and no test/typecheck npm scripts. | Add `typecheck` script; add Vitest + Testing Library for cart/pricing/validation; add a smoke test. |
| A11Y-6 | Low | Language switch toggles `dir` correctly; verify Arabic line-height and number formatting in all admin tables. | QA pass. |
| A11Y-7 | Low | Admin/staff pages lack bilingual copy (also ADM-5). | i18n. |

**Phase 9 status: resolved.**

- A11Y-1 — a skip-to-content link (`SkipToContent`, rendered once in the root) targets `#main-content`, which is now on every `<main>` in the app. It is hidden with a transform rather than `display: none`, which would have removed it from the tab order entirely, and it uses logical properties so it lands correctly in RTL. `staff.login.tsx` had no `<main>` at all and now has one. Verified server-side on every storefront route and the staff sign-in screen.
- A11Y-2 — `useModalA11y` handled Escape and scroll-lock but let keyboard focus escape behind the overlay. It now also traps Tab within the dialog, moves focus in on open, and restores it to the triggering element on close. `SearchOverlay` was not using the hook at all; it now does, and gained `role="dialog"` / `aria-modal` / `aria-label` (it previously had no dialog semantics, and `autoFocus` alone is not a substitute).
- A11Y-3 — `ItemCard`'s wishlist toggle now exposes `aria-pressed` so its on/off state is announced rather than only conveyed by the label swapping. The nested-interactive problem was already fixed in Phase 3. Audited every remaining `aria-label` with a ternary: the rest are action buttons (edit, archive, delete) or Radix `Switch`/`Checkbox`, which expose `role` and `aria-checked` themselves, so no further state attributes are needed.
- A11Y-4 — four light-mode token pairs failed AA. `--accent` (#e8592a, 3.37:1), `--accent-secondary` (#f59e0b, 2.03:1) and `--success` (#289e68, 3.21:1) are all used as small text, and white text on an accent-filled button was also 3.37:1. Darkened to #c34b23 / #9d6507 / #218255 (4.56 / 4.62 / 4.52:1), keeping the vivid originals as `--accent-vivid` / `--accent-secondary-vivid` for decorative fills, blobs and glows so the brand warmth survives. Dark mode already passed. `scripts/check-contrast.mjs` now enforces this in `npm run verify`.
- A11Y-5 — added Vitest with 43 tests over the pure business logic: price formatting and variant ranges, `configuredUnitPrice` (including a stale variant id), `isOpenNow` across midnight, and `buildReorderLines`. Three tests failed on first run; all three were wrong expectations in the tests rather than bugs, and were corrected after verifying the source behaviour directly — notably Sunday 01:59 is correctly closed because the previous day's window ends at 23:00. New scripts: `test`, `test:watch`, `contrast`, `lint:sql`, and `verify` which chains typecheck + lint + tests + contrast + SQL lint.
- A11Y-6 — partially addressed. `dir` and `lang` are correct on `<html>` and `<body>`, the skip link and back-to-home controls use logical properties, and the Radix `Switch` carries `rtl:` positioning. The admin tables still need a human pass in Arabic.
- A11Y-7 / ADM-5 — **not addressed.** The staff and admin surfaces are bilingual at the component level via `lang === "ar" ? ... : ...` ternaries (roughly 280 call sites across `staff.products.tsx`, `ProductWizard.tsx`, `admin.tsx` and the rest), but the copy is inline rather than in the locale dictionaries, and a number of admin strings are still English-only. Migrating this is a mechanical but wide refactor and I have left it rather than half-doing it.

---

## 10. Assumptions

1. **Payments:** Paymob is the intended online gateway (edge functions exist). Until `PAYMOB_HMAC_SECRET` is set, online card payment must be **disabled or fail closed**. Manual wallet flows are the supported path.
2. **Branches:** Only `new-damietta` is seeded. `ras-el-bar` appears in SEO/sitemap but has no seed; I will treat it as a future branch and remove it from the sitemap unless you confirm it should exist.
3. **Delivery fee logic:** server recalculates from `delivery_zones` (matched by area name) with `DEFAULT_DELIVERY_FEE = 2500` fallback and free delivery at 25000 piastres. I will keep this and make the client mirror it exactly.
4. **Prices are integers in piastres** end-to-end.
5. **Auth:** customers use Supabase email/password; staff use Supabase Auth + `user_roles`. Admin server actions must authenticate via bearer token, never a `userId` input.
6. **No history rewrite / no force-push.** Secrets will be untracked and injected via env; I will ask before any history change.

---

## 11. Proposed Execution Order

1. **Phase 1** — fix lint gate, remove fake data, fix idempotency, error/empty states, `typecheck` script.
2. **Phase 2** — dvh/safe-area/fluid layout, header overflow, modal focus & Escape, admin mobile card views.
3. **Phase 3** — shared UI primitives (Switch/Chip/Stepper/EmptyState), design-token cleanup, contrast, reduced motion.
4. **Phase 4** — reorder, account/history/favorites/address book, branch selector, reviews, banners, share, PWA.
5. **Phase 5** — order chime, kitchen ticket, analytics, audit coverage, admin i18n.
6. **Phase 6** — **server-fn auth hardening (SEC-1/5)**, remove committed credentials (SEC-2), untrack `.env` (SEC-3), Paymob fail-closed (SEC-4), durable rate limiting (SEC-7), RLS review (SEC-9/10/11/14), CSP tightening (SEC-12).
7. **Phase 7** — single JSON-LD, dynamic sitemap, canonicals, noindex, OG images.
8. **Phase 8** — menu overfetch fix, image/font optimization, code-split, dependency cleanup.
9. **Phase 9** — skip link, focus management, contrast, tests, full regression.

Each phase ends with `tsc --noEmit` + `eslint` + `vite build`, a `git status`/`diff --stat` secrets check, and a conventional commit pushed to `audit/production-upgrade`.
