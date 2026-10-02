/**
 * Renders the storefront page in a headless browser at several widths and
 * reports, for the "Most ordered today" rail, whether the price block and the
 * CTA button overlap or overflow their card.
 *
 *   node scripts/check-card-layout.mjs
 *
 * Tailwind container queries cannot be evaluated from SSR HTML alone (the
 * layout is computed by the client), so this drives a real browser. It is the
 * check that would have caught the price/button collision in the rail.
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:5199";
const WIDTHS = [320, 360, 390, 430, 768, 1024, 1440];

const browser = await chromium.launch();
let failures = 0;

for (const width of WIDTHS) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  try {
    await page.goto(`${BASE}/new-damietta`, { waitUntil: "networkidle", timeout: 45_000 });
    await page.waitForTimeout(600);

    const report = await page.evaluate(() => {
      const inspect = (card) => {
        const price = card.querySelector(".num.text-accent");
        // The CTA is the only button with visible text; the full-card overlay
        // button and the favourite/quick-view controls have empty text.
        const cta = Array.from(card.querySelectorAll("button")).find(
          (b) => (b.textContent ?? "").trim().length > 0 && b.getBoundingClientRect().width > 0,
        );

        const cardRect = card.getBoundingClientRect();
        const pr = price?.getBoundingClientRect() ?? null;
        const cr = cta?.getBoundingClientRect() ?? null;

        // 2D rectangle intersection. Comparing horizontal bounds alone reports
        // a false collision whenever price and CTA are stacked on separate
        // rows, which is the intended narrow-card layout.
        const intersects = (a, b) =>
          a.right > b.left + 1 &&
          b.right > a.left + 1 &&
          a.bottom > b.top + 1 &&
          b.bottom > a.top + 1;

        return {
          priceOverflowsCard: pr
            ? pr.right > cardRect.right + 1 || pr.left < cardRect.left - 1
            : false,
          ctaOverflowsCard: cr
            ? cr.right > cardRect.right + 1 || cr.left < cardRect.left - 1
            : false,
          overlap: pr && cr ? intersects(pr, cr) : false,
          stacked: pr && cr ? cr.top >= pr.bottom - 1 : false,
          cardW: Math.round(cardRect.width),
          priceText: price?.textContent?.trim() ?? null,
        };
      };

      // The rail under "Most ordered today" (fixed-width cards).
      const rail = document.querySelector("#main-content section .no-scrollbar");
      const railCards = rail
        ? Array.from(rail.children)
            .map((w) => w.querySelector(".group"))
            .filter(Boolean)
            .map(inspect)
        : [];

      // The category grid further down (responsive columns). This is where the
      // container query should flip to the side-by-side row layout.
      const grid = document.querySelector("#main-content [id^='cat-'] .grid");
      const gridCards = grid
        ? Array.from(grid.querySelectorAll(":scope > .group")).slice(0, 8).map(inspect)
        : [];

      return { railCards, gridCards };
    });

    const summarise = (label, cards) => {
      if (cards.length === 0) {
        console.log(`     ${label}: (none found)`);
        return;
      }
      const bad = cards.filter((c) => c.overlap || c.priceOverflowsCard || c.ctaOverflowsCard);
      const stacked = cards.filter((c) => c.stacked).length;
      const w = cards[0].cardW;
      const mode = cards.every((c) => c.stacked)
        ? "stacked"
        : cards.some((c) => c.stacked)
          ? "mixed"
          : "row";
      if (bad.length === 0) {
        console.log(
          `     ${label}: ${cards.length} cards, width ${w}px, ${mode} (${stacked} stacked)`,
        );
      } else {
        failures += bad.length;
        console.log(`     ${label}: FAIL ${bad.length}/${cards.length} collide at ${w}px`);
        for (const b of bad.slice(0, 3)) {
          console.log(
            `        overlap=${b.overlap} priceOut=${b.priceOverflowsCard} ctaOut=${b.ctaOverflowsCard} "${b.priceText}"`,
          );
        }
      }
    };

    const before = failures;
    summarise("rail ", report.railCards);
    summarise("grid ", report.gridCards);
    console.log(`${failures === before ? "PASS" : "FAIL"} ${String(width).padStart(4)}px viewport`);
  } catch (error) {
    console.log(`ERR  ${width}px  ${error.message}`);
    failures += 1;
  } finally {
    await page.close();
  }
}

await browser.close();

console.log(failures === 0 ? "\nNo collisions at any width." : `\n${failures} collision(s).`);
process.exit(failures === 0 ? 0 : 1);
