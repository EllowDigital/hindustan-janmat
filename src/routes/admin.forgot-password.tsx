import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/cms/AuthForm";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/admin/forgot-password")({
  head: () => adminHead("Password recovery"),
  component: () => <AuthForm mode="forgot" />,
});
