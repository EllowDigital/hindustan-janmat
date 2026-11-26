import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
import {
  cloudinaryConfig,
  cloudinarySignature,
  providerAsset,
  verifyUploadPreset,
  mediaDeliveryUrl,
} from "./cloudinary.server";
import { validateMedia } from "./permissions";
import { uploadPresets } from "./media";
import { setResponseHeader } from "@tanstack/react-start/server";
import type { Json } from "@/integrations/supabase/types";

export const authorizeUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      type: z.enum(["image", "video"]),
      bytes: z.number().int().positive(),
      purpose: z.enum([
        "articles/images",
        "articles/videos",
        "authors",
        "galleries",
        "thumbnails",
        "branding",
      ]),
    }),
  )
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    if (
      !validateMedia(data.type, data.bytes) ||
      (data.type === "video" && data.purpose !== "articles/videos")
    )
      throw new Error("Choose an allowed media type and size.");
    const config = cloudinaryConfig();
    await verifyUploadPreset(data.type);
    const folder = `hindustan-janmat/${data.purpose}`;
    const id = crypto.randomUUID();
    const publicId = `${folder}/${id}`;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("media_upload_requests").insert({
      id,
      requested_by: context.userId,
      expected_public_id: publicId,
      resource_type: data.type,
      folder,
      expires_at: new Date(Date.now() + 3600000).toISOString(),
    });
    if (error) throw new Error("Upload authorization could not be saved.");
    const params = {
      timestamp: Math.floor(Date.now() / 1000),
      public_id: publicId,
      type: "authenticated",
      overwrite: false,
      upload_preset: uploadPresets[data.type],
      allowed_formats: data.type === "image" ? "jpg,jpeg,png,webp,avif" : "mp4,webm,mov",
    };
    return {
      requestId: id,
      cloud: config.cloud,
      apiKey: config.key,
      type: data.type,
      params,
      signature: await cloudinarySignature(params, config.secret),
    };
  });
export const finalizeUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ requestId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: request } = await supabaseAdmin
      .from("media_upload_requests")
      .select("*")
      .eq("id", data.requestId)
      .eq("requested_by", context.userId)
      .maybeSingle();
    if (!request) throw new Error("Upload authorization not found.");
    if (request.media_asset_id) return { id: request.media_asset_id };
    if (new Date(request.expires_at).getTime() < Date.now())
      throw new Error("Upload authorization expired.");
    if (request.resource_type !== "image" && request.resource_type !== "video")
      throw new Error("Unsupported media type.");
    const asset = await providerAsset(request.expected_public_id, request.resource_type);
    const { data: id, error } = await supabaseAdmin.rpc("finalize_news_upload", {
      _request: request.id,
      _actor: context.userId,
      _asset: asset as unknown as Json,
    });
    if (error || !id) throw new Error("Media metadata could not be finalized.");
    return { id };
  });
export const mediaPreview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    const { data: asset } = await context.supabase
      .from("media_assets")
      .select("*")
      .eq("id", data.id)
      .eq("status", "ready")
      .maybeSingle();
    if (!asset) throw new Error("Media unavailable.");
    setResponseHeader("Cache-Control", "no-store");
    return { url: await mediaDeliveryUrl(asset) };
  });

export const listMedia = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      page: z.number().int().min(0).max(10000),
      q: z.string().max(120),
      type: z.enum(["all", "image", "video"]),
    }),
  )
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    setResponseHeader("Cache-Control", "no-store");
    let query = context.supabase
      .from("media_assets")
      .select("*", { count: "exact" })
      .eq("status", "ready")
      .order("created_at", { ascending: false })
      .range(data.page * 20, data.page * 20 + 19);
    if (data.type !== "all") query = query.eq("resource_type", data.type);
    if (data.q) query = query.ilike("cloudinary_public_id", `%${data.q.replace(/[%_]/g, "")}%`);
    const { data: rows, error, count } = await query;
    if (error) throw new Error("Media could not be loaded.");
    const ids = (rows ?? []).map((a) => a.id);
    const [body, featured, social, authors, profiles, logos, favicons] = ids.length
      ? await Promise.all([
          context.supabase
            .from("article_media")
            .select("media_asset_id")
            .in("media_asset_id", ids)
            .limit(1000),
          context.supabase
            .from("articles")
            .select("featured_media_id")
            .in("featured_media_id", ids)
            .limit(1000),
          context.supabase
            .from("articles")
            .select("social_media_id")
            .in("social_media_id", ids)
            .limit(1000),
          context.supabase
            .from("authors")
            .select("avatar_media_id")
            .in("avatar_media_id", ids)
            .limit(1000),
          context.supabase
            .from("profiles")
            .select("avatar_media_id")
            .in("avatar_media_id", ids)
            .limit(1000),
          context.supabase
            .from("site_settings")
            .select("logo_media_id")
            .in("logo_media_id", ids)
            .limit(100),
          context.supabase
            .from("site_settings")
            .select("favicon_media_id")
            .in("favicon_media_id", ids)
            .limit(100),
        ])
      : [];
    if (
      [body, featured, social, authors, profiles, logos, favicons].some((result) => result?.error)
    )
      throw new Error("Media usage could not be checked.");
    const used = new Set([
      ...(body?.data ?? []).map((a) => a.media_asset_id),
      ...(featured?.data ?? []).map((a) => a.featured_media_id),
      ...(social?.data ?? []).map((a) => a.social_media_id),
      ...(authors?.data ?? []).map((a) => a.avatar_media_id),
      ...(profiles?.data ?? []).map((a) => a.avatar_media_id),
      ...(logos?.data ?? []).map((a) => a.logo_media_id),
      ...(favicons?.data ?? []).map((a) => a.favicon_media_id),
    ]);
    return {
      rows: await Promise.all(
        (rows ?? []).map(async (a) => ({
          ...a,
          url: await mediaDeliveryUrl(a, 600),
          inUse: used.has(a.id),
        })),
      ),
      count: count ?? 0,
    };
  });

export const updateMediaMetadata = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      alt_text_hi: z.string().max(500),
      alt_text_en: z.string().max(500),
      caption_hi: z.string().max(2000),
      caption_en: z.string().max(2000),
      credit: z.string().max(500),
    }),
  )
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    const { id, ...metadata } = data;
    const { data: saved, error } = await context.supabase
      .from("media_assets")
      .update(metadata)
      .eq("id", id)
      .eq("status", "ready")
      .select("id")
      .maybeSingle();
    if (error || !saved) throw new Error("Metadata could not be saved.");
    return { ok: true };
  });

export const deleteMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const role = await requireStaff(context.supabase, context.userId);
    if (role === "journalist") throw new Error("Editorial permission required.");
    const { data: asset } = await context.supabase
      .from("media_assets")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (!asset) throw new Error("Media unavailable.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("begin_media_deletion", { _id: data.id });
    if (error) throw new Error("Media is in use and cannot be deleted.");
    const config = cloudinaryConfig();
    const params = {
      public_id: asset.cloudinary_public_id,
      type: asset.delivery_type,
      timestamp: Math.floor(Date.now() / 1000),
      invalidate: true,
    };
    const body = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
    body.set("api_key", config.key);
    body.set("signature", await cloudinarySignature(params, config.secret));
    body.set("signature_algorithm", "sha256");
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${config.cloud}/${asset.resource_type}/destroy`,
      { method: "POST", body },
    );
    if (!response.ok)
      throw new Error("Cloudinary deletion failed. The asset remains locked for a retry.");
    const result = (await response.json()) as { result?: string };
    if (!["ok", "not found"].includes(result.result ?? ""))
      throw new Error("Cloudinary deletion could not be confirmed.");
    const { error: stored } = await supabaseAdmin
      .from("media_assets")
      .update({ status: "deleted" })
      .eq("id", data.id);
    if (stored)
      throw new Error("Provider deletion succeeded; database confirmation needs a retry.");
    return { ok: true };
  });
