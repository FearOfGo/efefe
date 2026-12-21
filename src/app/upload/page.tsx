import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { PageHead } from "@/components/PageHead";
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
        <main className="page-in mx-auto max-w-[1040px] px-4 py-8 sm:py-12">
          <PageHead title="La foto de hoy" />
          <div role="alert" className="notice notice-error">
            No se pudo consultar tu cuota diaria en Supabase (
            {quotaError?.message || "perfil no disponible"}). Verifica que las
            migraciones de <code>supabase/migrations/</code> estén ejecutadas en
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
      <main className="page-in mx-auto max-w-[1040px] px-4 py-8 sm:py-12">
        <PageHead title="La foto de hoy" />
        <UploadForm
          username={profile?.username ?? ""}
          initialQuota={quota}
        />
      </main>
    </>
  );
}
