import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const serviceSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().optional(),
  price: z.number().positive("O valor deve ser maior que zero"),
  duration_minutes: z.number().int().nonnegative().optional(),
  image_url: z.string().url().optional().or(z.literal("")),
  active: z.boolean().optional().default(true),
  sort_order: z.number().int().optional().default(0),
});

const storeSettingsSchema = z.object({
  store_name: z.string().min(1, "Nome da loja é obrigatório"),
  pix_key: z.string().optional().or(z.literal("")),
  pix_key_type: z.enum(["cpf", "cnpj", "email", "phone", "random"]).default("cpf"),
  pix_merchant_name: z.string().optional().or(z.literal("")),
  pix_merchant_city: z.string().optional().or(z.literal("")),
  pix_txid: z.string().optional().or(z.literal("")),
});

export const getServices = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
});

export const getAllServices = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    if (roleError) throw new Error(roleError.message);
    if (!isAdmin) throw new Error("Acesso restrito a administradores.");

    const { data, error } = await context.supabase
      .from("services")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getServiceById = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { data: service, error } = await supabase
      .from("services")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return service;
  });

async function requireAdmin(context: { supabase: typeof supabase; userId: string }) {
  const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });

  if (roleError) throw new Error(roleError.message);
  if (!isAdmin) throw new Error("Acesso restrito a administradores.");
}

export const createService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => serviceSchema.parse(data))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    const { data: service, error } = await context.supabase
      .from("services")
      .insert({
        name: data.name,
        description: data.description || null,
        price: data.price,
        duration_minutes: data.duration_minutes ?? null,
        image_url: data.image_url || null,
        active: data.active ?? true,
        sort_order: data.sort_order ?? 0,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return service;
  });

export const updateService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => serviceSchema.extend({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    const { data: service, error } = await context.supabase
      .from("services")
      .update({
        name: data.name,
        description: data.description || null,
        price: data.price,
        duration_minutes: data.duration_minutes ?? null,
        image_url: data.image_url || null,
        active: data.active ?? true,
        sort_order: data.sort_order ?? 0,
      })
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return service;
  });

export const deleteService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    const { error } = await context.supabase.from("services").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const getStoreSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .eq("active", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
});

export const updateStoreSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => storeSettingsSchema.parse(data))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    const { data: existing } = await context.supabase
      .from("store_settings")
      .select("id")
      .maybeSingle();

    if (existing) {
      const { data: settings, error } = await context.supabase
        .from("store_settings")
        .update({
          store_name: data.store_name,
          pix_key: data.pix_key || null,
          pix_key_type: data.pix_key_type,
          pix_merchant_name: data.pix_merchant_name || null,
          pix_merchant_city: data.pix_merchant_city || null,
          pix_txid: data.pix_txid || null,
        })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return settings;
    }

    const { data: settings, error } = await context.supabase
      .from("store_settings")
      .insert({
        store_name: data.store_name,
        pix_key: data.pix_key || null,
        pix_key_type: data.pix_key_type,
        pix_merchant_name: data.pix_merchant_name || null,
        pix_merchant_city: data.pix_merchant_city || null,
        pix_txid: data.pix_txid || null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return settings;
  });

export const setupInitialAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: promoted, error } = await context.supabase.rpc("promote_first_user_to_admin", {
      _user_id: context.userId,
    });

    if (error) throw new Error(error.message);
    return { promoted: promoted ?? false };
  });

export const getCurrentUserRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    if (error) throw new Error(error.message);
    return { isAdmin: isAdmin ?? false };
  });
