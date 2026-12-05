import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { PublicShell } from "@/components/site/PublicShell";
import { articlesQueryOptions } from "@/lib/public-queries";

export const Route = createFileRoute("/articles")({
  loader: ({ context }) => context.queryClient.ensureQueryData(articlesQueryOptions),
  head: () => ({
    meta: [
      { title: "Articles | Keeayo Academy" },
      { name: "description", content: "Stories, training insights, and updates from Keeayo Academy." },
      { property: "og:title", content: "Articles | Keeayo Academy" },
      { property: "og:description", content: "Stories, training insights, and updates from Keeayo Academy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }) => <main role="alert" className="kinu-container py-24 text-sm text-destructive">{error instanceof Error ? error.message : "Articles couldn't be loaded."}</main>,
  notFoundComponent: () => <main className="kinu-container py-24 text-sm text-muted-foreground">This page isn't available.</main>,
  component: ArticlesPage,
});

function ArticlesPage() {
  const { data: articles } = useSuspenseQuery(articlesQueryOptions);
  return <PublicShell>
    <section className="kinu-grid-lines border-b border-border pb-12 pt-28 md:pb-16 md:pt-36">
      <div className="kinu-container">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold"><BookOpen size={15} /> Academy journal</p>
        <h1 className="kinu-display mt-4 text-6xl sm:text-7xl md:text-8xl">Articles.</h1>
        <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground">Training notes and stories from Keeayo Academy.</p>
      </div>
    </section>
    <section className="kinu-section">
      <div className="kinu-container">
        {articles.length === 0 ? <div className="border-y border-border py-16 text-center">
          <BookOpen className="mx-auto size-8 text-kinu-gold" />
          <p className="kinu-display mt-5 text-3xl">The journal is coming soon.</p>
        </div> : <div className="divide-y divide-border border-y border-border">
          {articles.map((article) => <article key={article.id} className="grid gap-6 py-10 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] md:gap-10">
            {article.cover_image_url ? <img src={article.cover_image_url} alt="" loading="lazy" className="aspect-[16/10] w-full border border-border object-cover" /> : <div className="kinu-grid-lines grid aspect-[16/10] place-items-center border border-border bg-card"><BookOpen className="size-8 text-muted-foreground" /></div>}
            <div className="min-w-0">
              {article.published_at && <time className="text-xs font-bold uppercase tracking-[0.1em] text-kinu-gold" dateTime={article.published_at}>{new Date(article.published_at).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}</time>}
              <h2 className="kinu-display mt-3 text-4xl sm:text-5xl">{article.title}</h2>
              {article.excerpt && <p className="mt-4 text-sm font-medium leading-7 text-foreground/80">{article.excerpt}</p>}
              <div className="mt-5 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{article.body}</div>
              <a href="#top" className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-foreground transition-colors hover:text-kinu-red">Back to top <ArrowUpRight size={14} className="text-kinu-red" /></a>
            </div>
          </article>)}
        </div>}
      </div>
    </section>
  </PublicShell>;
}