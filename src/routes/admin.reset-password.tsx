import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/cms/AuthForm";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/admin/reset-password")({
  head: () => adminHead("Reset password"),
  component: () => <AuthForm mode="reset" />,
});
