import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { UploadForm } from "@/components/UploadForm";
import { createClient } from "@/lib/supabase/server";
import { ensureUserProfile } from "@/lib/ensure-profile";
import type { QuotaStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await ensureUserProfile(user);
  const { data: quotaData, error: quotaError } = await supabase.rpc(
    "check_daily_post_quota",
    { p_user_id: user.id }
  );

  if (!profile || quotaError || !quotaData) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto max-w-[680px] px-4 py-6">
          <h1 className="mb-4 border-b border-neutral-300 pb-2 text-base font-semibold uppercase tracking-widest">
            Subir foto del dia
          </h1>
          <div className="border border-red-700 bg-red-50 p-4 text-xs text-red-800">
            No se pudo consultar tu cuota diaria en Supabase (
            {quotaError?.message || "perfil no disponible"}). Verifica que las
            migraciones de <code>supabase/migrations/</code> esten ejecutadas en
            tu proyecto Supabase.
          </div>
        </main>
      </>
    );
  }

  const quota = quotaData as QuotaStatus;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[680px] px-4 py-6">
        <h1 className="mb-4 border-b border-neutral-300 pb-2 text-base font-semibold uppercase tracking-widest">
          Subir foto del dia
        </h1>
        <UploadForm
          username={profile?.username ?? ""}
          initialQuota={quota}
        />
      </main>
    </>
  );
}
