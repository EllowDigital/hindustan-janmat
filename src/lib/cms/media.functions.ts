import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
import { cloudinaryConfig, cloudinarySignature, providerAsset } from "./cloudinary.server";
import { validateMedia } from "./permissions";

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
    const { data: stored, error } = await supabaseAdmin
      .from("media_assets")
      .upsert(
        {
          cloudinary_public_id: asset.public_id,
          cloudinary_asset_id: asset.asset_id,
          resource_type: asset.resource_type,
          delivery_type: "authenticated",
          secure_url: asset.secure_url,
          format: asset.format,
          folder: request.folder,
          version: asset.version,
          bytes: asset.bytes,
          width: asset.width,
          height: asset.height,
          duration: asset.duration ?? null,
          uploaded_by: context.userId,
        },
        { onConflict: "cloudinary_asset_id" },
      )
      .select("id")
      .single();
    if (error || !stored) throw new Error("Media metadata could not be saved.");
    const { error: completed } = await supabaseAdmin
      .from("media_upload_requests")
      .update({ media_asset_id: stored.id, completed_at: new Date().toISOString() })
      .eq("id", request.id);
    if (completed) throw new Error("Upload completion could not be recorded.");
    return stored;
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
    const config = cloudinaryConfig();
    const params = {
      public_id: asset.cloudinary_public_id,
      format: asset.format,
      type: asset.delivery_type,
      resource_type: asset.resource_type,
      expires_at: Math.floor(Date.now() / 1000) + 300,
    };
    const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
    query.set("api_key", config.key);
    query.set("signature", await cloudinarySignature(params, config.secret));
    return {
      url: `https://api.cloudinary.com/v1_1/${config.cloud}/${asset.resource_type}/download?${query.toString()}`,
    };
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
