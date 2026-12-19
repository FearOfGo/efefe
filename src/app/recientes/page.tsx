import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { RecientesFeed } from "@/components/RecientesFeed";
import { createClient } from "@/lib/supabase/server";
import type { PostWithAuthor } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

export default async function RecientesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: favs } = await supabase
    .from("favorites")
    .select("target_id")
    .eq("follower_id", user.id);

  const targetIds = (favs ?? []).map((f) => f.target_id);
  let initialPosts: PostWithAuthor[] = [];
  let initialCursor: string | null = null;

  if (targetIds.length > 0) {
    const { data: rows } = await supabase
      .from("posts")
      .select(
        "id, user_id, image_display_url, image_thumb_url, title, caption, comment_count, allow_comments, created_at, users!inner(id, username, display_title, avatar_url, is_gold)"
      )
      .in("user_id", targetIds)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE + 1);

    const items = rows ?? [];
    const hasMore = items.length > PAGE_SIZE;
    const sliced = hasMore ? items.slice(0, PAGE_SIZE) : items;
    initialPosts = sliced.map((p) => ({
      ...p,
      users: Array.isArray(p.users) ? p.users[0] : p.users,
    }));
    initialCursor = hasMore
      ? initialPosts[initialPosts.length - 1].created_at
      : null;
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[680px] px-4 py-6">
        <h1 className="mb-4 border-b border-neutral-300 pb-2 text-base font-semibold uppercase tracking-widest">
          Recientes (F/F)
        </h1>
        <RecientesFeed
          initialPosts={initialPosts}
          initialCursor={initialCursor}
        />
      </main>
    </>
  );
}
