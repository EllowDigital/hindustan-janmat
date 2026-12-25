import { keepPreviousData, queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { listPublished } from "./search.functions";
import { getPublication } from "./publication.functions";
import { useLang } from "@/lib/use-lang";
import type { Lang } from "@/lib/translations";

/** Publication data scoped to one content language: a story appears only in its own language. */
export const publicationOptions = (lang: Lang) =>
  queryOptions({
    queryKey: ["published-news", lang],
    queryFn: () => getPublication({ data: { lang } }),
    staleTime: 60000,
  });
export function usePublication() {
  const { lang } = useLang();
  return useSuspenseQuery(publicationOptions(lang)).data;
}

type ListInput = { q?: string; category?: string; page: number; state?: string; city?: string };
type ListResult = Awaited<ReturnType<typeof listPublished>>;
/** Paginated list in the current interface language; reuses loader data when its language matches. */
export function usePublishedList(input: ListInput, initial: ListResult) {
  const { lang } = useLang();
  const query = useQuery({
    queryKey: ["published-list", lang, input],
    queryFn: () => listPublished({ data: { ...input, lang } }),
    initialData: initial.lang === lang ? initial : undefined,
    placeholderData: keepPreviousData,
    staleTime: 60000,
  });
  const data = query.data && query.data.lang === lang ? query.data : null;
  return data ?? { articles: [], total: 0, pageSize: initial.pageSize, lang };
}
