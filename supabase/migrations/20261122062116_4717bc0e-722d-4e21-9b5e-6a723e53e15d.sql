CREATE OR REPLACE FUNCTION public.validate_editorial_nodes(_nodes jsonb,_depth integer DEFAULT 0) RETURNS uuid[] LANGUAGE plpgsql SET search_path='' AS $$
DECLARE node jsonb; mark jsonb; ids uuid[]='{}'; image_id uuid;
BEGIN
 IF _depth>20 OR jsonb_typeof(_nodes) IS DISTINCT FROM 'array' OR jsonb_array_length(_nodes)>2000 THEN RAISE EXCEPTION 'Invalid article structure'; END IF;
 FOR node IN SELECT value FROM jsonb_array_elements(_nodes) LOOP
 IF jsonb_typeof(node) IS DISTINCT FROM 'object' OR coalesce(node->>'type','') NOT IN ('paragraph','heading','text','bulletList','orderedList','listItem','blockquote','hardBreak','horizontalRule','image') THEN RAISE EXCEPTION 'Unsupported article node'; END IF;
 IF node ? 'text' AND (jsonb_typeof(node->'text') IS DISTINCT FROM 'string' OR length(node->>'text')>50000) THEN RAISE EXCEPTION 'Invalid article text'; END IF;
 IF node ? 'marks' THEN
 IF jsonb_typeof(node->'marks') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid formatting'; END IF;
 FOR mark IN SELECT value FROM jsonb_array_elements(node->'marks') LOOP
 IF coalesce(mark->>'type','') NOT IN ('bold','italic','underline','strike','code','link') OR (mark->>'type'='link' AND coalesce(mark->'attrs'->>'href','') NOT LIKE 'https://%') THEN RAISE EXCEPTION 'Invalid formatting or link'; END IF;
 END LOOP; END IF;
 IF node->>'type'='image' THEN
 image_id=(node->'attrs'->>'mediaId')::uuid;
 IF image_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.media_assets WHERE id=image_id AND status='ready' AND resource_type='image' AND secure_url=node->'attrs'->>'src') THEN RAISE EXCEPTION 'Invalid normalized image'; END IF;
 ids=array_append(ids,image_id);
 END IF;
 IF node ? 'content' THEN ids=ids||public.validate_editorial_nodes(node->'content',_depth+1); END IF;
 END LOOP;
 RETURN ids;
END; $$;
REVOKE ALL ON FUNCTION public.validate_editorial_nodes(jsonb,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.validate_editorial_nodes(jsonb,integer) TO authenticated,service_role;
CREATE FUNCTION public.check_article_body() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.content->>'version' IS DISTINCT FROM '1' OR octet_length(NEW.content::text)>1000000 THEN RAISE EXCEPTION 'Invalid article body'; END IF;
 PERFORM public.validate_editorial_nodes(NEW.content->'blocks');
 RETURN NEW;
END; $$;
CREATE TRIGGER check_article_body BEFORE INSERT OR UPDATE OF content ON public.articles FOR EACH ROW EXECUTE FUNCTION public.check_article_body();
CREATE FUNCTION public.sync_body_media() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE ids uuid[];
BEGIN
 ids=public.validate_editorial_nodes(NEW.content->'blocks');
 DELETE FROM public.article_media WHERE article_id=NEW.id AND purpose='body';
 INSERT INTO public.article_media(article_id,media_asset_id,purpose) SELECT NEW.id,id,'body' FROM (SELECT DISTINCT unnest(ids) id) images;
 RETURN NEW;
END; $$;
CREATE TRIGGER sync_body_media AFTER INSERT OR UPDATE OF content ON public.articles FOR EACH ROW EXECUTE FUNCTION public.sync_body_media();
CREATE OR REPLACE FUNCTION public.save_editorial_article(_article jsonb,_tags uuid[],_media uuid[]) RETURNS uuid LANGUAGE plpgsql SET search_path='' AS $$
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
 INSERT INTO public.articles(id,translation_group_id,language,title,subtitle,slug,excerpt,content,featured_media_id,social_media_id,category_id,author_id,status,is_featured,is_breaking,seo_title,seo_description,published_at,scheduled_at,created_by,updated_by)
 VALUES(target,group_id,a.language,a.title,a.subtitle,a.slug,a.excerpt,a.content,a.featured_media_id,a.social_media_id,a.category_id,a.author_id,a.status,coalesce(a.is_featured,false),coalesce(a.is_breaking,false),a.seo_title,a.seo_description,a.published_at,a.scheduled_at,auth.uid(),auth.uid())
 ON CONFLICT(id) DO UPDATE SET language=excluded.language,title=excluded.title,subtitle=excluded.subtitle,slug=excluded.slug,excerpt=excluded.excerpt,content=excluded.content,featured_media_id=excluded.featured_media_id,social_media_id=excluded.social_media_id,category_id=excluded.category_id,author_id=excluded.author_id,status=excluded.status,is_featured=excluded.is_featured,is_breaking=excluded.is_breaking,seo_title=excluded.seo_title,seo_description=excluded.seo_description,published_at=excluded.published_at,scheduled_at=excluded.scheduled_at,updated_by=auth.uid();
 DELETE FROM public.article_tags WHERE article_id=target;
 INSERT INTO public.article_tags(article_id,tag_id) SELECT target,x FROM (SELECT DISTINCT unnest(_tags) x) tags;
 RETURN target;
END; $$;
REVOKE ALL ON FUNCTION public.save_editorial_article(jsonb,uuid[],uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_editorial_article(jsonb,uuid[],uuid[]) TO authenticated;