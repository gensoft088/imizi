-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members_auth ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_child_relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marriages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photo_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.important_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "users_view_own_profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "users_update_own_profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (role IS NOT DISTINCT FROM get_user_role(auth.uid()));
CREATE POLICY "admin_full_profiles" ON public.profiles FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin'::public.user_role);

-- FAMILIES
CREATE POLICY "family_member_select_family" ON public.families FOR SELECT TO authenticated USING (is_family_member(auth.uid(), id));
CREATE POLICY "family_admin_update_family" ON public.families FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), id));
CREATE POLICY "authenticated_create_family" ON public.families FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "family_admin_delete_family" ON public.families FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), id));

-- FAMILY_MEMBERS_AUTH
CREATE POLICY "member_view_same_family" ON public.family_members_auth FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "authenticated_join_family" ON public.family_members_auth FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "family_admin_manage_members" ON public.family_members_auth FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "family_admin_remove_members" ON public.family_members_auth FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id) OR user_id = auth.uid());

-- FAMILY_BRANCHES
CREATE POLICY "member_view_branches" ON public.family_branches FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "admin_insert_branch" ON public.family_branches FOR INSERT TO authenticated WITH CHECK (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_update_branch" ON public.family_branches FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_delete_branch" ON public.family_branches FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id));

-- FAMILY_PERSONS
CREATE POLICY "member_view_persons" ON public.family_persons FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "admin_insert_person" ON public.family_persons FOR INSERT TO authenticated WITH CHECK (is_family_admin(auth.uid(), family_id) AND created_by = auth.uid());
CREATE POLICY "admin_update_person" ON public.family_persons FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_delete_person" ON public.family_persons FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id));

-- PARENT_CHILD_RELATIONS
CREATE POLICY "member_view_relations" ON public.parent_child_relations FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "admin_insert_relation" ON public.parent_child_relations FOR INSERT TO authenticated WITH CHECK (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_update_relation" ON public.parent_child_relations FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_delete_relation" ON public.parent_child_relations FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id));

-- MARRIAGES
CREATE POLICY "member_view_marriages" ON public.marriages FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "admin_insert_marriage" ON public.marriages FOR INSERT TO authenticated WITH CHECK (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_update_marriage" ON public.marriages FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_delete_marriage" ON public.marriages FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id));

-- GALLERY_PHOTOS
CREATE POLICY "member_view_gallery" ON public.gallery_photos FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "member_insert_photo" ON public.gallery_photos FOR INSERT TO authenticated WITH CHECK (is_family_member(auth.uid(), family_id) AND uploaded_by = auth.uid());
CREATE POLICY "admin_update_photo" ON public.gallery_photos FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_delete_photo" ON public.gallery_photos FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id) OR uploaded_by = auth.uid());

-- PHOTO_TAGS
CREATE POLICY "member_view_tags" ON public.photo_tags FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = photo_id AND is_family_member(auth.uid(), gp.family_id))
);
CREATE POLICY "member_insert_tag" ON public.photo_tags FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = photo_id AND is_family_member(auth.uid(), gp.family_id))
);
CREATE POLICY "member_delete_tag" ON public.photo_tags FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = photo_id AND is_family_member(auth.uid(), gp.family_id))
);

-- IMPORTANT_DATES
CREATE POLICY "member_view_dates" ON public.important_dates FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "admin_insert_date" ON public.important_dates FOR INSERT TO authenticated WITH CHECK (is_family_admin(auth.uid(), family_id) AND created_by = auth.uid());
CREATE POLICY "admin_update_date" ON public.important_dates FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_delete_date" ON public.important_dates FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id));

-- INVITATIONS
CREATE POLICY "admin_view_invitations" ON public.invitations FOR SELECT TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_insert_invitation" ON public.invitations FOR INSERT TO authenticated WITH CHECK (is_family_admin(auth.uid(), family_id) AND invited_by = auth.uid());
CREATE POLICY "admin_update_invitation" ON public.invitations FOR UPDATE TO authenticated USING (is_family_admin(auth.uid(), family_id));
CREATE POLICY "admin_delete_invitation" ON public.invitations FOR DELETE TO authenticated USING (is_family_admin(auth.uid(), family_id));
-- Allow anyone authenticated to view invitations by token (for acceptance)
CREATE POLICY "anyone_view_invitation_by_token" ON public.invitations FOR SELECT TO authenticated USING (true);

-- ACTIVITY_LOG
CREATE POLICY "member_view_activity" ON public.activity_log FOR SELECT TO authenticated USING (is_family_member(auth.uid(), family_id));
CREATE POLICY "member_insert_activity" ON public.activity_log FOR INSERT TO authenticated WITH CHECK (is_family_member(auth.uid(), family_id) AND (user_id = auth.uid() OR user_id IS NULL));
