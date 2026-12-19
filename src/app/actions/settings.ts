"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHexColor, sanitizePlainText } from "@/lib/sanitize";
import { DEFAULT_THEME_CONFIG } from "@/lib/types";
import type { ActionResult } from "./guestbook";

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "No autorizado." };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("username, is_gold, theme_config")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { ok: false, error: "Perfil no encontrado." };
  }

  const displayTitle = sanitizePlainText(
    String(formData.get("display_title") ?? ""),
    100
  );
  const bio = sanitizePlainText(String(formData.get("bio") ?? ""), 1000);
  const city = sanitizePlainText(String(formData.get("city") ?? ""), 80);
  const region = sanitizePlainText(String(formData.get("region") ?? ""), 80);
  const country = sanitizePlainText(String(formData.get("country") ?? ""), 80);
  const timezone = sanitizePlainText(
    String(formData.get("timezone") ?? "America/Santiago"),
    50
  );
  const defaultAllowComments = formData.get("default_allow_comments") === "on";
  const rawPrivacy = String(formData.get("guestbook_privacy") ?? "ALL");
  const guestbookPrivacy = rawPrivacy === "FF_ONLY" ? "FF_ONLY" : "ALL";

  let themeConfig = profile.theme_config ?? DEFAULT_THEME_CONFIG;
  if (profile.is_gold) {
    themeConfig = {
      bg: sanitizeHexColor(formData.get("theme_bg"), DEFAULT_THEME_CONFIG.bg),
      box: sanitizeHexColor(formData.get("theme_box"), DEFAULT_THEME_CONFIG.box),
      text: sanitizeHexColor(formData.get("theme_text"), DEFAULT_THEME_CONFIG.text),
      link: sanitizeHexColor(formData.get("theme_link"), DEFAULT_THEME_CONFIG.link),
    };
  }

  const { error } = await supabase
    .from("users")
    .update({
      display_title: displayTitle,
      bio,
      city: city || null,
      region: region || null,
      country: country || null,
      timezone: timezone || "America/Santiago",
      default_allow_comments: defaultAllowComments,
      guestbook_privacy: guestbookPrivacy,
      theme_config: themeConfig,
    })
    .eq("id", user.id);

  if (error) {
    const parts = [error.message, error.details].filter(Boolean);
    return {
      ok: false,
      error: parts.join(" - ") || "No se pudo actualizar el perfil.",
    };
  }

  revalidatePath("/settings");
  revalidatePath(`/${profile.username}`);
  return { ok: true };
}

export async function toggleTopFfAction(
  targetId: string,
  isTopFf: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "No autorizado." };
  }

  const { error } = await supabase
    .from("favorites")
    .update({ is_top_ff: isTopFf })
    .eq("follower_id", user.id)
    .eq("target_id", targetId);

  if (error) {
    const parts = [error.message, error.details].filter(Boolean);
    return {
      ok: false,
      error: parts.join(" - ") || "No se pudo actualizar el contacto F/F.",
    };
  }

  revalidatePath("/settings");
  return { ok: true };
}
