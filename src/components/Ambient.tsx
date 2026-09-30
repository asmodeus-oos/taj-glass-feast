/** Fixed ambient background: four slowly drifting radiant mesh blobs + organic grain overlay. */
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Radiant Bloom 1: Ember Flame (Top Corner) */}
      <div
        className="mesh-blob drift-1"
        style={{
          background: "radial-gradient(circle at 40% 40%, var(--mesh-1) 0%, transparent 68%)",
          width: "75vmax",
          height: "75vmax",
          top: "-25vmax",
          insetInlineStart: "-20vmax",
        }}
      />
      {/* Radiant Bloom 2: Saffron Gold (Mid Edge) */}
      <div
        className="mesh-blob drift-2"
        style={{
          background: "radial-gradient(circle at 50% 50%, var(--mesh-2) 0%, transparent 65%)",
          width: "65vmax",
          height: "65vmax",
          top: "22vh",
          insetInlineEnd: "-22vmax",
        }}
      />
      {/* Radiant Bloom 3: Deep Culinary Coral (Bottom Opposite) */}
      <div
        className="mesh-blob drift-3"
        style={{
          background: "radial-gradient(circle at 50% 50%, var(--mesh-3) 0%, transparent 70%)",
          width: "60vmax",
          height: "60vmax",
          bottom: "-22vmax",
          insetInlineStart: "15vw",
        }}
      />
      {/* Radiant Bloom 4: Center Warmth Glow */}
      <div
        className="mesh-blob drift-1"
        style={{
          background: "radial-gradient(circle at 50% 50%, var(--mesh-1) 0%, transparent 72%)",
          width: "45vmax",
          height: "45vmax",
          top: "45vh",
          insetInlineStart: "30vw",
          opacity: 0.45,
        }}
      />
      {/* Subtle organic film grain texture to ground the glass */}
      <div
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.045]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")",
        }}
      />
    </div>
  );
}
