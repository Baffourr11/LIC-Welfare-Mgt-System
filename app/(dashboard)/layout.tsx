import AdminLayout from "@/app/admin/layout";

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminLayout>{children}</AdminLayout>;
}