import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";

export const seoSuggestionSchema = z.object({
  hi: z.object({ title: z.string().max(70), description: z.string().max(170) }),
  en: z.object({ title: z.string().max(70), description: z.string().max(170) }),
});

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
    await requireStaff(context.supabase, context.userId);
    if (!data.title && data.body.trim().length < 40)
      throw new Error("Add a headline or more article text first.");
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const text = (value: { type: "string"; maxLength: number }) => value;
    const pair = {
      type: "object",
      additionalProperties: false,
      required: ["title", "description"],
      properties: {
        title: text({ type: "string", maxLength: 70 }),
        description: text({ type: "string", maxLength: 170 }),
      },
    };
    try {
      const response = await generateResponse({
        model: "openai/gpt-6-astra",
        reasoning: { effort: "low" },
        instructions:
          "You are an SEO editor for Hindustan Janmat, an Indian Hindi-English news publication. Write accurate search titles (max 60 characters) and meta descriptions (max 155 characters) in natural Hindi (Devanagari) and English. Use only facts from the draft; never invent names, numbers or claims. No clickbait, no emojis, no quotation marks around the whole text.",
        input: `Headline: ${data.title}\nExcerpt: ${data.excerpt}\nArticle draft:\n${data.body.slice(0, 12000)}`,
        text: {
          format: {
            type: "json_schema",
            name: "seo_suggestions",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["hi", "en"],
              properties: { hi: pair, en: pair },
            },
          },
        },
      });
      const output = response.output
        .flatMap((item) => (item.type === "message" ? item.content : []))
        .map((part) => (part.type === "output_text" ? part.text : ""))
        .join("");
      return seoSuggestionSchema.parse(JSON.parse(output));
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("SEO suggestion failed", error.code, error.ids);
        if (error.code === "payment_required")
          throw new Error("AI credits are exhausted. Add credits in workspace settings.");
        if (error.code === "rate_limited")
          throw new Error("Too many AI requests right now. Try again in a minute.");
      }
      throw new Error("SEO suggestions could not be generated. Please try again.");
    }
  });
