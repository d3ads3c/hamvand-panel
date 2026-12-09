import { notFound, redirect } from "next/navigation";
import PageTemplate from "@/components/pageTemplate";
import PanelUserForm from "@/components/panel-user-form";
import { getPanelUser } from "@/lib/panel-auth";

export default async function NewPanelUserPage() {
  const actor = await getPanelUser();
  if (!actor) redirect("/login");
  if (!actor.isSuperAdmin) notFound();

  return (
    <PageTemplate title="افزودن کاربر" desc="ساخت حساب پنل و تعیین سطح دسترسی">
      <PanelUserForm currentUserId={actor.id} />
    </PageTemplate>
  );
}
