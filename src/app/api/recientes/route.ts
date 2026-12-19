import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 12;

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");

  const { data: favs, error: favError } = await supabase
    .from("favorites")
    .select("target_id")
    .eq("follower_id", user.id);

  if (favError) {
    return NextResponse.json(
      { error: "Error al consultar favoritos." },
      { status: 500 }
    );
  }

  const targetIds = (favs ?? []).map((f) => f.target_id);
  if (targetIds.length === 0) {
    return NextResponse.json({ posts: [], nextCursor: null });
  }

  let query = supabase
    .from("posts")
    .select(
      "id, user_id, image_display_url, image_thumb_url, title, caption, comment_count, allow_comments, created_at, users!inner(id, username, display_title, avatar_url, is_gold)"
    )
    .in("user_id", targetIds)
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE + 1);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data: rows, error: postsError } = await query;

  if (postsError) {
    return NextResponse.json(
      { error: "Error al cargar publicaciones recientes." },
      { status: 500 }
    );
  }

  const items = rows ?? [];
  const hasMore = items.length > PAGE_SIZE;
  const posts = hasMore ? items.slice(0, PAGE_SIZE) : items;
  const nextCursor = hasMore ? posts[posts.length - 1].created_at : null;

  return NextResponse.json({ posts, nextCursor });
}
