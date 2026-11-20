import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireTeam } from "@/lib/admin-auth.functions";
import { INQUIRY_PROGRAMS, PT_GOALS, PT_TIMINGS } from "@/lib/programs";

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).optional(),
  program: z.enum(INQUIRY_PROGRAMS),
  message: z.string().trim().max(1200).optional(),
  dojoId: z.union([z.string().uuid(), z.literal("")]).optional(),
  ptTiming: z.union([z.enum(PT_TIMINGS), z.literal("")]).optional(),
  ptGoal: z.union([z.enum(PT_GOALS), z.literal("")]).optional(),
  ptDiscipline: z.string().trim().max(60).optional(),
  website: z.string().max(0).optional(),
});

export const submitKinuInquiry = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inquirySchema.parse(input))
  .handler(async ({ data }) => {
    if (data.website) return { ok: true as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let dojoId: string | null = null;
    let dojoName: string | null = null;
    if (data.dojoId) {
      const { data: dojo } = await supabaseAdmin.from("dojos")
        .select("id, name")
        .eq("id", data.dojoId)
        .eq("status", "published")
        .is("deleted_at", null)
        .maybeSingle();
      if (dojo) { dojoId = dojo.id; dojoName = dojo.name; }
    }
    const isPt = data.program === "Personal Training";
    const { error } = await supabaseAdmin.from("kinu_inquiries").insert({
      name: data.name,
      phone: data.phone,
      email: data.email || null,
      program: data.program,
      message: data.message || null,
      dojo_id: dojoId,
      dojo_name: dojoName,
      pt_timing: isPt ? data.ptTiming || null : null,
      pt_goal: isPt ? data.ptGoal || null : null,
      pt_discipline: isPt ? data.ptDiscipline || null : null,
    });
    if (error) {
      console.error("Kinu Academy inquiry could not be saved.", error);
      throw new Error("We couldn't send your inquiry. Please try again.");
    }
    return { ok: true as const };
  });

export const listKinuInquiries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireTeam(context.supabase, context.userId, "view_inquiries");
    const { data, error } = await context.supabase.from("kinu_inquiries")
      .select("id, name, phone, email, program, message, status, created_at, updated_at, dojo_id, dojo_name, pt_timing, pt_goal, pt_discipline, is_minor, guardian_name, guardian_phone, notes")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error("Inquiries couldn't be loaded. Please refresh and try again.");
    return data;
  });

export const updateKinuInquiryStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), status: z.enum(["new", "contacted", "archived"]) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireTeam(context.supabase, context.userId, "update_inquiries");
    const { error } = await context.supabase.from("kinu_inquiries")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error("This inquiry couldn't be updated.");
    return { ok: true as const };
  });

export const deleteKinuInquiry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireTeam(context.supabase, context.userId, "delete_inquiries");
    const { error } = await context.supabase.from("kinu_inquiries").delete().eq("id", data.id);
    if (error) throw new Error("This inquiry couldn't be deleted.");
    return { ok: true as const };
  });