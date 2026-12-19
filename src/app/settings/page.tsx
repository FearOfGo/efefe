import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SettingsForm } from "@/components/SettingsForm";
import { createClient } from "@/lib/supabase/server";
import { ensureUserProfile } from "@/lib/ensure-profile";
import type { UserProfile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [profile, { data: blocks }, { data: favorites }] = await Promise.all([
    ensureUserProfile(user),
    supabase
      .from("blocks")
      .select(
        "blocked_id, blocked:users!blocks_blocked_id_fkey(username)"
      )
      .eq("blocker_id", user.id),
    supabase
      .from("favorites")
      .select(
        "target_id, is_top_ff, target:users!favorites_target_id_fkey(username)"
      )
      .eq("follower_id", user.id)
      .order("is_top_ff", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (!profile) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto max-w-[680px] px-4 py-6">
          <h1 className="mb-4 border-b border-neutral-300 pb-2 text-base font-semibold uppercase tracking-widest">
            Ajustes de cuenta
          </h1>
          <div className="border border-red-700 bg-red-50 p-4 text-xs text-red-800">
            No se pudo cargar ni crear tu perfil en Supabase. Verifica que las
            migraciones SQL de <code>supabase/migrations/</code> esten ejecutadas
            y que <code>SUPABASE_SERVICE_ROLE_KEY</code> en{" "}
            <code>.env.local</code> sea correcta.
          </div>
        </main>
      </>
    );
  }

  const blockedUsers = (blocks ?? []).map((b) => {
    const blockedObj = Array.isArray(b.blocked) ? b.blocked[0] : b.blocked;
    return {
      blocked_id: b.blocked_id,
      username: blockedObj?.username ?? "usuario",
    };
  });

  const followedUsers = (favorites ?? []).map((f) => {
    const targetObj = Array.isArray(f.target) ? f.target[0] : f.target;
    return {
      target_id: f.target_id,
      username: targetObj?.username ?? "usuario",
      is_top_ff: Boolean(f.is_top_ff),
    };
  });

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[680px] px-4 py-6">
        <h1 className="mb-4 border-b border-neutral-300 pb-2 text-base font-semibold uppercase tracking-widest">
          Ajustes de cuenta
        </h1>
        <SettingsForm
          profile={profile as UserProfile}
          blockedUsers={blockedUsers}
          followedUsers={followedUsers}
        />
      </main>
    </>
  );
}
