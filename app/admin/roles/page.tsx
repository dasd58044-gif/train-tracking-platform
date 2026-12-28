import { redirect } from "next/navigation";
import RoleManagementClient from "@/components/admin/role-management-client";
import { requirePermission } from "@/lib/auth/require-permission";

export const dynamic = "force-dynamic";

export default async function AdminRolesPage() {
  const access = await requirePermission("roles:manage");
  if (!access.ok) {
    if (access.response.status === 401) redirect("/admin/login");
    redirect("/admin/forbidden");
  }

  return (
    <section className="container" style={{ paddingBlock: 48 }}>
      <div className="directory-heading">
        <div><span className="section-kicker">ACCESS CONTROL</span><h1>Role Management</h1>
          <p className="inner-lead">শুধু Super Admin এই পেজে প্রবেশ করতে পারবেন।</p></div>
      </div>
      <RoleManagementClient />
    </section>
  );
}