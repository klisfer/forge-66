"use client";

import { heatFor, zoneProgress } from "@/lib/game";
import { useCountUp } from "./useCountUp";
import ZoneRail from "./ZoneRail";

export default function HeatHero({ fullDays, day, length }: { fullDays: number; day: number; length: number }) {
  const heat = useCountUp(heatFor(fullDays), 1100);
  const zp = zoneProgress(fullDays);
  return (
    <section className="hero-heat">
      <div className="hero-top">
        <span className="label">Forge 66</span>
        <span className="label">
          Day {Math.min(day, length)} / {length}
        </span>
      </div>
      <div className="hero-main">
        <div>
          <div className="heat-num" aria-label={`${heatFor(fullDays)} degrees`}>
            {String(heat).padStart(4, "0")}
            <small>°C</small>
          </div>
          <div className="zone-name">{zp.zone.name}</div>
          <p className="zone-line">{zp.zone.line}</p>
        </div>
        <ZoneRail index={zp.index} />
      </div>
      <div className="zone-bar">
        <i style={{ width: `${zp.pct}%` }} />
      </div>
      <div className="hero-top">
        <span className="label">{fullDays} full {fullDays === 1 ? "day" : "days"} forged</span>
        <span className="label">
          {zp.next ? `${zp.daysLeft} to ${zp.next.name}` : `${zp.daysLeft} to the finish`}
        </span>
      </div>
    </section>
  );
}
