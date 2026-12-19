import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

export async function ensureUserProfile(authUser: User) {
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("users")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  if (existing) {
    return existing;
  }

  const email = authUser.email ?? `${authUser.id}@efeefe.local`;
  const base = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .slice(0, 20);
  const fallbackUsername = `${base.length >= 3 ? base : "user"}_${authUser.id.slice(0, 6)}`;

  const { data: created } = await admin
    .from("users")
    .upsert(
      {
        id: authUser.id,
        username: fallbackUsername,
        email,
        display_title: fallbackUsername,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  return created;
}
