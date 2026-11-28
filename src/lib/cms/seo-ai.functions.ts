import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";

import { canSuggestSeo } from "./seo";
import { generateSeoSuggestions } from "./seo-ai.server";
export const suggestSeo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      title: z.string().trim().max(500),
      excerpt: z.string().max(3000),
      body: z.string().max(20000),
    }),
  )
  .handler(async ({ data, context }) => {
    const role = await requireStaff(context.supabase, context.userId);
    if (!canSuggestSeo(role))
      throw new Error("Editor permission is required for AI SEO suggestions.");
    if (!data.title && data.body.trim().length < 40)
      throw new Error("Add a headline or more article text first.");
    return generateSeoSuggestions(data);
  });
