import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/news/HomePage";
import { storedLang } from "@/lib/i18n-storage";
import { publicationOptions } from "@/data/publication";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicationOptions(storedLang())),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "हिन्दुस्तान जनमत | Hindustan Janmat — Your News. Your Voice. Your Nation." },
      {
        name: "description",
        content: "हिन्दुस्तान जनमत की प्रकाशित ख़बरें और समाचार खंड — हिन्दी और English में।",
      },
      { property: "og:title", content: "हिन्दुस्तान जनमत | Hindustan Janmat" },
      { property: "og:description", content: "Your News. Your Voice. Your Nation." },
      { property: "og:url", content: absoluteSiteUrl("/") },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/") }],
  }),
  component: HomePage,
});
