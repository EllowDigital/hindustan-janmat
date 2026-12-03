ALTER TABLE public.articles
 ADD COLUMN location_scope text NOT NULL DEFAULT 'none',
 ADD COLUMN location_state text,
 ADD COLUMN location_city text;
ALTER TABLE public.articles ADD CONSTRAINT articles_location_check CHECK (
 (location_scope='none' AND location_state IS NULL AND location_city IS NULL)
 OR (location_scope='state' AND length(trim(location_state)) BETWEEN 1 AND 80 AND location_city IS NULL)
 OR (location_scope='city' AND length(trim(location_state)) BETWEEN 1 AND 80 AND length(trim(location_city)) BETWEEN 1 AND 80));
CREATE INDEX articles_public_location_idx ON public.articles(language, location_state, location_city, published_at DESC) WHERE status='published';
CREATE OR REPLACE FUNCTION public.save_editorial_article(_article jsonb, _tags uuid[], _media uuid[])
 RETURNS uuid LANGUAGE plpgsql SET search_path TO ''
AS $function$
DECLARE a public.articles; target uuid; group_id uuid; old_version timestamptz;
BEGIN
 IF NOT private.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]) THEN RAISE EXCEPTION 'Active staff required' USING ERRCODE='42501'; END IF;
 target=coalesce((_article->>'id')::uuid,gen_random_uuid());
 SELECT updated_at,translation_group_id INTO old_version,group_id FROM public.articles WHERE id=target FOR UPDATE;
 IF FOUND AND (_article->>'expected_updated_at')::timestamptz IS DISTINCT FROM old_version THEN RAISE EXCEPTION 'Article changed elsewhere. Reload before saving.'; END IF;
 IF group_id IS NULL THEN
 group_id=(_article->>'translation_group_id')::uuid;
 IF group_id IS NULL THEN INSERT INTO public.article_translation_groups(created_by) VALUES(auth.uid()) RETURNING id INTO group_id; END IF;
 END IF;
 a=jsonb_populate_record(NULL::public.articles,_article);
 INSERT INTO public.articles(id,translation_group_id,language,title,subtitle,slug,excerpt,content,featured_media_id,social_media_id,category_id,author_id,status,is_featured,is_breaking,seo_title,seo_description,published_at,scheduled_at,location_scope,location_state,location_city,created_by,updated_by)
 VALUES(target,group_id,a.language,a.title,a.subtitle,a.slug,a.excerpt,a.content,a.featured_media_id,a.social_media_id,a.category_id,a.author_id,a.status,coalesce(a.is_featured,false),coalesce(a.is_breaking,false),a.seo_title,a.seo_description,a.published_at,a.scheduled_at,coalesce(a.location_scope,'none'),a.location_state,a.location_city,auth.uid(),auth.uid())
 ON CONFLICT(id) DO UPDATE SET language=excluded.language,title=excluded.title,subtitle=excluded.subtitle,slug=excluded.slug,excerpt=excluded.excerpt,content=excluded.content,featured_media_id=excluded.featured_media_id,social_media_id=excluded.social_media_id,category_id=excluded.category_id,author_id=excluded.author_id,status=excluded.status,is_featured=excluded.is_featured,is_breaking=excluded.is_breaking,seo_title=excluded.seo_title,seo_description=excluded.seo_description,published_at=excluded.published_at,scheduled_at=excluded.scheduled_at,location_scope=excluded.location_scope,location_state=excluded.location_state,location_city=excluded.location_city,updated_by=auth.uid();
 DELETE FROM public.article_tags WHERE article_id=target;
 INSERT INTO public.article_tags(article_id,tag_id) SELECT target,x FROM (SELECT DISTINCT unnest(_tags) x) tags;
 RETURN target;
END; $function$;