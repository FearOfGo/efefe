import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isAllowedAvatarMime,
  MAX_BANNER_BYTES,
  processBannerImage,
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

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("users")
      .select("is_gold")
      .eq("id", user.id)
      .single();

    if (!profile?.is_gold) {
      return NextResponse.json(
        { error: "El banner de cabecera es exclusivo para cuentas Gold." },
        { status: 403 }
      );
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

    if (file.size === 0 || file.size > MAX_BANNER_BYTES) {
      return NextResponse.json(
        { error: "La imagen debe pesar entre 1 byte y 5 MB." },
        { status: 400 }
      );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const bannerBuffer = await processBannerImage(inputBuffer);

    const bannerPath = `${user.id}/banner.webp`;

    const { error: uploadError } = await admin.storage
      .from("banners")
      .upload(bannerPath, bannerBuffer, {
        contentType: "image/webp",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: uploadError.message || "No se pudo subir el banner." },
        { status: 500 }
      );
    }

    const { data: urlData } = admin.storage
      .from("banners")
      .getPublicUrl(bannerPath);

    const publicUrl = `${urlData.publicUrl}?v=${Date.now()}`;

    const { error: updateError } = await admin
      .from("users")
      .update({ header_banner_url: publicUrl })
      .eq("id", user.id);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message || "No se pudo actualizar el banner en el perfil." },
        { status: 500 }
      );
    }

    return NextResponse.json({ header_banner_url: publicUrl });
  } catch {
    return NextResponse.json(
      { error: "Error interno al procesar el banner." },
      { status: 500 }
    );
  }
}
