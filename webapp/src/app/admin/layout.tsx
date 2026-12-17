import "@/styles/admin.css";
import AppShell from "@/components/session";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="admin">
      <AdminShell>{children}</AdminShell>
    </AppShell>
  );
}
