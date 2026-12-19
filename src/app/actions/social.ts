"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "./guestbook";

export async function toggleFavoriteAction(
  targetId: string,
  profilePath: string,
  isTopFf = false
): Promise<ActionResult & { following?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Debes iniciar sesion para agregar a F/F." };
  }

  if (user.id === targetId) {
    return { ok: false, error: "No puedes agregarte a ti mismo." };
  }

  const { data: existing } = await supabase
    .from("favorites")
    .select("follower_id")
    .eq("follower_id", user.id)
    .eq("target_id", targetId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("follower_id", user.id)
      .eq("target_id", targetId);

    if (error) {
      return { ok: false, error: "No se pudo quitar de F/F." };
    }
    revalidatePath(profilePath);
    return { ok: true, following: false };
  }

  const { error } = await supabase.from("favorites").insert({
    follower_id: user.id,
    target_id: targetId,
    is_top_ff: isTopFf,
  });

  if (error) {
    return { ok: false, error: "No se pudo agregar a F/F." };
  }

  await supabase.from("notifications").insert({
    recipient_id: targetId,
    actor_id: user.id,
    type: "NEW_FF",
  });

  revalidatePath(profilePath);
  return { ok: true, following: true };
}

export async function blockUserAction(
  blockedId: string,
  revalidateTarget = "/settings"
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.id === blockedId) {
    return { ok: false, error: "Operacion no valida." };
  }

  const { error } = await supabase.from("blocks").upsert(
    { blocker_id: user.id, blocked_id: blockedId },
    { onConflict: "blocker_id,blocked_id" }
  );

  if (error) {
    return { ok: false, error: "No se pudo bloquear al usuario." };
  }

  revalidatePath(revalidateTarget);
  return { ok: true };
}

export async function unblockUserAction(
  blockedId: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "No autorizado." };
  }

  const { error } = await supabase
    .from("blocks")
    .delete()
    .eq("blocker_id", user.id)
    .eq("blocked_id", blockedId);

  if (error) {
    return { ok: false, error: "No se pudo desbloquear al usuario." };
  }

  revalidatePath("/settings");
  return { ok: true };
}
