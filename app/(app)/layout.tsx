import Nav from "@/components/Nav";
import SwRegister from "@/components/SwRegister";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Nav />
      <SwRegister />
    </>
  );
}
