"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizePlainText } from "@/lib/sanitize";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function addCommentAction(
  postId: string,
  rawContent: string,
  profilePath: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Debes iniciar sesion para firmar el libro de visitas." };
  }

  const rate = checkRateLimit(`comment:${user.id}`, 12, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: `Limite de comentarios alcanzado. Espera ${rate.retryAfterSeconds}s.`,
    };
  }

  const content = sanitizePlainText(rawContent, 1000);
  if (!content) {
    return { ok: false, error: "El comentario no puede estar vacio." };
  }

  const { error } = await supabase.rpc("add_guestbook_comment", {
    p_post_id: postId,
    p_author_id: user.id,
    p_content: content,
  });

  if (error) {
    const msg = error.message || "";
    if (msg.includes("GUESTBOOK_FULL")) {
      return { ok: false, error: "Libro de visitas lleno - F/F en la siguiente" };
    }
    if (msg.includes("USER_BLOCKED")) {
      return { ok: false, error: "No puedes comentar en esta publicacion." };
    }
    if (msg.includes("COMMENTS_DISABLED")) {
      return { ok: false, error: "Los comentarios estan deshabilitados." };
    }
    return { ok: false, error: "No se pudo publicar el comentario." };
  }

  revalidatePath(profilePath);
  return { ok: true };
}

export async function deleteCommentAction(
  commentId: string,
  profilePath: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "No autorizado." };
  }

  const { error } = await supabase.rpc("delete_guestbook_comment", {
    p_comment_id: commentId,
    p_requester_id: user.id,
  });

  if (error) {
    return { ok: false, error: "No se pudo eliminar el comentario." };
  }

  revalidatePath(profilePath);
  return { ok: true };
}
