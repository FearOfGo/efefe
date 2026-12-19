-- EfeEfe: Initial Database Schema
-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users table (mirrors auth.users id)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR(30) UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  display_title VARCHAR(100) NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  is_gold BOOLEAN NOT NULL DEFAULT FALSE,
  timezone VARCHAR(50) NOT NULL DEFAULT 'America/Santiago',
  theme_config JSONB NOT NULL DEFAULT '{"bg": "#ffffff", "box": "#f4f4f4", "text": "#111111", "link": "#0066cc"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT username_format_chk CHECK (username ~ '^[a-z0-9_]{3,30}$')
);

CREATE INDEX IF NOT EXISTS idx_users_username ON public.users (username);

-- 2. Posts table
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  image_display_url TEXT NOT NULL,
  image_thumb_url TEXT NOT NULL,
  title VARCHAR(120) NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  comment_count INT NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
  allow_comments BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_user_created ON public.posts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_created_desc ON public.posts (created_at DESC);

-- 3. Comments table (Guestbook)
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content VARCHAR(1000) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_post_created ON public.comments (post_id, created_at ASC);

-- 4. Favorites table (Unidirectional F/F)
CREATE TABLE IF NOT EXISTS public.favorites (
  follower_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  is_top_ff BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, target_id),
  CONSTRAINT favorites_no_self_follow CHECK (follower_id <> target_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_follower ON public.favorites (follower_id, is_top_ff DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_favorites_target ON public.favorites (target_id);

-- 5. Blocks table
CREATE TABLE IF NOT EXISTS public.blocks (
  blocker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT blocks_no_self_block CHECK (blocker_id <> blocked_id)
);

-- 6. Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK (type IN ('COMMENT', 'NEW_FF', 'NEW_POST')),
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications (recipient_id, is_read, created_at DESC);
