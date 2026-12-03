import { readPublication } from "./publication.server";
export const PAGE_SIZE = 12;
export async function searchPublication(filter: {
  q?: string;
  category?: string;
  page: number;
  lang: "hi" | "en";
  state?: string;
  city?: string;
}) {
  return readPublication({ ...filter, pageSize: PAGE_SIZE });
}
