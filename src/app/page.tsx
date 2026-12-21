import Link from "next/link";
import { HeroCamera } from "@/components/HeroCamera";
import { EmptyShot, PhotoCard } from "@/components/PhotoCard";
import { SignatureMeter } from "@/components/SignatureMeter";
import { SiteHeader } from "@/components/SiteHeader";
import { stampDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface HomeAuthor {
  username: string;
  is_gold: boolean;
  timezone: string | null;
}

interface HomePost {
  id: string;
  image_display_url: string;
  title: string;
  created_at: string;
  users: HomeAuthor | HomeAuthor[];
}

const RULES = [
  {
    title: "Una foto por jornada",
    text: "Eliges la mejor del día. A medianoche se abre el siguiente cupo.",
  },
  {
    title: "Veinte firmas y se llena",
    text: "Tu libro de visitas tiene veinte lugares por foto. Hay que llegar a tiempo.",
  },
  {
    title: "Tus F/F primero",
    text: "En Recientes solo ves a tus amigos y favoritos, en orden de llegada.",
  },
];

export default async function HomePage() {
  const hasSupabaseEnv =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  let signedIn = false;
  let recentPosts: HomePost[] = [];

  if (hasSupabaseEnv) {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    signedIn = Boolean(authData.user);

    const { data: postsData } = await supabase
      .from("posts")
      .select(
        "id, image_display_url, title, created_at, users!inner(username, is_gold, timezone)"
      )
      .order("created_at", { ascending: false })
      .limit(18);
    recentPosts = postsData ?? [];
  }

  const posts = recentPosts.map((post) => ({
    ...post,
    author: Array.isArray(post.users) ? post.users[0] : post.users,
  }));

  const shots = posts.slice(0, 8).map((post) => ({
    id: post.id,
    src: post.image_display_url,
    alt: post.title || `Foto de ${post.author.username}`,
    username: post.author.username,
    stamp: stampDate(post.created_at, post.author.timezone),
  }));

  return (
    <>
      <SiteHeader />
      <main className="page-in">
        <section className="dark-zone">
          <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-10 sm:py-14 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:py-16">
            <div>
              <h1 className="display rise text-[clamp(2.75rem,8vw,5.25rem)] leading-[0.92]">
                Una foto al día.
              </h1>
              <p
                className="rise mt-6 max-w-[38ch] text-lg leading-relaxed sm:text-xl"
                style={{ "--i": 2 } as React.CSSProperties}
              >
                Sin algoritmos ni me gusta. Subes una foto, tus amigos firman tu
                libro de visitas y mañana es otro día.
              </p>
              <div
                className="rise mt-8 flex flex-wrap gap-3"
                style={{ "--i": 4 } as React.CSSProperties}
              >
                {signedIn ? (
                  <>
                    <Link href="/upload" className="btn btn-ink">
                      Subir la foto de hoy
                    </Link>
                    <Link href="/recientes" className="btn btn-line">
                      Ver recientes
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/register" className="btn btn-ink">
                      Crear cuenta
                    </Link>
                    <Link href="/explorar" className="btn btn-line">
                      Explorar fotos
                    </Link>
                  </>
                )}
              </div>
            </div>
            <HeroCamera shots={shots} />
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-4 py-12 sm:py-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="display text-2xl sm:text-3xl">Últimas fotos</h2>
            <Link href="/explorar" className="link">
              Explorar perfiles
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6">
            {posts.map((post, i) => (
              <PhotoCard
                key={post.id}
                href={`/${post.author.username}/post/${post.id}`}
                src={post.image_display_url}
                alt={post.title || `Foto de ${post.author.username}`}
                createdAt={post.created_at}
                timeZone={post.author.timezone}
                username={post.author.username}
                isGold={post.author.is_gold}
                index={i}
                sizes="(min-width: 1024px) 190px, (min-width: 640px) 33vw, 50vw"
              />
            ))}
            {posts.length < 18 && (
              <EmptyShot
                href={signedIn ? "/upload" : "/register"}
                label="Aquí va la tuya"
                index={posts.length}
              />
            )}
          </div>
        </section>

        {!signedIn && (
          <section className="dark-zone">
            <div className="mx-auto max-w-[1200px] px-4 py-12 sm:py-16">
              <h2 className="display text-2xl sm:text-3xl">Cómo funciona</h2>
              <div
                className="mt-6 max-w-xl"
              >
                <SignatureMeter count={13} />
                <p className="mt-2 text-sm text-[#c4c4c4]">
                  Así se ve un libro con 13 de 20 firmas.
                </p>
              </div>
              <dl className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
                {RULES.map((rule) => (
                  <div key={rule.title}>
                    <dt className="text-lg font-bold">{rule.title}</dt>
                    <dd className="mt-1.5 max-w-[42ch] text-[#c4c4c4]">
                      {rule.text}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
