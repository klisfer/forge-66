import { notFound } from "next/navigation";
import Link from "next/link";
import { demoAllowed } from "@/lib/demo";

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  if (!demoAllowed()) notFound();
  return (
    <>
      {children}
      <nav className="nav">
        <div className="in">
          <Link href="/demo"><span className="ic">◉</span>Today</Link>
          <Link href="/demo/progress"><span className="ic">▦</span>Forge map</Link>
        </div>
      </nav>
    </>
  );
}
