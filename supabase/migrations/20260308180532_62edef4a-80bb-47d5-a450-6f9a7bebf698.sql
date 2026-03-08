-- Fix: Drop restrictive INSERT/SELECT policies on direct_messages and re-create as permissive

DROP POLICY IF EXISTS "Users can send DMs" ON public.direct_messages;
DROP POLICY IF EXISTS "Users can view their own DMs" ON public.direct_messages;
DROP POLICY IF EXISTS "Users can update read status on their DMs" ON public.direct_messages;

CREATE POLICY "Users can send DMs"
  ON public.direct_messages
  FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can view their own DMs"
  ON public.direct_messages
  FOR SELECT
  USING ((auth.uid() = sender_id) OR (auth.uid() = receiver_id));

CREATE POLICY "Users can update read status on their DMs"
  ON public.direct_messages
  FOR UPDATE
  USING (auth.uid() = receiver_id);

-- Also add a trigger for update_updated_at if missing on profiles
CREATE OR REPLACE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
