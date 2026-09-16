/** Fixed ambient background: three slowly drifting mesh blobs + grain overlay. */
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="mesh-blob drift-1"
        style={{
          background: "var(--mesh-1)",
          width: "70vmax",
          height: "70vmax",
          top: "-20vmax",
          insetInlineStart: "-15vmax",
        }}
      />
      <div
        className="mesh-blob drift-2"
        style={{
          background: "var(--mesh-2)",
          width: "60vmax",
          height: "60vmax",
          top: "25vh",
          insetInlineEnd: "-20vmax",
        }}
      />
      <div
        className="mesh-blob drift-3"
        style={{
          background: "var(--mesh-3)",
          width: "55vmax",
          height: "55vmax",
          bottom: "-20vmax",
          insetInlineStart: "20vw",
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/></filter><rect width='120' height='120' filter='url(%23n)'/></svg>\")",
        }}
      />
    </div>
  );
}
