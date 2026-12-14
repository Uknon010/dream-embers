-- =============================================
-- Seed 'after-hours' room + persistent safety tables
-- (user_blocks & safety_reports) with strict RLS
-- =============================================

-- 1. Ensure 'after-hours' exists in public.rooms so RLS message reads work
INSERT INTO public.rooms (slug, name, description, icon, color)
VALUES (
  'after-hours',
  'After Hours',
  'Unwind after school or work: small wins, low energy, and nothing that needs a deep take.',
  'Sunset',
  '#9b8868'
)
ON CONFLICT (slug) DO NOTHING;

-- 2. Cross-device user blocks table
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  blocker_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT user_blocks_no_self_block CHECK (blocker_id <> blocked_id),
  CONSTRAINT user_blocks_unique_pair UNIQUE (blocker_id, blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker_id
  ON public.user_blocks (blocker_id, created_at DESC);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own blocks" ON public.user_blocks;
CREATE POLICY "Users can view their own blocks"
  ON public.user_blocks FOR SELECT TO authenticated
  USING ((select auth.uid()) = blocker_id);

DROP POLICY IF EXISTS "Users can block other users" ON public.user_blocks;
CREATE POLICY "Users can block other users"
  ON public.user_blocks FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = blocker_id
    AND blocker_id <> blocked_id
  );

DROP POLICY IF EXISTS "Users can unblock users they blocked" ON public.user_blocks;
CREATE POLICY "Users can unblock users they blocked"
  ON public.user_blocks FOR DELETE TO authenticated
  USING ((select auth.uid()) = blocker_id);

-- 3. Persistent safety / abuse reports table
CREATE TABLE IF NOT EXISTS public.safety_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('message', 'post', 'user', 'dm')),
  target_id TEXT NOT NULL CHECK (char_length(trim(target_id)) BETWEEN 1 AND 128),
  target_username TEXT CHECK (target_username IS NULL OR char_length(target_username) <= 64),
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) BETWEEN 1 AND 500),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_safety_reports_status_created
  ON public.safety_reports (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_safety_reports_reporter_created
  ON public.safety_reports (reporter_id, created_at DESC);

ALTER TABLE public.safety_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can submit safety reports" ON public.safety_reports;
CREATE POLICY "Users can submit safety reports"
  ON public.safety_reports FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = reporter_id
    AND status = 'open'
  );

DROP POLICY IF EXISTS "Users can view their own submitted reports" ON public.safety_reports;
CREATE POLICY "Users can view their own submitted reports"
  ON public.safety_reports FOR SELECT TO authenticated
  USING ((select auth.uid()) = reporter_id);
