import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getPanelUser } from "@/lib/panel-auth";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f7f4]" />}>
      <LoginRedirect />
    </Suspense>
  );
}

async function LoginRedirect() {
  if (await getPanelUser()) redirect("/");
  return <LoginForm />;
}
