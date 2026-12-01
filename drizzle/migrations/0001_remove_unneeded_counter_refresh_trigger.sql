DROP TRIGGER IF EXISTS refresh_post_counters_after_engagement ON public.posts;
DROP FUNCTION IF EXISTS public.refresh_post_counters_from_engagement();