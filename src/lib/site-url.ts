export const SITE_ORIGIN = "https://hindustanjanmat.com";

export function absoluteSiteUrl(path: string) {
  return new URL(path, SITE_ORIGIN).toString();
}
