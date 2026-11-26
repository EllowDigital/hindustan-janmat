ALTER POLICY media_public ON public.media_assets TO anon;
ALTER POLICY media_staff_read ON public.media_assets TO authenticated USING(private.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]) OR (status='ready' AND (
 EXISTS(SELECT 1 FROM public.articles a WHERE (a.featured_media_id=media_assets.id OR a.social_media_id=media_assets.id) AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now()))
 OR EXISTS(SELECT 1 FROM public.article_media am JOIN public.articles a ON a.id=am.article_id WHERE am.media_asset_id=media_assets.id AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now()))
 OR EXISTS(SELECT 1 FROM public.authors au WHERE au.avatar_media_id=media_assets.id AND au.is_active)
 OR EXISTS(SELECT 1 FROM public.site_settings s WHERE s.setting_key='publication' AND (s.logo_media_id=media_assets.id OR s.favicon_media_id=media_assets.id)))));