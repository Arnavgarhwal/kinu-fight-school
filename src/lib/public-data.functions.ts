import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { nowInIndia } from "@/lib/programs";

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Site data is not configured.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export const listPublicCoaches = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("coaches")
    .select("id, name, role, bio, specialization, certifications, photo_url, display_order, experience, contact_email, contact_phone")
    .order("display_order", { ascending: true });
  if (error) {
    console.error("Coaches could not be loaded.", error);
    throw new Error("Coaches couldn't be loaded.");
  }
  return data;
});

export const listPublicDojos = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("dojos")
    .select("id, slug, name, area")
    .order("display_order", { ascending: true });
  if (error) {
    console.error("Dojos could not be loaded.", error);
    throw new Error("Dojos couldn't be loaded.");
  }
  return data;
});

export const listPublicArticles = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("articles")
    .select("id, slug, title, excerpt, body, cover_image_path, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) {
    console.error("Articles could not be loaded.", error);
    throw new Error("Articles couldn't be loaded.");
  }
  return data.map((article) => ({
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    body: article.body,
    published_at: article.published_at,
    cover_image_url: article.cover_image_path
      ? `/api/public/article-images/${encodeURIComponent(article.cover_image_path)}`
      : null,
  }));
});

export const getPublicDojo = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data }) => {
    const client = publicClient();
    const { data: dojo, error } = await client
      .from("dojos")
      .select("id, slug, name, area, address, pincode, maps_url, phone, photo_url, programs")
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) {
      console.error("Dojo could not be loaded.", error);
      throw new Error("This dojo couldn't be loaded.");
    }
    if (!dojo) return null;

    const today = nowInIndia();
    const [slots, notices, cancellations, testimonials] = await Promise.all([
      client.from("dojo_class_slots").select("id, day_of_week, start_time, end_time, program, level, coach_name, note").eq("dojo_id", dojo.id).order("day_of_week").order("start_time"),
      client.from("dojo_notices").select("id, message, starts_on, ends_on").eq("dojo_id", dojo.id).order("created_at", { ascending: false }),
      client.from("dojo_slot_cancellations").select("slot_id").eq("dojo_id", dojo.id).eq("cancelled_on", today.isoDate),
      client.from("dojo_testimonials").select("id, student_name, quote, display_order").eq("dojo_id", dojo.id).eq("is_published", true).order("display_order"),
    ]);
    const failed = slots.error ?? notices.error ?? cancellations.error ?? testimonials.error;
    if (failed) {
      console.error("Dojo timetable could not be loaded.", failed);
      throw new Error("Class timings couldn't be loaded.");
    }

    const activeNotices = (notices.data ?? []).filter((notice) =>
      (!notice.starts_on || notice.starts_on <= today.isoDate) && (!notice.ends_on || notice.ends_on >= today.isoDate));

    return {
      dojo,
      slots: slots.data ?? [],
      notices: activeNotices,
      cancelledTodayIds: (cancellations.data ?? []).map((row) => row.slot_id),
      testimonials: testimonials.data ?? [],
      today,
    };
  });
