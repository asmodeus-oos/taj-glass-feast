/**
 * WCAG 2.1 contrast checker for the design tokens in src/styles.css.
 *
 *   node scripts/check-contrast.mjs
 *
 * Verifies the colour pairs the UI actually renders, in both themes, against
 * AA: 4.5:1 for normal text, 3:1 for large text (>=24px, or >=18.66px bold)
 * and for UI component boundaries.
 */

// Relative luminance per WCAG 2.1.
function luminance(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) throw new Error(`not a hex colour: ${hex}`);
  const [r, g, b] = [1, 2, 3].map((i) => {
    const c = parseInt(m[i], 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

// Values read from src/styles.css (:root and the dark theme block).
const THEMES = {
  light: {
    bg: "#fbf8f5",
    text: "#1e120e",
    muted: "#6b554d",
    primary: "#2d1611",
    accent: "#c34b23",
    accentSecondary: "#9d6507",
    success: "#218255",
    destructive: "#d32f2f",
  },
  dark: {
    bg: "#14100e",
    text: "#f5efe9",
    muted: "#a6948b",
    primary: "#f5ebe4",
    accent: "#ff6838",
    accentSecondary: "#fbbf24",
    success: "#38c182",
    destructive: "#ff5c4d",
  },
};

// [foreground, background, minimum, description]
const PAIRS = [
  ["text", "bg", 4.5, "body text on page background"],
  ["muted", "bg", 4.5, "muted/secondary text on page background"],
  ["primary", "bg", 4.5, "primary text on page background"],
  ["accent", "bg", 4.5, "accent text on page background (links, prices)"],
  ["accentSecondary", "bg", 4.5, "secondary accent text on background"],
  ["success", "bg", 4.5, "success text on background"],
  ["destructive", "bg", 4.5, "destructive text on background"],
  ["bg", "accent", 4.5, "text on accent-filled button"],
  ["bg", "primary", 4.5, "text on primary-filled button"],
];

let failures = 0;
for (const [name, tokens] of Object.entries(THEMES)) {
  console.log(`\n=== ${name} ===`);
  for (const [fgKey, bgKey, min, desc] of PAIRS) {
    const fg = tokens[fgKey];
    const bg = tokens[bgKey];
    const ratio = contrast(fg, bg);
    const pass = ratio >= min;
    if (!pass) failures++;
    console.log(
      `${pass ? "PASS" : "FAIL"}  ${ratio.toFixed(2).padStart(5)}:1  (min ${min})  ${desc}`,
    );
  }
}

console.log(failures === 0 ? "\nAll token pairs meet AA." : `\n${failures} pair(s) below AA.`);
process.exit(failures === 0 ? 0 : 1);
