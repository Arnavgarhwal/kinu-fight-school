import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, MapPin, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  archiveManagedDojo,
  deleteManagedClassSlot,
  deleteManagedDojoTestimonial,
  listManagedAcademyContent,
  saveManagedClassSlot,
  saveManagedDojo,
  saveManagedDojoTestimonial,
} from "@/lib/content-admin.functions";
import { CLASS_LEVELS, DAYS, DISCIPLINES, formatTime12 } from "@/lib/programs";

type ManagedContent = Awaited<ReturnType<typeof listManagedAcademyContent>>;
type Dojo = ManagedContent["dojos"][number];
type Slot = ManagedContent["slots"][number];
type Testimonial = ManagedContent["testimonials"][number];
type DojoDraft = {
  id?: string;
  slug: string;
  name: string;
  area: string;
  address: string;
  pincode: string;
  mapsUrl: string;
  phone: string;
  programsText: string;
  displayOrder: number;
  isPublished: boolean;
  isArchived: boolean;
};
type SlotDraft = {
  id?: string;
  dojoId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  program: string;
  level: string;
  coachName: string;
  note: string;
};
type TestimonialDraft = {
  id?: string;
  dojoId: string;
  studentName: string;
  quote: string;
  displayOrder: number;
  isPublished: boolean;
};

const fieldClass = "h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const labelClass = "grid gap-2 text-xs font-semibold text-muted-foreground";

function emptyDojo(): DojoDraft {
  return { slug: "", name: "", area: "", address: "", pincode: "", mapsUrl: "", phone: "", programsText: "", displayOrder: 0, isPublished: true, isArchived: false };
}

function slugFromName(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function DojoManager() {
  const load = useServerFn(listManagedAcademyContent);
  const saveDojo = useServerFn(saveManagedDojo);
  const archiveDojo = useServerFn(archiveManagedDojo);
  const saveSlot = useServerFn(saveManagedClassSlot);
  const removeSlot = useServerFn(deleteManagedClassSlot);
  const saveTestimonial = useServerFn(saveManagedDojoTestimonial);
  const removeTestimonial = useServerFn(deleteManagedDojoTestimonial);
  const [content, setContent] = useState<ManagedContent | null>(null);
  const [selectedDojoId, setSelectedDojoId] = useState("");
  const [dojoDraft, setDojoDraft] = useState<DojoDraft | null>(null);
  const [slotDraft, setSlotDraft] = useState<SlotDraft | null>(null);
  const [testimonialDraft, setTestimonialDraft] = useState<TestimonialDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    try {
      const result = await load();
      setContent(result);
      setSelectedDojoId((current) => current || result.dojos[0]?.id || "");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Dojo details couldn't be loaded.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void refresh(); }, []);

  const selectedDojo = content?.dojos.find((dojo) => dojo.id === selectedDojoId);
  const slots = content?.slots.filter((slot) => slot.dojo_id === selectedDojoId) ?? [];
  const testimonials = content?.testimonials.filter((testimonial) => testimonial.dojo_id === selectedDojoId) ?? [];

  function editDojo(dojo: Dojo) {
    setDojoDraft({
      id: dojo.id,
      slug: dojo.slug,
      name: dojo.name,
      area: dojo.area,
      address: dojo.address,
      pincode: dojo.pincode ?? "",
      mapsUrl: dojo.maps_url ?? "",
      phone: dojo.phone ?? "",
      programsText: dojo.programs.join(", "),
      displayOrder: dojo.display_order,
      isPublished: dojo.status === "published" && !dojo.deleted_at,
      isArchived: Boolean(dojo.deleted_at),
    });
  }

  async function submitDojo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dojoDraft) return;
    setSaving(true);
    const { id, programsText, ...draft } = dojoDraft;
    const values = { ...draft, programs: programsText.split(",").map((program) => program.trim()).filter(Boolean) };
    try {
      await saveDojo({ data: id ? { ...values, id } : values });
      toast.success("Dojo location saved.");
      setDojoDraft(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This dojo location couldn't be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(dojo: Dojo) {
    const archived = !dojo.deleted_at;
    if (archived && !window.confirm(`Remove ${dojo.name} from the public locations list? Its schedule and testimonials will be retained.`)) return;
    try {
      await archiveDojo({ data: { id: dojo.id, archived } });
      toast.success(archived ? "Dojo removed from the public site." : "Dojo location restored.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This dojo couldn't be updated.");
    }
  }

  function editSlot(slot: Slot) {
    setSlotDraft({
      id: slot.id,
      dojoId: slot.dojo_id,
      dayOfWeek: slot.day_of_week,
      startTime: slot.start_time.slice(0, 5),
      endTime: slot.end_time.slice(0, 5),
      program: slot.program,
      level: slot.level,
      coachName: slot.coach_name ?? "",
      note: slot.note ?? "",
    });
  }

  async function submitSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!slotDraft) return;
    setSaving(true);
    const { id, ...values } = slotDraft;
    try {
      await saveSlot({ data: id ? { ...values, id } : values });
      toast.success("Class time saved.");
      setSlotDraft(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This class time couldn't be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function removeClassTime(slot: Slot) {
    if (!window.confirm(`Remove the ${DAYS[slot.day_of_week - 1]} ${formatTime12(slot.start_time)} class?`)) return;
    try {
      await removeSlot({ data: { id: slot.id } });
      toast.success("Class time removed.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This class time couldn't be removed.");
    }
  }

  function editTestimonial(testimonial: Testimonial) {
    setTestimonialDraft({
      id: testimonial.id,
      dojoId: testimonial.dojo_id,
      studentName: testimonial.student_name,
      quote: testimonial.quote,
      displayOrder: testimonial.display_order,
      isPublished: testimonial.is_published,
    });
  }

  async function submitTestimonial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!testimonialDraft) return;
    setSaving(true);
    const { id, ...values } = testimonialDraft;
    try {
      await saveTestimonial({ data: id ? { ...values, id } : values });
      toast.success("Testimonial saved.");
      setTestimonialDraft(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This testimonial couldn't be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function removeStudentStory(testimonial: Testimonial) {
    if (!window.confirm(`Remove the testimonial from ${testimonial.student_name}?`)) return;
    try {
      await removeTestimonial({ data: { id: testimonial.id } });
      toast.success("Testimonial removed.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This testimonial couldn't be removed.");
    }
  }

  return <section className="space-y-10" aria-labelledby="dojo-manager-title">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Public locations and schedules</p><h2 id="dojo-manager-title" className="kinu-display mt-2 text-4xl sm:text-5xl">Dojos.</h2></div>
      <Button type="button" onClick={() => setDojoDraft(emptyDojo())} className="rounded-sm"><Plus size={16} /> Add location</Button>
    </div>

    {dojoDraft && <form onSubmit={(event) => void submitDojo(event)} className="grid gap-4 border-y border-border py-6 sm:grid-cols-2">
      <h3 className="text-sm font-semibold sm:col-span-2">{dojoDraft.id ? "Edit location" : "New location"}</h3>
      <label className={labelClass}>Location name<input required minLength={2} maxLength={120} value={dojoDraft.name} onChange={(event) => setDojoDraft((current) => current ? { ...current, name: event.target.value, slug: current.id ? current.slug : slugFromName(event.target.value) } : current)} className={fieldClass} /></label>
      <label className={labelClass}>Area<input required minLength={2} maxLength={120} value={dojoDraft.area} onChange={(event) => setDojoDraft((current) => current ? { ...current, area: event.target.value } : current)} className={fieldClass} /></label>
      <label className={`${labelClass} sm:col-span-2`}>Full address<textarea required minLength={5} maxLength={500} value={dojoDraft.address} onChange={(event) => setDojoDraft((current) => current ? { ...current, address: event.target.value } : current)} className="min-h-20 rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground" /></label>
      <label className={labelClass}>PIN code<input maxLength={20} value={dojoDraft.pincode} onChange={(event) => setDojoDraft((current) => current ? { ...current, pincode: event.target.value } : current)} className={fieldClass} /></label>
      <label className={labelClass}>Phone number<input maxLength={40} value={dojoDraft.phone} onChange={(event) => setDojoDraft((current) => current ? { ...current, phone: event.target.value } : current)} className={fieldClass} /></label>
      <label className={`${labelClass} sm:col-span-2`}>Google Maps link<input type="url" maxLength={1000} value={dojoDraft.mapsUrl} onChange={(event) => setDojoDraft((current) => current ? { ...current, mapsUrl: event.target.value } : current)} className={fieldClass} /></label>
      <label className={`${labelClass} sm:col-span-2`}>Programs offered, separated by commas<input maxLength={800} value={dojoDraft.programsText} onChange={(event) => setDojoDraft((current) => current ? { ...current, programsText: event.target.value } : current)} className={fieldClass} /></label>
      <label className={labelClass}>Display order<input type="number" min={0} max={1000} value={dojoDraft.displayOrder} onChange={(event) => setDojoDraft((current) => current ? { ...current, displayOrder: Number(event.target.value) } : current)} className={fieldClass} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dojoDraft.isPublished} onChange={(event) => setDojoDraft((current) => current ? { ...current, isPublished: event.target.checked, isArchived: false } : current)} /> Show on the homepage</label>
      <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" disabled={saving || !dojoDraft.slug} className="rounded-sm"><Save size={15} /> {saving ? "Saving…" : "Save location"}</Button><Button type="button" variant="outline" onClick={() => setDojoDraft(null)} className="rounded-sm"><X size={15} /> Cancel</Button></div>
    </form>}

    {loading ? <p className="py-8 text-sm text-muted-foreground">Loading dojo locations…</p> : <>
      <div className="divide-y divide-border border-y border-border">
        {(content?.dojos ?? []).map((dojo) => <article key={dojo.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex min-w-0 items-center gap-3"><MapPin className="size-4 shrink-0 text-kinu-gold" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{dojo.name} <span className="font-normal text-muted-foreground">· {dojo.area}</span></p><p className="text-xs text-muted-foreground">{dojo.deleted_at ? "Removed from public site" : dojo.status === "published" ? "Published" : "Draft"}</p></div></div>
          <div className="flex gap-2"><Button type="button" variant="outline" size="icon" aria-label={`Edit ${dojo.name}`} onClick={() => editDojo(dojo)}><Pencil size={15} /></Button><Button type="button" variant="ghost" size="sm" onClick={() => void toggleArchive(dojo)}>{dojo.deleted_at ? "Restore" : "Remove"}</Button></div>
        </article>)}
        {content?.dojos.length === 0 && <p className="py-8 text-sm text-muted-foreground">No dojo locations have been added.</p>}
      </div>

      {selectedDojo && <>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.12em] text-kinu-gold">Edit class days and times</p><h3 className="kinu-display mt-1 text-3xl">{selectedDojo.name}</h3></div>
          <label className="grid min-w-52 gap-1 text-xs font-semibold text-muted-foreground">Manage location<select value={selectedDojoId} onChange={(event) => setSelectedDojoId(event.target.value)} className={fieldClass}>{content?.dojos.map((dojo) => <option key={dojo.id} value={dojo.id}>{dojo.name}{dojo.deleted_at ? " · removed" : ""}</option>)}</select></label>
        </div>

        <section className="space-y-5" aria-labelledby="class-time-title">
          <div className="flex items-center justify-between gap-3"><h3 id="class-time-title" className="flex items-center gap-2 font-display text-2xl font-bold uppercase"><CalendarDays size={20} className="text-kinu-red" /> Weekly timetable</h3><Button type="button" size="sm" onClick={() => setSlotDraft({ dojoId: selectedDojoId, dayOfWeek: 1, startTime: "18:00", endTime: "19:00", program: DISCIPLINES[0], level: CLASS_LEVELS[0], coachName: "", note: "" })} className="rounded-sm"><Plus size={14} /> Add time</Button></div>
          {slotDraft && <form onSubmit={(event) => void submitSlot(event)} className="grid gap-4 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-4">
            <label className={labelClass}>Day<select value={slotDraft.dayOfWeek} onChange={(event) => setSlotDraft((current) => current ? { ...current, dayOfWeek: Number(event.target.value) } : current)} className={fieldClass}>{DAYS.map((day, index) => <option key={day} value={index + 1}>{day}</option>)}</select></label>
            <label className={labelClass}>Starts<input required type="time" value={slotDraft.startTime} onChange={(event) => setSlotDraft((current) => current ? { ...current, startTime: event.target.value } : current)} className={fieldClass} /></label>
            <label className={labelClass}>Ends<input required type="time" value={slotDraft.endTime} onChange={(event) => setSlotDraft((current) => current ? { ...current, endTime: event.target.value } : current)} className={fieldClass} /></label>
            <label className={labelClass}>Program<input required maxLength={80} value={slotDraft.program} onChange={(event) => setSlotDraft((current) => current ? { ...current, program: event.target.value } : current)} className={fieldClass} /></label>
            <label className={labelClass}>Level<input required maxLength={80} value={slotDraft.level} onChange={(event) => setSlotDraft((current) => current ? { ...current, level: event.target.value } : current)} className={fieldClass} /></label>
            <label className={labelClass}>Coach<input maxLength={120} value={slotDraft.coachName} onChange={(event) => setSlotDraft((current) => current ? { ...current, coachName: event.target.value } : current)} className={fieldClass} /></label>
            <label className={`${labelClass} sm:col-span-2`}>Note<input maxLength={500} value={slotDraft.note} onChange={(event) => setSlotDraft((current) => current ? { ...current, note: event.target.value } : current)} className={fieldClass} /></label>
            <div className="flex items-end gap-2"><Button type="submit" disabled={saving} className="rounded-sm"><Save size={14} /> Save</Button><Button type="button" variant="outline" onClick={() => setSlotDraft(null)} className="rounded-sm">Cancel</Button></div>
          </form>}
          <div className="divide-y divide-border border-y border-border">{slots.map((slot) => <article key={slot.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><p className="text-sm"><span className="font-semibold">{DAYS[slot.day_of_week - 1]} · {formatTime12(slot.start_time)}–{formatTime12(slot.end_time)}</span><span className="text-muted-foreground"> · {slot.program} · {slot.level}{slot.coach_name ? ` · ${slot.coach_name}` : ""}</span></p><div className="flex gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Edit ${slot.program} on ${DAYS[slot.day_of_week - 1]}`} onClick={() => editSlot(slot)}><Pencil size={14} /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${slot.program} on ${DAYS[slot.day_of_week - 1]}`} onClick={() => void removeClassTime(slot)}><Trash2 size={14} /></Button></div></article>)}{slots.length === 0 && <p className="py-6 text-sm text-muted-foreground">No class times added for this location.</p>}</div>
        </section>

        <section className="space-y-5 border-t border-border pt-8" aria-labelledby="dojo-testimonials-title">
          <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-kinu-gold">Student stories</p><h3 id="dojo-testimonials-title" className="kinu-display mt-1 text-3xl">Testimonials.</h3></div><Button type="button" size="sm" onClick={() => setTestimonialDraft({ dojoId: selectedDojoId, studentName: "", quote: "", displayOrder: testimonials.length, isPublished: true })} className="rounded-sm"><Plus size={14} /> Add testimonial</Button></div>
          {testimonialDraft && <form onSubmit={(event) => void submitTestimonial(event)} className="grid gap-4 border-y border-border py-5 sm:grid-cols-2">
            <label className={labelClass}>Student name<input required minLength={2} maxLength={100} value={testimonialDraft.studentName} onChange={(event) => setTestimonialDraft((current) => current ? { ...current, studentName: event.target.value } : current)} className={fieldClass} /></label>
            <label className={labelClass}>Display order<input type="number" min={0} max={1000} value={testimonialDraft.displayOrder} onChange={(event) => setTestimonialDraft((current) => current ? { ...current, displayOrder: Number(event.target.value) } : current)} className={fieldClass} /></label>
            <label className={`${labelClass} sm:col-span-2`}>Testimonial<textarea required minLength={8} maxLength={1200} value={testimonialDraft.quote} onChange={(event) => setTestimonialDraft((current) => current ? { ...current, quote: event.target.value } : current)} className="min-h-24 rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground" /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={testimonialDraft.isPublished} onChange={(event) => setTestimonialDraft((current) => current ? { ...current, isPublished: event.target.checked } : current)} /> Show publicly</label>
            <div className="flex justify-end gap-2"><Button type="submit" disabled={saving} className="rounded-sm"><Save size={14} /> Save testimonial</Button><Button type="button" variant="outline" onClick={() => setTestimonialDraft(null)} className="rounded-sm"><X size={14} /> Cancel</Button></div>
          </form>}
          <div className="divide-y divide-border border-y border-border">{testimonials.map((testimonial) => <article key={testimonial.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-sm font-semibold">{testimonial.student_name} {!testimonial.is_published && <span className="font-normal text-muted-foreground">· Hidden</span>}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">“{testimonial.quote}”</p></div><div className="flex shrink-0 gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Edit testimonial from ${testimonial.student_name}`} onClick={() => editTestimonial(testimonial)}><Pencil size={14} /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove testimonial from ${testimonial.student_name}`} onClick={() => void removeStudentStory(testimonial)}><Trash2 size={14} /></Button></div></article>)}{testimonials.length === 0 && <p className="py-6 text-sm text-muted-foreground">No testimonials for this location yet.</p>}</div>
        </section>
      </>}
    </>}
  </section>;
}