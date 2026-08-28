
-- Drop the circular SELECT policy and replace with one that also allows creator/member
DROP POLICY IF EXISTS "family_member_select_family" ON public.families;

-- New policy: allow select if you are a member OR you are the creator
-- (creator needs to see the family right after creation, before join completes)
CREATE POLICY "family_member_or_creator_select" ON public.families
  FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR is_family_member(auth.uid(), id)
  );

-- ── Atomic create-family-and-join function ────────────────
-- Runs as SECURITY DEFINER so it bypasses RLS for the insert+join atomically
-- Returns the new family row
CREATE OR REPLACE FUNCTION public.create_family_and_join(
  p_name        text,
  p_description text DEFAULT NULL,
  p_photo_url   text DEFAULT NULL,
  p_location    text DEFAULT NULL,
  p_founder_name text DEFAULT NULL
)
RETURNS public.families
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family  public.families;
BEGIN
  -- Create the family
  INSERT INTO public.families (name, description, photo_url, location, founder_name, created_by)
  VALUES (p_name, p_description, p_photo_url, p_location, p_founder_name, v_user_id)
  RETURNING * INTO v_family;

  -- Immediately join as admin — atomic, no RLS gap
  INSERT INTO public.family_members_auth (family_id, user_id, role)
  VALUES (v_family.id, v_user_id, 'admin')
  ON CONFLICT (family_id, user_id) DO NOTHING;

  RETURN v_family;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.create_family_and_join(text, text, text, text, text) TO authenticated;
