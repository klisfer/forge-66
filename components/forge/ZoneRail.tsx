import { ZONES } from "@/lib/game";

/** Vertical rail of the six heat zones with a marker on the current one. */
export default function ZoneRail({ index }: { index: number }) {
  return (
    <ol className="rail" aria-label="Heat zones">
      {ZONES.map((z, i) => (
        <li key={z.key} className={i === index ? "on" : i < index ? "past" : ""}>
          <span className="rail-name">{z.name}</span>
          <span className="rail-dot" />
        </li>
      ))}
    </ol>
  );
}
