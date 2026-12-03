import { ATTRIBUTES } from "@/lib/game";

/** Five-point radar. values are 0..max. */
export default function Radar({ values, max = 5 }: { values: Record<string, number>; max?: number }) {
  const size = 240;
  const c = size / 2;
  const r = 82;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v];
  };
  const rings = [0.25, 0.5, 0.75, 1];
  const shape = ATTRIBUTES.map((a, i) => pt(i, Math.min(1, (values[a.key] ?? 0) / max)).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 300, display: "block", margin: "0 auto" }} role="img" aria-label="Attribute chart">
      {rings.map((k) => (
        <polygon key={k} points={ATTRIBUTES.map((_, i) => pt(i, k).join(",")).join(" ")} fill="none" stroke="var(--line)" />
      ))}
      <polygon points={shape} fill="rgba(255,122,47,.28)" stroke="var(--ember)" strokeWidth={2} />
      {ATTRIBUTES.map((a, i) => {
        const [x, y] = pt(i, 1.27);
        return (
          <text key={a.key} x={x} y={y} fill="var(--muted)" fontSize={11} textAnchor="middle" dominantBaseline="middle">
            {a.label}
          </text>
        );
      })}
    </svg>
  );
}
