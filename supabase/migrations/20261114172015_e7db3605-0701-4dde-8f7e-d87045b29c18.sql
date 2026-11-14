REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC,anon,authenticated;
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS social_media_id uuid REFERENCES public.media_assets(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS articles_social_media ON public.articles(social_media_id);
GRANT SELECT(social_media_id) ON public.articles TO anon;
CREATE TRIGGER article_social_ready BEFORE INSERT OR UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.validate_media_reference('social_media_id');
CREATE OR REPLACE FUNCTION public.protect_referenced_media() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF OLD.status='ready' AND NEW.status<>'ready' AND (EXISTS(SELECT 1 FROM public.articles WHERE featured_media_id=OLD.id OR social_media_id=OLD.id) OR EXISTS(SELECT 1 FROM public.article_media WHERE media_asset_id=OLD.id) OR EXISTS(SELECT 1 FROM public.authors WHERE avatar_media_id=OLD.id) OR EXISTS(SELECT 1 FROM public.profiles WHERE avatar_media_id=OLD.id)) THEN RAISE EXCEPTION 'Referenced media cannot be deleted'; END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.validate_news_article() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF TG_OP='UPDATE' AND current_user IN ('anon','authenticated') AND (NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.id IS DISTINCT FROM OLD.id) THEN RAISE EXCEPTION 'Article ownership is immutable' USING ERRCODE='42501'; END IF;
 IF NEW.status='published' AND (NEW.published_at IS NULL OR NEW.published_at>now() OR NEW.scheduled_at>now()) THEN RAISE EXCEPTION 'Published article requires an arrived publication time'; END IF;
 IF NEW.status IN ('published','scheduled') THEN
  IF NOT EXISTS(SELECT 1 FROM public.categories WHERE id=NEW.category_id AND is_active) THEN RAISE EXCEPTION 'Publication requires an active category'; END IF;
  IF NEW.author_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.authors WHERE id=NEW.author_id AND is_active) THEN RAISE EXCEPTION 'Publication requires an active author'; END IF;
 END IF;
 IF NEW.status='scheduled' AND NEW.scheduled_at IS NULL THEN RAISE EXCEPTION 'Scheduled article requires scheduled_at'; END IF;
 IF NEW.status='archived' THEN NEW.archived_at=coalesce(NEW.archived_at,now()); ELSE NEW.archived_at=NULL; END IF; RETURN NEW; END $$;

CREATE FUNCTION public.save_editorial_article(_article jsonb,_tags uuid[],_media uuid[]) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE a public.articles; target uuid; group_id uuid; old_version timestamptz;
BEGIN
 IF NOT private.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]) THEN RAISE EXCEPTION 'Active staff required' USING ERRCODE='42501'; END IF;
 target=coalesce((_article->>'id')::uuid,gen_random_uuid());
 SELECT updated_at INTO old_version FROM public.articles WHERE id=target FOR UPDATE;
 IF FOUND AND _article->>'expected_updated_at' IS DISTINCT FROM old_version::text AND (_article->>'expected_updated_at')::timestamptz IS DISTINCT FROM old_version THEN RAISE EXCEPTION 'Article changed elsewhere. Reload before saving.'; END IF;
 group_id=(_article->>'translation_group_id')::uuid;
 IF group_id IS NULL THEN INSERT INTO public.article_translation_groups(created_by) VALUES(auth.uid()) RETURNING id INTO group_id; END IF;
 a=jsonb_populate_record(NULL::public.articles,_article);
 INSERT INTO public.articles(id,translation_group_id,language,title,subtitle,slug,excerpt,content,featured_media_id,social_media_id,category_id,author_id,status,is_featured,is_breaking,seo_title,seo_description,published_at,scheduled_at,created_by,updated_by)
 VALUES(target,group_id,a.language,a.title,a.subtitle,a.slug,a.excerpt,a.content,a.featured_media_id,a.social_media_id,a.category_id,a.author_id,a.status,coalesce(a.is_featured,false),coalesce(a.is_breaking,false),a.seo_title,a.seo_description,a.published_at,a.scheduled_at,auth.uid(),auth.uid())
 ON CONFLICT(id) DO UPDATE SET language=excluded.language,title=excluded.title,subtitle=excluded.subtitle,slug=excluded.slug,excerpt=excluded.excerpt,content=excluded.content,featured_media_id=excluded.featured_media_id,social_media_id=excluded.social_media_id,category_id=excluded.category_id,author_id=excluded.author_id,status=excluded.status,is_featured=excluded.is_featured,is_breaking=excluded.is_breaking,seo_title=excluded.seo_title,seo_description=excluded.seo_description,published_at=excluded.published_at,scheduled_at=excluded.scheduled_at,updated_by=auth.uid();
 DELETE FROM public.article_tags WHERE article_id=target;
 INSERT INTO public.article_tags(article_id,tag_id) SELECT target,x FROM unnest(_tags) x;
 DELETE FROM public.article_media WHERE article_id=target;
 INSERT INTO public.article_media(article_id,media_asset_id,purpose) SELECT target,x,'body' FROM unnest(_media) x;
 RETURN target;
END $$;
REVOKE ALL ON FUNCTION public.save_editorial_article(jsonb,uuid[],uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_editorial_article(jsonb,uuid[],uuid[]) TO authenticated;

CREATE FUNCTION public.manage_staff_access(_actor uuid,_target uuid,_role public.app_role,_active boolean) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE actor_role public.app_role; target_role public.app_role;
BEGIN
 PERFORM pg_advisory_xact_lock(827346219);
 SELECT r.role INTO actor_role FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.user_id=_actor AND p.is_active;
 SELECT role INTO target_role FROM public.user_roles WHERE user_id=_target;
 IF actor_role NOT IN ('admin','super_admin') OR actor_role IS NULL THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 IF _actor=_target AND (_role IS DISTINCT FROM target_role OR NOT _active) THEN RAISE EXCEPTION 'Cannot change own access'; END IF;
 IF actor_role='admin' AND (_role IN ('admin','super_admin') OR target_role IN ('admin','super_admin') OR _actor=_target) THEN RAISE EXCEPTION 'Cannot manage equal or higher role'; END IF;
 IF target_role='super_admin' AND (_role<>'super_admin' OR NOT _active) AND NOT EXISTS(SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.role='super_admin' AND p.is_active AND r.user_id<>_target) THEN RAISE EXCEPTION 'Last active Super Admin must remain'; END IF;
 UPDATE public.profiles SET is_active=_active WHERE id=_target;
 IF NOT FOUND THEN RAISE EXCEPTION 'Staff profile missing'; END IF;
 INSERT INTO public.user_roles(user_id,role) VALUES(_target,_role) ON CONFLICT(user_id) DO UPDATE SET role=excluded.role;
 INSERT INTO public.audit_logs(actor_id,action,entity_type,entity_id) VALUES(_actor,'access_changed','profiles',_target);
END $$;
REVOKE ALL ON FUNCTION public.manage_staff_access(uuid,uuid,public.app_role,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.manage_staff_access(uuid,uuid,public.app_role,boolean) TO service_role;
NOTIFY pgrst,'reload schema';