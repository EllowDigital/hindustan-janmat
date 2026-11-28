CREATE OR REPLACE FUNCTION public.finalize_news_upload(_request uuid,_actor uuid,_asset jsonb) RETURNS uuid LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r public.media_upload_requests; result uuid;
BEGIN
 SELECT * INTO r FROM public.media_upload_requests WHERE id=_request AND requested_by=_actor FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.profiles p JOIN public.user_roles u ON u.user_id=p.id WHERE p.id=_actor AND p.is_active) THEN RAISE EXCEPTION 'Active uploader required'; END IF;
 IF r.media_asset_id IS NOT NULL THEN RETURN r.media_asset_id; END IF;
 IF r.expires_at<=now() OR _asset->>'public_id' IS DISTINCT FROM r.expected_public_id OR _asset->>'resource_type' IS DISTINCT FROM r.resource_type OR _asset->>'type' IS DISTINCT FROM 'authenticated' THEN RAISE EXCEPTION 'Upload mismatch'; END IF;
 IF coalesce((_asset->>'bytes')::bigint,0)<=0 OR (r.resource_type='image' AND ((_asset->>'bytes')::bigint>10485760 OR _asset->>'format' NOT IN ('jpg','jpeg','png','webp','avif'))) OR (r.resource_type='video' AND ((_asset->>'bytes')::bigint>52428800 OR coalesce((_asset->>'duration')::numeric,0)<=0 OR (_asset->>'duration')::numeric>120 OR _asset->>'format' NOT IN ('mp4','webm','mov'))) THEN RAISE EXCEPTION 'Upload limits exceeded'; END IF;
 IF coalesce((_asset->>'width')::integer,0)<=0 OR coalesce((_asset->>'height')::integer,0)<=0 OR coalesce((_asset->>'asset_id'),'')='' OR (_asset->>'secure_url') NOT LIKE 'https://res.cloudinary.com/%' THEN RAISE EXCEPTION 'Invalid provider metadata'; END IF;
 INSERT INTO public.media_assets(cloudinary_public_id,cloudinary_asset_id,resource_type,delivery_type,secure_url,format,folder,version,bytes,width,height,duration,uploaded_by)
 VALUES(r.expected_public_id,_asset->>'asset_id',r.resource_type,'authenticated',_asset->>'secure_url',_asset->>'format',r.folder,(_asset->>'version')::bigint,(_asset->>'bytes')::bigint,(_asset->>'width')::integer,(_asset->>'height')::integer,(_asset->>'duration')::numeric,_actor)
 RETURNING id INTO result;
 UPDATE public.media_upload_requests SET media_asset_id=result,completed_at=now() WHERE id=r.id;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.finalize_news_upload(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_news_upload(uuid,uuid,jsonb) TO service_role;
DROP POLICY media_public ON public.media_assets;
CREATE POLICY media_public ON public.media_assets FOR SELECT TO anon,authenticated USING(status='ready' AND (
 EXISTS(SELECT 1 FROM public.articles a WHERE (a.featured_media_id=id OR a.social_media_id=id) AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now())) OR
 EXISTS(SELECT 1 FROM public.article_media am JOIN public.articles a ON a.id=am.article_id WHERE am.media_asset_id=media_assets.id AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now())) OR
 EXISTS(SELECT 1 FROM public.authors au WHERE au.avatar_media_id=media_assets.id AND au.is_active)));
CREATE OR REPLACE FUNCTION public.create_article_translation(_source uuid) RETURNS uuid LANGUAGE plpgsql SET search_path='' AS $$
DECLARE a public.articles; result uuid; target_lang text;
BEGIN
 IF NOT private.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]) THEN RAISE EXCEPTION 'Active staff required'; END IF;
 SELECT * INTO a FROM public.articles WHERE id=_source FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Article unavailable'; END IF;
 target_lang=CASE WHEN a.language='hi' THEN 'en' ELSE 'hi' END;
 IF EXISTS(SELECT 1 FROM public.articles WHERE translation_group_id=a.translation_group_id AND language=target_lang) THEN RAISE EXCEPTION 'Translation already exists'; END IF;
 result=gen_random_uuid();
 INSERT INTO public.articles(id,translation_group_id,language,title,slug,excerpt,content,category_id,author_id,status,created_by,updated_by)
 VALUES(result,a.translation_group_id,target_lang,'Untitled translation',result::text,'','{"version":1,"blocks":[{"type":"paragraph"}]}'::jsonb,a.category_id,a.author_id,'draft',auth.uid(),auth.uid());
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.create_article_translation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_article_translation(uuid) TO authenticated;