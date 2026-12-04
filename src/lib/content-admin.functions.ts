import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireTeam } from "@/lib/admin-auth.functions";
import { canManageAcademyContent } from "@/lib/content-access-policy";

const dojoSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(120),
  area: z.string().trim().min(2).max(120),
  address: z.string().trim().min(5).max(500),
  pincode: z.string().trim().max(20).optional().default(""),
  mapsUrl: z.union([z.literal(""), z.string().url().max(1000)]).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  programs: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isPublished: z.boolean().default(true),
  isArchived: z.boolean().default(false),
});

const slotSchema = z.object({
  id: z.string().uuid().optional(),
  dojoId: z.string().uuid(),
  dayOfWeek: z.number().int().min(1).max(7),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  program: z.string().trim().min(2).max(80),
  level: z.string().trim().min(2).max(80),
  coachName: z.string().trim().max(120).optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
}).refine((slot) => slot.endTime > slot.startTime, {
  message: "Class end time must be after its start time.",
  path: ["endTime"],
});

const testimonialSchema = z.object({
  id: z.string().uuid().optional(),
  dojoId: z.string().uuid(),
  studentName: z.string().trim().min(2).max(100),
  quote: z.string().trim().min(8).max(1200),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isPublished: z.boolean().default(true),
});

const articleSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(180),
  excerpt: z.string().trim().max(500).optional().default(""),
  body: z.string().trim().min(20).max(30000),
  coverImagePath: z.union([
    z.literal(""),
    z.string().regex(/^[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp|avif)$/i),
  ]).nullable().optional(),
  isPublished: z.boolean().default(false),
});

async function authorizeContentManagement(supabase: Parameters<typeof requireTeam>[0], userId: string) {
  const identity = await requireTeam(supabase, userId);
  if (!canManageAcademyContent(identity)) throw new Error("Only a verified super-admin can manage academy content.");
}

export const listManagedAcademyContent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [dojos, slots, testimonials] = await Promise.all([
      supabaseAdmin.from("dojos").select("id, slug, name, area, address, pincode, maps_url, phone, programs, status, display_order, deleted_at").order("display_order"),
      supabaseAdmin.from("dojo_class_slots").select("id, dojo_id, day_of_week, start_time, end_time, program, level, coach_name, note").order("day_of_week").order("start_time"),
      supabaseAdmin.from("dojo_testimonials").select("id, dojo_id, student_name, quote, display_order, is_published").order("display_order"),
    ]);
    const error = dojos.error ?? slots.error ?? testimonials.error;
    if (error) throw new Error("Dojo content couldn't be loaded.");
    return { dojos: dojos.data ?? [], slots: slots.data ?? [], testimonials: testimonials.data ?? [] };
  });

export const saveManagedDojo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => dojoSchema.parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let currentDeletedAt: string | null = null;
    if (data.id) {
      const { data: current, error: currentError } = await supabaseAdmin.from("dojos").select("deleted_at").eq("id", data.id).maybeSingle();
      if (currentError || !current) throw new Error("This dojo couldn't be found.");
      currentDeletedAt = current.deleted_at;
    }
    const record = {
      slug: data.slug,
      name: data.name,
      area: data.area,
      address: data.address,
      pincode: data.pincode || null,
      maps_url: data.mapsUrl || null,
      phone: data.phone || null,
      programs: data.programs,
      display_order: data.displayOrder,
      status: data.isPublished ? "published" : "draft",
      deleted_at: data.isPublished ? null : data.isArchived ? currentDeletedAt ?? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };
    const result = data.id
      ? await supabaseAdmin.from("dojos").update(record).eq("id", data.id)
      : await supabaseAdmin.from("dojos").insert(record);
    if (result.error) {
      if (result.error.code === "23505") throw new Error("That dojo address name is already in use.");
      throw new Error("This dojo couldn't be saved.");
    }
    return { ok: true as const };
  });

export const archiveManagedDojo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), archived: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("dojos").update({
      status: data.archived ? "draft" : "published",
      deleted_at: data.archived ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }).eq("id", data.id);
    if (error) throw new Error("This dojo couldn't be updated.");
    return { ok: true as const };
  });

export const saveManagedClassSlot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => slotSchema.parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const record = {
      dojo_id: data.dojoId,
      day_of_week: data.dayOfWeek,
      start_time: `${data.startTime}:00`,
      end_time: `${data.endTime}:00`,
      program: data.program,
      level: data.level,
      coach_name: data.coachName || null,
      note: data.note || null,
      updated_at: new Date().toISOString(),
    };
    const result = data.id
      ? await supabaseAdmin.from("dojo_class_slots").update(record).eq("id", data.id)
      : await supabaseAdmin.from("dojo_class_slots").insert(record);
    if (result.error) throw new Error("This class time couldn't be saved.");
    return { ok: true as const };
  });

export const deleteManagedClassSlot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("dojo_class_slots").delete().eq("id", data.id);
    if (error) throw new Error("This class time couldn't be removed.");
    return { ok: true as const };
  });

export const saveManagedDojoTestimonial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => testimonialSchema.parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const record = {
      dojo_id: data.dojoId,
      student_name: data.studentName,
      quote: data.quote,
      display_order: data.displayOrder,
      is_published: data.isPublished,
      updated_at: new Date().toISOString(),
    };
    const result = data.id
      ? await supabaseAdmin.from("dojo_testimonials").update(record).eq("id", data.id)
      : await supabaseAdmin.from("dojo_testimonials").insert(record);
    if (result.error) throw new Error("This testimonial couldn't be saved.");
    return { ok: true as const };
  });

export const deleteManagedDojoTestimonial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("dojo_testimonials").delete().eq("id", data.id);
    if (error) throw new Error("This testimonial couldn't be removed.");
    return { ok: true as const };
  });

export const listManagedArticles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("articles")
      .select("id, slug, title, excerpt, body, cover_image_path, status, published_at")
      .order("updated_at", { ascending: false });
    if (error) throw new Error("Articles couldn't be loaded.");
    return data ?? [];
  });

function slugifyArticle(title: string) {
  const normalized = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  return normalized.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 150) || `article-${crypto.randomUUID().slice(0, 8)}`;
}

export const saveManagedArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => articleSchema.parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [existingResult, currentResult] = await Promise.all([
      supabaseAdmin.from("articles").select("id, slug"),
      data.id ? supabaseAdmin.from("articles").select("cover_image_path, published_at").eq("id", data.id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    if (existingResult.error || currentResult.error || (data.id && !currentResult.data)) throw new Error("This article couldn't be loaded.");
    const usedSlugs = new Set((existingResult.data ?? []).filter((item) => item.id !== data.id).map((item) => item.slug));
    const baseSlug = slugifyArticle(data.title);
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      const suffixText = `-${suffix}`;
      slug = `${baseSlug.slice(0, 160 - suffixText.length)}${suffixText}`;
      suffix += 1;
    }
    const current = currentResult.data;
    const imagePath = data.coverImagePath === undefined ? current?.cover_image_path ?? null : data.coverImagePath || null;
    const record = {
      slug,
      title: data.title,
      excerpt: data.excerpt,
      body: data.body,
      cover_image_path: imagePath,
      status: data.isPublished ? "published" : "draft",
      published_at: data.isPublished ? current?.published_at ?? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };
    const result = data.id
      ? await supabaseAdmin.from("articles").update(record).eq("id", data.id)
      : await supabaseAdmin.from("articles").insert(record);
    if (result.error) throw new Error("This article couldn't be saved.");
    if (current?.cover_image_path && current.cover_image_path !== imagePath) {
      await supabaseAdmin.storage.from("academy-article-images").remove([current.cover_image_path]);
    }
    return { ok: true as const };
  });

export const deleteManagedArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManagement(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: article, error: loadError } = await supabaseAdmin.from("articles").select("cover_image_path").eq("id", data.id).maybeSingle();
    if (loadError || !article) throw new Error("This article couldn't be found.");
    const { error } = await supabaseAdmin.from("articles").delete().eq("id", data.id);
    if (error) throw new Error("This article couldn't be removed.");
    if (article.cover_image_path) await supabaseAdmin.storage.from("academy-article-images").remove([article.cover_image_path]);
    return { ok: true as const };
  });