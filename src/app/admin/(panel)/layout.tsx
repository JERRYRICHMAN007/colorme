import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/security";
import AdminNav from "@/components/admin/AdminNav";
import IdleLogout from "@/components/admin/IdleLogout";
import "../admin.css";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // Defence in depth: middleware already blocks, but re-check the signed session here.
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <div className="admin">
      <AdminNav email={admin.email} />
      <main className="admin-main">{children}</main>
      <IdleLogout />
    </div>
  );
}
