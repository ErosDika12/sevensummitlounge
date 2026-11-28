import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { AdminApp } from "@/components/admin/AdminApp";

export const dynamic = "force-dynamic";

export default async function AdminPage({ params }: PageProps<"/admin/[[...section]]">) {
  if (!(await getAdmin())) redirect("/admin/login");
  const { section } = await params;
  return <AdminApp initialSection={section?.[0] ?? "overview"} />;
}
