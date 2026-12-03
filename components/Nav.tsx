"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/today", label: "Today", ic: "◉" },
  { href: "/progress", label: "Progress", ic: "▦" },
  { href: "/character", label: "Character", ic: "✦" },
  { href: "/settings", label: "Settings", ic: "⚙" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav">
      <div className="in">
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href} className={path.startsWith(i.href) ? "on" : ""}>
            <span className="ic">{i.ic}</span>
            {i.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
