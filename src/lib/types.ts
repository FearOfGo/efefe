export interface ThemeConfig {
  bg: string;
  box: string;
  text: string;
  link: string;
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  bg: "#ffffff",
  box: "#f4f4f4",
  text: "#111111",
  link: "#0066cc",
};

export interface UserProfile {
  id: string;
  username: string;
  email?: string;
  display_title: string;
  bio: string;
  avatar_url: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  header_banner_url?: string | null;
  is_gold: boolean;
  timezone: string;
  theme_config: ThemeConfig;
  default_allow_comments?: boolean;
  guestbook_privacy?: "ALL" | "FF_ONLY";
  created_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  image_display_url: string;
  image_thumb_url: string;
  title: string;
  caption: string;
  comment_count: number;
  allow_comments: boolean;
  created_at: string;
}

export interface PostWithAuthor extends Post {
  users: Pick<UserProfile, "id" | "username" | "display_title" | "avatar_url" | "is_gold">;
}

export interface CommentWithAuthor {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  users: Pick<UserProfile, "id" | "username" | "display_title" | "is_gold">;
}

export interface FavoriteTarget {
  follower_id: string;
  target_id: string;
  is_top_ff: boolean;
  created_at: string;
  target: Pick<
    UserProfile,
    "id" | "username" | "display_title" | "avatar_url" | "is_gold" | "city" | "country"
  >;
  latest_post_thumb_url?: string | null;
  latest_post_created_at?: string | null;
}

export interface QuotaStatus {
  allowed: boolean;
  used: number;
  limit: number;
  is_gold: boolean;
  timezone: string;
  reset_at: string;
}

/** true si el usuario GOLD cambió los colores que trae la cuenta por defecto. */
export function hasCustomTheme(theme: ThemeConfig | null | undefined): boolean {
  if (!theme) return false;
  return (Object.keys(DEFAULT_THEME_CONFIG) as (keyof ThemeConfig)[]).some(
    (key) =>
      (theme[key] ?? DEFAULT_THEME_CONFIG[key]).toLowerCase() !==
      DEFAULT_THEME_CONFIG[key]
  );
}
