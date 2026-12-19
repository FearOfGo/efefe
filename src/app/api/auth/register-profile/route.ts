import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizePlainText } from "@/lib/sanitize";

const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = String(body.userId ?? "").trim();
    const username = String(body.username ?? "").trim().toLowerCase();
    const email = sanitizePlainText(String(body.email ?? ""), 254);

    if (!userId || !USERNAME_RE.test(username) || !email) {
      return NextResponse.json(
        { error: "Datos de registro invalidos." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Verify user exists in auth.users
    const { data: authUser, error: authErr } =
      await admin.auth.admin.getUserById(userId);
    if (authErr || !authUser?.user) {
      return NextResponse.json(
        { error: "Usuario de autenticacion no encontrado." },
        { status: 404 }
      );
    }

    const { error: insertError } = await admin.from("users").upsert(
      {
        id: userId,
        username,
        email,
        display_title: username,
      },
      { onConflict: "id" }
    );

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message || "Error al crear el perfil." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Error interno al registrar el perfil." },
      { status: 500 }
    );
  }
}
