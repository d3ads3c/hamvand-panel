import { notFound, redirect } from "next/navigation";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import type { ReactNode } from "react";

export default async function CampaignsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getPanelUser();
  if (!user) redirect("/login");
  if (!hasPanelPermission(user, "campaigns")) notFound();
  return children;
}
