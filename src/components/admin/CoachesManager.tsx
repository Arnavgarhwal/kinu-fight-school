import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteManagedCoach, listManagedCoaches, saveManagedCoach } from "@/lib/coaches-admin.functions";

type Coach = {
  id: string; name: string; role: string; bio: string | null; specialization: string | null;
  certifications: string | null; photo_url: string | null; display_order: number; is_active: boolean;
  experience: string | null; contact_email: string | null; contact_phone: string | null;
};
type CoachDraft = Omit<Coach, "id"> & { id?: string };
const emptyCoach: CoachDraft = { name: "", role: "Coach", bio: "", specialization: "", certifications: "", photo_url: "", display_order: 0, is_active: true, experience: "", contact_email: "", contact_phone: "" };
const fields: Array<{ key: keyof CoachDraft; label: string; type?: string }> = [
  { key: "name", label: "Name" }, { key: "specialization", label: "Martial arts specialties" },
  { key: "experience", label: "Experience" }, { key: "contact_phone", label: "Contact phone" },
  { key: "contact_email", label: "Contact email", type: "email" }, { key: "photo_url", label: "Photo address" },
];

export function CoachesManager() {
  const load = useServerFn(listManagedCoaches);
  const save = useServerFn(saveManagedCoach);
  const remove = useServerFn(deleteManagedCoach);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [draft, setDraft] = useState<CoachDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    try { setCoaches(await load()); } catch (error) { toast.error(error instanceof Error ? error.message : "Coach profiles couldn't be loaded."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    try {
      await save({ data: {
        id: draft.id, name: draft.name, role: draft.role as "Head Coach" | "Coach", bio: draft.bio ?? "",
        specialization: draft.specialization ?? "", certifications: draft.certifications ?? "",
        experience: draft.experience ?? "", contactEmail: draft.contact_email ?? "", contactPhone: draft.contact_phone ?? "",
        photoUrl: draft.photo_url ?? "", displayOrder: Number(draft.display_order), isActive: draft.is_active,
      } });
      toast.success("Coach profile saved."); setDraft(null); await refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "This coach profile couldn't be saved."); }
    finally { setSaving(false); }
  }

  async function deleteCoach(coach: Coach) {
    if (!window.confirm(`Remove ${coach.name} from the public instructor list?`)) return;
    try { await remove({ data: { id: coach.id } }); toast.success("Coach profile removed."); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "This coach profile couldn't be removed."); }
  }

  return <section className="space-y-6" aria-labelledby="coach-manager-title">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Public instructor profiles</p><h2 id="coach-manager-title" className="kinu-display mt-2 text-4xl sm:text-5xl">Coaches.</h2></div>
      <Button type="button" onClick={() => setDraft({ ...emptyCoach })} className="rounded-sm"><Plus size={16} /> Add coach</Button>
    </div>
    {draft && <form onSubmit={submit} className="grid gap-5 border-y border-border py-6 sm:grid-cols-2">
      {fields.map(({ key, label, type }) => <label key={key} className="grid gap-2 text-xs font-semibold text-muted-foreground">{label}<input required={key === "name"} type={type ?? "text"} maxLength={key === "photo_url" ? 1000 : 240} value={String(draft[key] ?? "")} onChange={(event) => setDraft((current) => current ? { ...current, [key]: event.target.value } : current)} className="h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>)}
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Title<select value={draft.role} onChange={(event) => setDraft((current) => current ? { ...current, role: event.target.value } : current)} className="h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground"><option>Coach</option><option>Head Coach</option></select></label>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Bio<textarea maxLength={1200} value={draft.bio ?? ""} onChange={(event) => setDraft((current) => current ? { ...current, bio: event.target.value } : current)} className="min-h-24 rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground" /></label>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Certifications<textarea maxLength={500} value={draft.certifications ?? ""} onChange={(event) => setDraft((current) => current ? { ...current, certifications: event.target.value } : current)} className="min-h-24 rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft((current) => current ? { ...current, is_active: event.target.checked } : current)} /> Show on the public site</label>
      <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" disabled={saving} className="rounded-sm"><Save size={15} /> {saving ? "Saving…" : "Save profile"}</Button><Button type="button" variant="outline" onClick={() => setDraft(null)} className="rounded-sm"><X size={15} /> Cancel</Button></div>
    </form>}
    {loading ? <p className="py-10 text-sm text-muted-foreground">Loading profiles…</p> : coaches.length === 0 ? <p className="border-y border-border py-12 text-center text-sm text-muted-foreground">No coach profiles have been added.</p> : <div className="divide-y divide-border border-y border-border">
      {coaches.map((coach) => <article key={coach.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{coach.name}</h3><span className="text-xs uppercase text-kinu-gold">{coach.role}</span>{!coach.is_active && <span className="text-xs text-muted-foreground">Hidden</span>}</div><p className="mt-1 text-sm text-muted-foreground">{coach.specialization || "Specialties not added"}{coach.experience ? ` · ${coach.experience}` : ""}</p><p className="mt-1 break-words text-xs text-muted-foreground">{[coach.contact_phone, coach.contact_email].filter(Boolean).join(" · ") || "Contact details not added"}</p></div>
        <div className="flex shrink-0 gap-2"><Button type="button" variant="outline" size="icon" aria-label={`Edit ${coach.name}`} onClick={() => setDraft({ ...coach })}><Pencil size={15} /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${coach.name}`} onClick={() => void deleteCoach(coach)}><Trash2 size={15} /></Button></div>
      </article>)}
    </div>}
    {coaches.some((coach) => coach.role === "Head Coach") && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Check size={14} className="text-kinu-gold" /> Only one Head Coach profile can be saved at a time.</p>}
  </section>;
}