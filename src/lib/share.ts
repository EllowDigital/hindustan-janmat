/** Permanent share links: a story keeps one address even when its headline or slug is edited. */
const SHARE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isShareId = (value: string) => SHARE_ID.test(value);
export const articleSharePath = (id: string) => `/n/${id}`;
export const sectionSharePath = (slug: string) => `/category/${encodeURIComponent(slug)}`;

export function shareTargets(url: string, title: string) {
  const u = encodeURIComponent(url);
  const text = encodeURIComponent(title.trim());
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title.trim()} ${url}`.trim())}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    x: `https://twitter.com/intent/tweet?text=${text}&url=${u}`,
  };
}
