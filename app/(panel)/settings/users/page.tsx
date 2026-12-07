import { notFound, redirect } from "next/navigation";
import PageTemplate from "@/components/pageTemplate";
import { getPanelUser } from "@/lib/panel-auth";
import UsersManager from "./users-manager";

export default async function PanelUsersPage() {
  const user = await getPanelUser();
  if (!user) redirect("/login");
  if (!user.isSuperAdmin) notFound();

  return (
    <PageTemplate
      title="کاربران پنل"
      desc="مدیریت حساب‌ها و دسترسی هر بخش از پنل"
    >
      <UsersManager currentUserId={user.id} />
    </PageTemplate>
  );
}
