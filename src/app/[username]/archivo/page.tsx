import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { MonthCalendar } from "@/components/MonthCalendar";
import { EmptyState, PageHead } from "@/components/PageHead";
import { PhotoCard } from "@/components/PhotoCard";
import { SiteHeader } from "@/components/SiteHeader";
import { dateParts, monthName } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ username: string }>;
}

export default async function UserArchivePage({ params }: PageProps) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("users")
    .select("id, username, display_title, timezone")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  const { data: posts } = await supabase
    .from("posts")
    .select("id, image_display_url, title, created_at")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  const allPosts = (posts ?? []).map((post) => ({
    ...post,
    date: dateParts(post.created_at, profile.timezone),
  }));

  const months: {
    key: string;
    year: number;
    month: number;
    posts: typeof allPosts;
  }[] = [];
  for (const post of allPosts) {
    const { year, month } = post.date;
    const key = `${year}-${month}`;
    const last = months[months.length - 1];
    if (last?.key === key) last.posts.push(post);
    else months.push({ key, year, month, posts: [post] });
  }

  return (
    <>
      <SiteHeader />
      <main className="page-in mx-auto max-w-[1200px] px-4 py-8 sm:py-12">
        <PageHead
          title={`Archivo de ${profile.username}`}
          action={
            <Link href={`/${profile.username}`} className="btn btn-line">
              <Icon name="left" />
              Volver al perfil
            </Link>
          }
        >
          {allPosts.length === 1
            ? "1 foto publicada"
            : `${allPosts.length} fotos publicadas`}
        </PageHead>

        {months.length === 0 ? (
          <EmptyState title="Archivo vacío">
            {profile.username} todavía no publica ninguna foto.
          </EmptyState>
        ) : (
          <div className="space-y-14">
            {months.map((m) => (
              <section
                key={m.key}
                className="grid gap-6 border-t-2 border-body pt-5 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10"
              >
                <div className="max-w-[260px] self-start md:sticky md:top-24">
                  <h2 className="display text-xl">
                    {monthName(m.month)} {m.year}
                  </h2>
                  <MonthCalendar
                    year={m.year}
                    month={m.month}
                    posts={m.posts.map((p) => ({
                      day: p.date.day,
                      href: `/${profile.username}/post/${p.id}`,
                    }))}
                  />
                </div>
                <div className="grid grid-cols-2 content-start gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {m.posts.map((post, i) => (
                    <PhotoCard
                      key={post.id}
                      href={`/${profile.username}/post/${post.id}`}
                      src={post.image_display_url}
                      alt={post.title || "Foto sin título"}
                      createdAt={post.created_at}
                      timeZone={profile.timezone}
                      index={i}
                      sizes="(min-width: 1024px) 220px, (min-width: 640px) 33vw, 50vw"
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
