import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isAllowedAvatarMime,
  MAX_AVATAR_BYTES,
  processAvatarImage,
} from "@/lib/image";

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

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Debes seleccionar una imagen." },
        { status: 400 }
      );
    }

    if (!isAllowedAvatarMime(file.type)) {
      return NextResponse.json(
        { error: "Formato no permitido. Usa JPG, PNG o WebP." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: "La imagen debe pesar entre 1 byte y 5 MB." },
        { status: 400 }
      );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const avatarBuffer = await processAvatarImage(inputBuffer);

    const admin = createAdminClient();
    const avatarPath = `${user.id}/avatar.webp`;

    const { error: uploadError } = await admin.storage
      .from("avatars")
      .upload(avatarPath, avatarBuffer, {
        contentType: "image/webp",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "No se pudo subir el avatar al almacenamiento." },
        { status: 500 }
      );
    }

    const { data: urlData } = admin.storage
      .from("avatars")
      .getPublicUrl(avatarPath);

    const publicUrl = `${urlData.publicUrl}?v=${Date.now()}`;

    const { error: updateError } = await admin
      .from("users")
      .update({ avatar_url: publicUrl })
      .eq("id", user.id);

    if (updateError) {
      return NextResponse.json(
        { error: "No se pudo actualizar el avatar en el perfil." },
        { status: 500 }
      );
    }

    return NextResponse.json({ avatar_url: publicUrl });
  } catch {
    return NextResponse.json(
      { error: "Error interno al procesar el avatar." },
      { status: 500 }
    );
  }
}
