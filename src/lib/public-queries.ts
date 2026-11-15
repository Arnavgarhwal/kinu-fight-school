import { queryOptions } from "@tanstack/react-query";
import { getPublicDojo, listPublicCoaches, listPublicDojos } from "@/lib/public-data.functions";

export const coachesQueryOptions = queryOptions({
  queryKey: ["public", "coaches"],
  queryFn: () => listPublicCoaches(),
  staleTime: 60_000,
});

export const dojosQueryOptions = queryOptions({
  queryKey: ["public", "dojos"],
  queryFn: () => listPublicDojos(),
  staleTime: 60_000,
});

export const dojoQueryOptions = (slug: string) => queryOptions({
  queryKey: ["public", "dojo", slug],
  queryFn: () => getPublicDojo({ data: { slug } }),
  staleTime: 30_000,
});
