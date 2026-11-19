import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getPublication } from "./publication.functions";
export const publicationOptions = queryOptions({
  queryKey: ["published-news"],
  queryFn: () => getPublication(),
  staleTime: 60000,
});
export function usePublication() {
  return useSuspenseQuery(publicationOptions).data;
}
