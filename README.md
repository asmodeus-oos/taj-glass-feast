# Taj: Liquid Order

Project name: Taj — build a bilingual (Arabic RTL default / English LTR) food-ordering web app for a multi-branch restaurant chain, in a "liquid glass" visual style. THIS FIRST PASS IS THE CUSTOMER STOREFRONT ONLY — no admin dashboard yet. Use Supabase for the database and storage; create the schema and seed it with real data so the app runs on live data, not mocks.

=== VISUAL DIRECTION: LIQUID GLASS ===
Apple-style liquid glass, warm and appetite-driven, not cold or sci-fi.

Background: a fixed layer with 3 large soft radial gradient blobs that drift extremely slowly (60s+ loop, transform only, disabled under prefers-reduced-motion), plus a grain/noise overlay at 3% opacity. Everything else floats above it.

Glass is used ONLY on floating layers: sticky header, sticky bottom cart bar, category chips, item bottom sheet, modals, toasts. Content cards stay near-solid so food photos remain readable.

Define a .glass utility:
  background: var(--surface);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid var(--surface-brd);
  border-radius: 24px;
  box-shadow: 0 8px 32px rgba(0,0,0,.10), inset 0 1px 0 rgba(255,255,255,.55);
The inset top highlight is what reads as "liquid" — do not omit it. Include an @supports not (backdrop-filter: blur(1px)) fallback that raises surface opacity to .92. Never animate blur radius. Cap visible glass layers at 4 for Android performance.

Design tokens as CSS variables on :root and [data-theme="dark"], and wire them into tailwind.config so components never hardcode colors:
LIGHT  bg #FBF7F2 | mesh #FFD9A0 #FFB4A2 #E8D5C4 | surface rgba(255,255,255,.62) | border rgba(255,255,255,.75) | text #241310 | muted #6B5750 | primary #331813 | accent #E8643C | success #2F9E6B
DARK   bg #14100F | mesh #4A2418 #2A1A2E #1B2322 | surface rgba(38,30,28,.58) | border rgba(255,255,255,.12) | text #F5EDE8 | muted #A89890 | primary #F0E2DA | accent #FF7A4D | success #3FBF86

Typography: Tajawal for Arabic, Inter for English, swapped by active language. Fluid sizes with clamp(). Numbers use tabular-nums and Western digits in both languages.
Radius scale 12/16/24/32. Spacing on a 4px grid.
Motion: 200ms ease-out for taps, 320ms spring for sheets, 40ms stagger on card grids, all disabled under prefers-reduced-motion. Use Framer Motion.
Every interactive element gets a visible focus ring and a 44px minimum touch target.

=== THEME TOGGLE ===
Light / Dark / System. Persist to localStorage, honor prefers-color-scheme on first load, apply via a data-theme attribute on <html>, and inject a blocking inline script in index.html that sets the attribute before paint so there is no flash of wrong theme. Toggle lives in the header as an animated sun/moon icon.

=== LANGUAGE AR / EN ===
Arabic is the default. The toggle sets <html lang> and <html dir> and persists the choice. Full RTL mirroring: flex direction, padding, icon direction, carousel scroll direction, back-arrow orientation. Use Tailwind logical properties (ps/pe/ms/me, start/end) everywhere — never left/right. All UI strings live in src/i18n/ar.json and en.json behind a t() hook; no hardcoded text in components. Every content record carries name_ar, name_en, description_ar, description_en. Prices render as "99.00 EGP" in English and "99.00 ج.م" in Arabic.

=== RESPONSIVE ===
Mobile-first, designed at 375px, then breakpoints 640 / 768 / 1024 / 1280.
Mobile: single column, sticky glass header, sticky glass cart bar, bottom sheets.
Tablet: two-column item grid.
Desktop: centered max-w-6xl, three-column item grid, a sticky cart panel on the side instead of the bottom bar, and item detail as a centered dialog instead of a sheet.
Nothing may overflow at 320px, and the layout must still look intentional at 1920px.

=== SCREENS ===
1. Branch home at /:branchSlug
   - Hero: cover photo with a gradient scrim, brand logo on glass, branch name, a live OPEN/CLOSED pill computed from the branch working hours, a call button (tel:) and a directions button (Google Maps link built from branch lat/lng).
   - Order-type selector (Delivery / Pickup / Dine-in) as a glass segmented control, remembered in state.
   - "Most ordered today" horizontal snap-scroll rail of bestseller cards.
   - Horizontally scrollable sticky glass category chips that highlight the section currently in view.
   - Category sections with item cards.
2. Category page at /:branchSlug/category/:id — same card grid with a glass back header.
3. Item detail — bottom sheet on mobile, dialog on desktop: large image, description, required option groups as radio pills (e.g. Size: Medium / Large), optional add-on groups as checkboxes with +price and min/max rules, quantity stepper, special-instructions field, and a sticky glass footer whose CTA shows the live-computed total.
4. Cart at /:branchSlug/cart — line items with edit and remove, promo code field, order summary (subtotal, delivery fee, discount, total), checkout CTA, and a designed empty state.
5. Search — full-screen overlay filtering by name and description, instant results, recent searches.
6. Skeleton loaders on every async surface, plus a polished 404.

=== ITEM CARD ===
4:3 image, lazy loaded with a blurred placeholder; name; 2-line clamped description; price, or a price range like "160.00 - 220.00 EGP" when size variants exist; optional badge (Bestseller / Spicy / New); and an unavailable state that desaturates the image and disables interaction.

=== SUPABASE SCHEMA (create and seed) ===
branches (slug, name_ar, name_en, phone, address_ar, address_en, lat, lng, logo_url, cover_url, brand_color, working_hours jsonb, is_active)
categories (branch_id, name_ar, name_en, sort_order, image_url)
items (category_id, name_ar, name_en, description_ar, description_en, base_price, image_url, is_available, tags text[], calories, sort_order)
item_variants (item_id, name_ar, name_en, price_delta, is_default)
option_groups (item_id, name_ar, name_en, is_required, min_select, max_select, sort_order)
options (group_id, name_ar, name_en, price_delta, sort_order)
Prices stored as integer minor units (piastres), currency EGP, formatted in the UI.
Enable RLS with public read policies on all of these (storefront is public). No auth in this pass.
Seed one branch, "Taj Mahal — New Damietta", with a realistic Egyptian menu in both languages across these categories: Offers, Chicken Corner, Grills, Meals, Pasta, Appetizers, Kids Meals, Salads, Fresh Juices, Soft Drinks, Waffles, Iced Coffee, Desserts, Shawarma, Sandwiches, Italian Pizza, Savory Fateer, Sweet Fateer, Crepes, Burgers. Include several items with size variants (e.g. pizzas priced 109–268 EGP with Medium/Large) and add-on groups (extra cheese, sauces, drink upgrades). Prices between 25 and 270 EGP. Use good placeholder food photography.

=== QUALITY BAR ===
Lighthouse mobile performance above 90. No layout shift on image load. Installable PWA with a manifest and a theme-color meta that follows the active theme. Clean typed data layer in src/lib so screens never call Supabase directly from components.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://taj-glass-feast.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/840bc6f6-dbda-4f59-bda6-1430422441f7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
