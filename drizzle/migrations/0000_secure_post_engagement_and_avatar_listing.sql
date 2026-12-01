REVOKE UPDATE (like_count, comment_count) ON public.posts FROM PUBLIC, anon, authenticated;
REVOKE UPDATE ON public.posts FROM PUBLIC, anon, authenticated;
GRANT UPDATE (content, tags) ON public.posts TO authenticated;

CREATE OR REPLACE FUNCTION public.set_post_counters_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.like_count := 0;
  NEW.comment_count := 0;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.adjust_post_engagement_counter()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_post_id uuid;
  counter_delta integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    target_post_id := NEW.post_id;
    counter_delta := 1;
  ELSE
    target_post_id := OLD.post_id;
    counter_delta := -1;
  END IF;

  IF TG_TABLE_NAME = 'post_likes' THEN
    UPDATE public.posts
    SET like_count = GREATEST(COALESCE(like_count, 0) + counter_delta, 0)
    WHERE id = target_post_id;
  ELSE
    UPDATE public.posts
    SET comment_count = GREATEST(COALESCE(comment_count, 0) + counter_delta, 0)
    WHERE id = target_post_id;
  END IF;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.refresh_post_counters_from_engagement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.posts AS p
  SET
    like_count = (SELECT count(DISTINCT l.user_id)::integer FROM public.post_likes AS l WHERE l.post_id = p.id),
    comment_count = (SELECT count(*)::integer FROM public.post_comments AS c WHERE c.post_id = p.id)
  WHERE p.id = NEW.id;

  RETURN NULL;
END;
$$;

UPDATE public.posts AS p
SET
  like_count = (SELECT count(DISTINCT l.user_id)::integer FROM public.post_likes AS l WHERE l.post_id = p.id),
  comment_count = (SELECT count(*)::integer FROM public.post_comments AS c WHERE c.post_id = p.id)
WHERE p.like_count IS DISTINCT FROM (SELECT count(DISTINCT l.user_id)::integer FROM public.post_likes AS l WHERE l.post_id = p.id)
   OR p.comment_count IS DISTINCT FROM (SELECT count(*)::integer FROM public.post_comments AS c WHERE c.post_id = p.id);

CREATE TRIGGER set_post_counters_on_insert
BEFORE INSERT ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.set_post_counters_on_insert();

CREATE TRIGGER adjust_post_likes_counter
AFTER INSERT OR DELETE ON public.post_likes
FOR EACH ROW EXECUTE FUNCTION public.adjust_post_engagement_counter();

CREATE TRIGGER adjust_post_comments_counter
AFTER INSERT OR DELETE ON public.post_comments
FOR EACH ROW EXECUTE FUNCTION public.adjust_post_engagement_counter();

CREATE TRIGGER refresh_post_counters_after_engagement
AFTER INSERT OR UPDATE OR DELETE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.refresh_post_counters_from_engagement();

REVOKE ALL ON FUNCTION public.set_post_counters_on_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_post_engagement_counter() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refresh_post_counters_from_engagement() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Avatars are publicly accessible" ON storage.objects;
CREATE POLICY "Avatars are publicly accessible"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND auth.uid()::text = (storage.foldername(name))[1]
);