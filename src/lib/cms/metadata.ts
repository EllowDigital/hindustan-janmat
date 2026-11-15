export function adminHead(title: string) {
  const name = `${title} — Hindustan Janmat Editorial`;
  const description = `Hindustan Janmat secure editorial workspace: ${title}.`;
  return {
    meta: [
      { title: name },
      { name: "description", content: description },
      { property: "og:title", content: name },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  };
}
