import Link from "next/link";
export default function NotFound() {
  return (
    <main className="wrap stack center" style={{ paddingTop: 80 }}>
      <h1>Not here</h1>
      <Link className="btn" href="/today">Back to today</Link>
    </main>
  );
}
