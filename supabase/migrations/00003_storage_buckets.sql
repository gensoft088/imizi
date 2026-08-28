-- Storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif']),
  ('family-photos', 'family-photos', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif']),
  ('gallery', 'gallery', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif']);

-- Storage policies for avatars
CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "avatars_auth_upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');
CREATE POLICY "avatars_auth_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars');
CREATE POLICY "avatars_auth_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars');

-- Storage policies for family-photos
CREATE POLICY "family_photos_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'family-photos');
CREATE POLICY "family_photos_auth_upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'family-photos');
CREATE POLICY "family_photos_auth_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'family-photos');
CREATE POLICY "family_photos_auth_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'family-photos');

-- Storage policies for gallery
CREATE POLICY "gallery_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'gallery');
CREATE POLICY "gallery_auth_upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'gallery');
CREATE POLICY "gallery_auth_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'gallery');
CREATE POLICY "gallery_auth_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'gallery');
