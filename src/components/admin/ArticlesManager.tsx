import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { FileText, Pencil, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { deleteManagedArticle, listManagedArticles, saveManagedArticle } from "@/lib/content-admin.functions";

type Article = Awaited<ReturnType<typeof listManagedArticles>>[number];
type ArticleDraft = {
  id?: string;
  title: string;
  excerpt: string;
  body: string;
  coverImagePath: string | null;
  isPublished: boolean;
};

const IMAGE_BUCKET = "academy-article-images";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = { "image/avif": "avif", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const fieldClass = "h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const labelClass = "grid gap-2 text-xs font-semibold text-muted-foreground";

function emptyArticle(): ArticleDraft {
  return { title: "", excerpt: "", body: "", coverImagePath: null, isPublished: false };
}

export function ArticlesManager() {
  const load = useServerFn(listManagedArticles);
  const save = useServerFn(saveManagedArticle);
  const remove = useServerFn(deleteManagedArticle);
  const [articles, setArticles] = useState<Article[]>([]);
  const [draft, setDraft] = useState<ArticleDraft | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    try { setArticles(await load()); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Articles couldn't be loaded."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  function editArticle(article: Article) {
    setDraft({ id: article.id, title: article.title, excerpt: article.excerpt, body: article.body, coverImagePath: article.cover_image_path, isPublished: article.status === "published" });
    setImageFile(null);
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    if (!file) return;
    if (!Object.hasOwn(IMAGE_TYPES, file.type)) {
      toast.error("Choose a JPG, PNG, WebP, or AVIF image.");
      event.currentTarget.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Choose an image smaller than 10 MB.");
      event.currentTarget.value = "";
      return;
    }
    setImageFile(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    let coverImagePath = draft.coverImagePath;
    try {
      if (imageFile) {
        const extension = IMAGE_TYPES[imageFile.type];
        if (!extension) throw new Error("Choose a JPG, PNG, WebP, or AVIF image.");
        coverImagePath = `${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from(IMAGE_BUCKET).upload(coverImagePath, imageFile, {
          contentType: imageFile.type,
          cacheControl: "31536000",
          upsert: false,
        });
        if (uploadError) throw new Error("The image couldn't be uploaded. Check your super-admin sign-in and try again.");
      }
      const { id, ...values } = draft;
      await save({ data: id ? { ...values, id, coverImagePath } : { ...values, coverImagePath } });
      toast.success(draft.isPublished ? "Article published." : "Article saved as a draft.");
      setDraft(null);
      setImageFile(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This article couldn't be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteArticle(article: Article) {
    if (!window.confirm(`Remove “${article.title}”? This cannot be undone.`)) return;
    try {
      await remove({ data: { id: article.id } });
      toast.success("Article removed.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This article couldn't be removed.");
    }
  }

  return <section className="space-y-7" aria-labelledby="articles-manager-title">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Public journal</p><h2 id="articles-manager-title" className="kinu-display mt-2 text-4xl sm:text-5xl">Articles.</h2></div>
      <Button type="button" onClick={() => { setDraft(emptyArticle()); setImageFile(null); }} className="rounded-sm"><Plus size={16} /> Add article</Button>
    </div>

    {draft && <form onSubmit={(event) => void submit(event)} className="grid gap-5 border-y border-border py-6 sm:grid-cols-2">
      <h3 className="text-sm font-semibold sm:col-span-2">{draft.id ? "Edit article" : "New article"}</h3>
      <label className={`${labelClass} sm:col-span-2`}>Title<input required minLength={3} maxLength={180} value={draft.title} onChange={(event) => setDraft((current) => current ? { ...current, title: event.target.value } : current)} className={fieldClass} /></label>
      <label className={`${labelClass} sm:col-span-2`}>Short introduction<textarea maxLength={500} rows={2} value={draft.excerpt} onChange={(event) => setDraft((current) => current ? { ...current, excerpt: event.target.value } : current)} className="rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground" /></label>
      <label className={`${labelClass} sm:col-span-2`}>Article text<textarea required minLength={20} maxLength={30000} rows={12} value={draft.body} onChange={(event) => setDraft((current) => current ? { ...current, body: event.target.value } : current)} className="min-h-64 resize-y rounded-sm border border-input bg-background px-3 py-3 text-sm leading-6 text-foreground" /></label>
      <label className={`${labelClass} sm:col-span-2`}>Cover image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={chooseImage} className="block w-full text-sm file:mr-4 file:h-10 file:border-0 file:bg-kinu-red file:px-4 file:text-xs file:font-bold file:uppercase file:text-primary-foreground" /><span className="font-normal">{imageFile ? imageFile.name : draft.coverImagePath ? "A cover image is saved. Choose a file to replace it." : "Choose an image file; maximum 10 MB."}</span></label>
      {draft.coverImagePath && <div className="sm:col-span-2"><Button type="button" variant="ghost" size="sm" onClick={() => { setDraft((current) => current ? { ...current, coverImagePath: null } : current); setImageFile(null); }}>Remove current cover</Button></div>}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.isPublished} onChange={(event) => setDraft((current) => current ? { ...current, isPublished: event.target.checked } : current)} /> Publish on the articles page</label>
      <div className="flex flex-wrap justify-end gap-2 sm:col-span-2"><Button type="submit" disabled={saving} className="rounded-sm"><Save size={15} /> {saving ? "Saving…" : draft.isPublished ? "Publish article" : "Save draft"}</Button><Button type="button" variant="outline" onClick={() => { setDraft(null); setImageFile(null); }} className="rounded-sm"><X size={15} /> Cancel</Button></div>
    </form>}

    {loading ? <p className="py-8 text-sm text-muted-foreground">Loading articles…</p> : <div className="divide-y divide-border border-y border-border">
      {articles.map((article) => <article key={article.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3"><FileText className="mt-0.5 size-4 shrink-0 text-kinu-gold" /><div className="min-w-0"><h3 className="font-semibold">{article.title}</h3><p className="mt-1 text-xs text-muted-foreground">{article.status === "published" ? "Published" : "Draft"}{article.cover_image_path ? " · Cover image saved" : " · No cover image"}</p><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{article.excerpt || article.body}</p></div></div>
        <div className="flex shrink-0 gap-2"><Button type="button" variant="outline" size="icon" aria-label={`Edit ${article.title}`} onClick={() => editArticle(article)}><Pencil size={15} /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${article.title}`} onClick={() => void deleteArticle(article)}><Trash2 size={15} /></Button></div>
      </article>)}
      {articles.length === 0 && <p className="py-10 text-sm text-muted-foreground">No articles have been written yet.</p>}
    </div>}
  </section>;
}