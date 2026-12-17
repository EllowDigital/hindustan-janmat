import { getFeatured, getLatest, type Article } from "./news";

/** Splits published stories into homepage blocks so no story appears twice above the sections. */
export function planHomepage(articles: Article[]) {
  const stories = getLatest(articles.length, articles);
  const featured = getFeatured(articles).filter((a) => !a.isVideo);
  const used = new Set<string>();
  const take = (source: Article[], count: number) => {
    const picked: Article[] = [];
    for (const story of source) {
      if (picked.length >= count) break;
      if (used.has(story.id)) continue;
      used.add(story.id);
      picked.push(story);
    }
    return picked;
  };
  const [lead] = take([...featured, ...stories], 1);
  const secondary = take([...featured, ...stories], 2);
  const updates = take(stories, 5);
  const featuredRow = take(featured, 4);
  const latest = take(stories, 8);
  return { lead, secondary, updates, featuredRow, latest };
}
