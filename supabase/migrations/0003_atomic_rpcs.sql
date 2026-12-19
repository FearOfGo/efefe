-- EfeEfe: Atomic SECURITY DEFINER RPC Functions

-- 1. check_daily_post_quota
-- Evaluates daily post count in the user's configured timezone.
-- Standard: 1 post/day. Gold: 6 posts/day.
CREATE OR REPLACE FUNCTION public.check_daily_post_quota(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_timezone VARCHAR(50);
  v_is_gold BOOLEAN;
  v_used INT;
  v_limit INT;
  v_local_today DATE;
  v_reset_at TIMESTAMPTZ;
BEGIN
  SELECT timezone, is_gold
    INTO v_timezone, v_is_gold
    FROM public.users
    WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  v_timezone := COALESCE(NULLIF(v_timezone, ''), 'America/Santiago');
  v_limit := CASE WHEN v_is_gold THEN 6 ELSE 1 END;
  v_local_today := (NOW() AT TIME ZONE v_timezone)::date;

  SELECT COUNT(*)::INT
    INTO v_used
    FROM public.posts
    WHERE user_id = p_user_id
      AND (created_at AT TIME ZONE v_timezone)::date = v_local_today;

  v_reset_at := ((v_local_today + INTERVAL '1 day')::timestamp AT TIME ZONE v_timezone);

  RETURN jsonb_build_object(
    'allowed', v_used < v_limit,
    'used', v_used,
    'limit', v_limit,
    'is_gold', v_is_gold,
    'timezone', v_timezone,
    'reset_at', v_reset_at
  );
END;
$$;

-- 2. add_guestbook_comment
-- Atomically verifies blocks, locks post row, enforces 20-comment cap for standard users,
-- inserts comment, and creates notification.
CREATE OR REPLACE FUNCTION public.add_guestbook_comment(
  p_post_id UUID,
  p_author_id UUID,
  p_content VARCHAR(1000)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_owner_id UUID;
  v_comment_id UUID;
  v_new_count INT;
  v_trimmed TEXT;
BEGIN
  v_trimmed := btrim(p_content);
  IF v_trimmed IS NULL OR char_length(v_trimmed) = 0 THEN
    RAISE EXCEPTION 'EMPTY_COMMENT';
  END IF;

  IF char_length(v_trimmed) > 1000 THEN
    RAISE EXCEPTION 'COMMENT_TOO_LONG';
  END IF;

  SELECT p.user_id
    INTO v_post_owner_id
    FROM public.posts p
    WHERE p.id = p_post_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'POST_NOT_FOUND';
  END IF;

  -- Check if post owner blocked the author
  IF EXISTS (
    SELECT 1 FROM public.blocks b
    WHERE b.blocker_id = v_post_owner_id AND b.blocked_id = p_author_id
  ) THEN
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  -- Atomic row-level lock & increment with 20-comment cap for non-Gold post owners
  UPDATE public.posts p
    SET comment_count = p.comment_count + 1
    FROM public.users u
    WHERE p.id = p_post_id
      AND u.id = p.user_id
      AND p.allow_comments = TRUE
      AND (u.is_gold = TRUE OR p.comment_count < 20)
    RETURNING p.comment_count INTO v_new_count;

  IF NOT FOUND THEN
    -- Distinguish between disabled comments and full guestbook
    IF EXISTS (SELECT 1 FROM public.posts WHERE id = p_post_id AND allow_comments = FALSE) THEN
      RAISE EXCEPTION 'COMMENTS_DISABLED';
    ELSE
      RAISE EXCEPTION 'GUESTBOOK_FULL';
    END IF;
  END IF;

  INSERT INTO public.comments (post_id, author_id, content)
  VALUES (p_post_id, p_author_id, v_trimmed)
  RETURNING id INTO v_comment_id;

  IF v_post_owner_id <> p_author_id THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, post_id)
    VALUES (v_post_owner_id, p_author_id, 'COMMENT', p_post_id);
  END IF;

  RETURN jsonb_build_object(
    'id', v_comment_id,
    'post_id', p_post_id,
    'author_id', p_author_id,
    'comment_count', v_new_count
  );
END;
$$;

-- 3. delete_guestbook_comment
-- Atomically deletes a comment (by post owner or comment author) and decrements comment_count.
CREATE OR REPLACE FUNCTION public.delete_guestbook_comment(
  p_comment_id UUID,
  p_requester_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_id UUID;
  v_author_id UUID;
  v_post_owner_id UUID;
  v_new_count INT;
BEGIN
  SELECT c.post_id, c.author_id, p.user_id
    INTO v_post_id, v_author_id, v_post_owner_id
    FROM public.comments c
    JOIN public.posts p ON p.id = c.post_id
    WHERE c.id = p_comment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'COMMENT_NOT_FOUND';
  END IF;

  IF p_requester_id <> v_author_id AND p_requester_id <> v_post_owner_id THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  DELETE FROM public.comments WHERE id = p_comment_id;

  UPDATE public.posts
    SET comment_count = GREATEST(0, comment_count - 1)
    WHERE id = v_post_id
    RETURNING comment_count INTO v_new_count;

  RETURN jsonb_build_object(
    'deleted_id', p_comment_id,
    'post_id', v_post_id,
    'comment_count', v_new_count
  );
END;
$$;
