import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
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
    .select("id, username, display_title")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  const { data: posts } = await supabase
    .from("posts")
    .select("id, image_thumb_url, title, created_at")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  const grouped = new Map<string, typeof posts>();
  for (const post of posts ?? []) {
    const date = new Date(post.created_at);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
    const list = grouped.get(key) ?? [];
    list.push(post);
    grouped.set(key, list);
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1040px] px-4 py-6">
        <div className="mb-6 flex items-center justify-between border-b border-neutral-300 pb-3">
          <div>
            <h1 className="text-base font-semibold">
              Archivo de /{profile.username}
            </h1>
            <p className="text-xs text-neutral-500">
              {posts?.length ?? 0} publicaciones totales
            </p>
          </div>
          <Link
            href={`/${profile.username}`}
            className="border border-neutral-900 px-3 py-1.5 text-xs uppercase tracking-wider hover:bg-neutral-900 hover:text-white"
          >
            Volver al perfil
          </Link>
        </div>

        {grouped.size === 0 ? (
          <p className="border border-neutral-300 p-8 text-center text-xs text-neutral-500">
            No hay publicaciones en el archivo.
          </p>
        ) : (
          <div className="space-y-8">
            {Array.from(grouped.entries()).map(([monthKey, monthPosts]) => (
              <section key={monthKey}>
                <h2 className="mb-3 border-b border-neutral-300 pb-1 font-mono text-xs font-semibold uppercase tracking-widest">
                  {monthKey} ({monthPosts?.length ?? 0})
                </h2>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {monthPosts?.map((post) => (
                    <Link
                      key={post.id}
                      href={`/${profile.username}/post/${post.id}`}
                      className="block border border-neutral-300 hover:border-neutral-900"
                    >
                      <img
                        src={post.image_thumb_url}
                        alt={post.title || monthKey}
                        className="aspect-square w-full object-cover"
                        loading="lazy"
                      />
                    </Link>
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
