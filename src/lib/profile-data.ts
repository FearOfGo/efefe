import { createClient } from "@/lib/supabase/server";
import type {
  CommentWithAuthor,
  FavoriteTarget,
  Post,
  UserProfile,
} from "./types";

export async function loadProfilePageData(username: string, postId?: string) {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (!profile) {
    return null;
  }

  let currentPost: Post | null = null;
  if (postId) {
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("id", postId)
      .eq("user_id", profile.id)
      .maybeSingle();
    currentPost = data;
  } else {
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    currentPost = data;
  }

  let prevPostId: string | null = null;
  let nextPostId: string | null = null;

  if (currentPost) {
    const [{ data: prevRow }, { data: nextRow }] = await Promise.all([
      supabase
        .from("posts")
        .select("id")
        .eq("user_id", profile.id)
        .lt("created_at", currentPost.created_at)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("posts")
        .select("id")
        .eq("user_id", profile.id)
        .gt("created_at", currentPost.created_at)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);
    prevPostId = prevRow?.id ?? null;
    nextPostId = nextRow?.id ?? null;
  }

  const [{ data: recentThumbs }, { data: comments }, { data: favRows }] =
    await Promise.all([
      supabase
        .from("posts")
        .select("id, image_thumb_url, title, created_at")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(8),
      currentPost
        ? supabase
            .from("comments")
            .select(
              "id, post_id, author_id, content, created_at, users!inner(id, username, display_title, is_gold)"
            )
            .eq("post_id", currentPost.id)
            .order("created_at", { ascending: true })
        : Promise.resolve({ data: [] }),
      supabase
        .from("favorites")
        .select(
          "follower_id, target_id, is_top_ff, created_at, target:users!favorites_target_id_fkey(id, username, display_title, avatar_url, is_gold, city, country)"
        )
        .eq("follower_id", profile.id)
        .order("is_top_ff", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

  let isFollowing = false;
  if (authUser && authUser.id !== profile.id) {
    const { data: followRow } = await supabase
      .from("favorites")
      .select("follower_id")
      .eq("follower_id", authUser.id)
      .eq("target_id", profile.id)
      .maybeSingle();
    isFollowing = Boolean(followRow);
  }

  const normalizedComments: CommentWithAuthor[] = (comments ?? []).map((c) => ({
    ...c,
    users: Array.isArray(c.users) ? c.users[0] : c.users,
  }));

  const favTargetIds = (favRows ?? []).map((f) => f.target_id);
  const latestPostByUser = new Map<
    string,
    { image_thumb_url: string; created_at: string }
  >();

  if (favTargetIds.length > 0) {
    const { data: favPosts } = await supabase
      .from("posts")
      .select("user_id, image_thumb_url, created_at")
      .in("user_id", favTargetIds)
      .order("created_at", { ascending: false });

    for (const p of favPosts ?? []) {
      if (!latestPostByUser.has(p.user_id)) {
        latestPostByUser.set(p.user_id, {
          image_thumb_url: p.image_thumb_url,
          created_at: p.created_at,
        });
      }
    }
  }

  const normalizedFavorites: FavoriteTarget[] = (favRows ?? []).map((f) => {
    const target = Array.isArray(f.target) ? f.target[0] : f.target;
    const latest = latestPostByUser.get(f.target_id);
    return {
      ...f,
      target,
      latest_post_thumb_url: latest?.image_thumb_url ?? null,
      latest_post_created_at: latest?.created_at ?? null,
    };
  });

  return {
    profile: profile as UserProfile,
    currentPost,
    prevPostId,
    nextPostId,
    recentThumbs: recentThumbs ?? [],
    comments: normalizedComments,
    favorites: normalizedFavorites,
    isFollowing,
    currentUserId: authUser?.id ?? null,
  };
}
