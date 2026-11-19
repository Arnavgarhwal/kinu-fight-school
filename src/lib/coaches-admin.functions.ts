import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireTeam } from "@/lib/admin-auth.functions";

const coachSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  role: z.enum(["Head Coach", "Coach"]),
  bio: z.string().trim().max(1200).optional().default(""),
  specialization: z.string().trim().max(240).optional().default(""),
  certifications: z.string().trim().max(500).optional().default(""),
  experience: z.string().trim().max(240).optional().default(""),
  contactEmail: z.union([z.literal(""), z.string().email().max(254)]).optional().default(""),
  contactPhone: z.string().trim().max(40).optional().default(""),
  photoUrl: z.string().trim().max(1000).optional().default(""),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

async function authorizeContentManager(supabase: Parameters<typeof requireTeam>[0], userId: string) {
  const identity = await requireTeam(supabase, userId);
  if (identity.role !== "admin" && identity.role !== "super_admin") throw new Error("Not allowed.");
}

export const listManagedCoaches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await authorizeContentManager(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("coaches")
      .select("id, name, role, bio, specialization, certifications, photo_url, display_order, is_active, experience, contact_email, contact_phone")
      .order("display_order", { ascending: true });
    if (error) throw new Error("Coach profiles couldn't be loaded.");
    return data;
  });

export const saveManagedCoach = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => coachSchema.parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManager(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const record = {
      name: data.name,
      role: data.role,
      bio: data.bio || null,
      specialization: data.specialization || null,
      certifications: data.certifications || null,
      experience: data.experience || null,
      contact_email: data.contactEmail || null,
      contact_phone: data.contactPhone || null,
      photo_url: data.photoUrl || null,
      display_order: data.displayOrder,
      is_active: data.isActive,
      updated_at: new Date().toISOString(),
    };
    const query = data.id
      ? supabaseAdmin.from("coaches").update(record).eq("id", data.id)
      : supabaseAdmin.from("coaches").insert(record);
    const { error } = await query;
    if (error) {
      if (error.code === "23505") throw new Error("Only one Head Coach can be published at a time.");
      throw new Error("This coach profile couldn't be saved.");
    }
    return { ok: true as const };
  });

export const deleteManagedCoach = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await authorizeContentManager(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("coaches").delete().eq("id", data.id);
    if (error) throw new Error("This coach profile couldn't be removed.");
    return { ok: true as const };
  });