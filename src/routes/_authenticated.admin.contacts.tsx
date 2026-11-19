import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/cms/RecordsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/contacts")({
  ssr: false,
  head: () => adminHead("Contact inbox"),
  component: () => <RecordsPage table="contact_messages" title="Contact inbox" />,
});
