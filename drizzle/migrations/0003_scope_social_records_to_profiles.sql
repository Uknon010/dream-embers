DROP POLICY IF EXISTS "Posts are viewable by authenticated users" ON public.posts;
CREATE POLICY "Posts are viewable by authenticated users"
  ON public.posts FOR SELECT TO authenticated
  USING (
    (select auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles AS profile_row
      WHERE profile_row.user_id = posts.user_id
    )
  );

DROP POLICY IF EXISTS "Follows are viewable by authenticated users" ON public.user_follows;
CREATE POLICY "Follows are viewable by authenticated users"
  ON public.user_follows FOR SELECT TO authenticated
  USING (
    (select auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles AS follower_profile
      WHERE follower_profile.user_id = user_follows.follower_id
    )
    AND EXISTS (
      SELECT 1 FROM public.profiles AS followed_profile
      WHERE followed_profile.user_id = user_follows.following_id
    )
  );

DROP POLICY IF EXISTS "Skills are viewable by authenticated users" ON public.user_skills;
CREATE POLICY "Skills are viewable by authenticated users"
  ON public.user_skills FOR SELECT TO authenticated
  USING (
    (select auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles AS profile_row
      WHERE profile_row.user_id = user_skills.user_id
    )
  );