DROP POLICY IF EXISTS "Users can update their own skills" ON public.user_skills;
REVOKE UPDATE ON TABLE public.user_skills FROM authenticated;
DROP POLICY IF EXISTS "Users can insert their own skills" ON public.user_skills;
CREATE POLICY "Users can insert initial skills"
  ON public.user_skills FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND level = 1
    AND xp = 0
  );