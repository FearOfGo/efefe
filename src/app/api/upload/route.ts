import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizePlainText } from "@/lib/sanitize";
import {
  isAllowedImageMime,
  MAX_UPLOAD_BYTES,
  processPostImage,
} from "@/lib/image";
import type { QuotaStatus } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    const rate = checkRateLimit(`upload:${user.id}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes. Intenta en unos segundos." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const { data: quotaData, error: quotaError } = await supabase.rpc(
      "check_daily_post_quota",
      { p_user_id: user.id }
    );

    if (quotaError || !quotaData) {
      return NextResponse.json(
        { error: "No se pudo verificar la cuota diaria." },
        { status: 500 }
      );
    }

    const quota = quotaData as QuotaStatus;
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: "Cuota diaria alcanzada.",
          quota,
        },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const rawTitle = String(formData.get("title") ?? "");
    const rawCaption = String(formData.get("caption") ?? "");
    const allowComments = formData.get("allow_comments") !== "false";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Debes seleccionar una imagen." },
        { status: 400 }
      );
    }

    if (!isAllowedImageMime(file.type)) {
      return NextResponse.json(
        { error: "Formato no permitido. Usa JPG, PNG, WebP o GIF." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "La imagen debe pesar entre 1 byte y 10 MB." },
        { status: 400 }
      );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const { displayBuffer, thumbBuffer } = await processPostImage(inputBuffer);

    const postId = randomUUID();
    const displayPath = `${user.id}/${postId}/display.webp`;
    const thumbPath = `${user.id}/${postId}/thumb.webp`;

    const admin = createAdminClient();

    const [displayUpload, thumbUpload] = await Promise.all([
      admin.storage.from("media").upload(displayPath, displayBuffer, {
        contentType: "image/webp",
        upsert: false,
      }),
      admin.storage.from("media").upload(thumbPath, thumbBuffer, {
        contentType: "image/webp",
        upsert: false,
      }),
    ]);

    if (displayUpload.error || thumbUpload.error) {
      return NextResponse.json(
        { error: "Error al subir las imagenes al almacenamiento." },
        { status: 500 }
      );
    }

    const { data: displayUrlData } = admin.storage
      .from("media")
      .getPublicUrl(displayPath);
    const { data: thumbUrlData } = admin.storage
      .from("media")
      .getPublicUrl(thumbPath);

    const title = sanitizePlainText(rawTitle, 120);
    const caption = sanitizePlainText(rawCaption, 3000);

    const { data: post, error: insertError } = await supabase
      .from("posts")
      .insert({
        id: postId,
        user_id: user.id,
        image_display_url: displayUrlData.publicUrl,
        image_thumb_url: thumbUrlData.publicUrl,
        title,
        caption,
        allow_comments: allowComments,
      })
      .select("id, user_id, created_at")
      .single();

    if (insertError || !post) {
      return NextResponse.json(
        { error: "No se pudo registrar la publicacion." },
        { status: 500 }
      );
    }

    // Notify followers (best-effort)
    const { data: followers } = await admin
      .from("favorites")
      .select("follower_id")
      .eq("target_id", user.id);

    if (followers && followers.length > 0) {
      const notifications = followers.map((f) => ({
        recipient_id: f.follower_id,
        actor_id: user.id,
        type: "NEW_POST",
        post_id: post.id,
      }));
      await admin.from("notifications").insert(notifications);
    }

    return NextResponse.json({ post }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Error interno al procesar la imagen." },
      { status: 500 }
    );
  }
}
