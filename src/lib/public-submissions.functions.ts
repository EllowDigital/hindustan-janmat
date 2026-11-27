import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { contactSchema, plausibleSubmission } from "./public-submissions";
import { publicRequestSlot } from "./public-submissions.server";
export const submitContact = createServerFn({ method: "POST" })
  .inputValidator(contactSchema)
  .handler(async ({ data }) => {
    if (data.website) return { ok: true };
    if (!plausibleSubmission(data.startedAt, Date.now()))
      throw new Error("Please review your message before sending.");
    const slot = await publicRequestSlot();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("submit_public_contact", {
      _slot: slot,
      _name: data.name,
      _email: data.email,
      _subject: data.subject,
      _message: data.message,
    });
    if (error) throw new Error("Message could not be sent. Please wait before trying again.");
    await supabaseAdmin.rpc("record_public_activity", {
      _slot: slot,
      _activity: "contact_submitted",
    });
    return { ok: true };
  });
export const recordArticleView = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const slot = await publicRequestSlot();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("record_public_view", {
      _slot: slot,
      _article: data.id,
    });
    return { ok: !error };
  });

export const recordSearch = createServerFn({ method: "POST" }).handler(async () => {
  const slot = await publicRequestSlot();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("record_public_activity", {
    _slot: slot,
    _activity: "reader_search",
  });
  return { ok: !error };
});
