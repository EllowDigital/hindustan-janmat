CREATE TYPE public.app_role AS ENUM ('journalist','editor','admin','super_admin');
CREATE TYPE public.article_status AS ENUM ('draft','in_review','scheduled','published','archived');
CREATE TYPE public.media_status AS ENUM ('ready','deleting','deleted');

CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 full_name text NOT NULL DEFAULT '' CHECK(length(full_name)<=200), email text,
 avatar_media_id uuid, is_active boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE(full_name,avatar_media_id) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_own_read ON public.profiles FOR SELECT TO authenticated USING(id=(SELECT auth.uid()));
CREATE POLICY profiles_own_update ON public.profiles FOR UPDATE TO authenticated USING(id=(SELECT auth.uid())) WITH CHECK(id=(SELECT auth.uid()));

CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
 role public.app_role NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_own_read ON public.user_roles FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));

CREATE FUNCTION public.has_staff_role(_roles public.app_role[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.user_id=(SELECT auth.uid()) AND p.is_active AND r.role=ANY(_roles));
$$;
REVOKE ALL ON FUNCTION public.has_staff_role(public.app_role[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_staff_role(public.app_role[]) TO authenticated,service_role;
CREATE POLICY profiles_admin_read ON public.profiles FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE POLICY roles_admin_read ON public.user_roles FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name_hi text NOT NULL, name_en text NOT NULL,
 slug text NOT NULL UNIQUE CHECK(length(slug) BETWEEN 1 AND 300), description_hi text, description_en text,
 display_order integer NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_public ON public.categories FOR SELECT TO anon,authenticated USING(is_active);
CREATE POLICY categories_staff_read ON public.categories FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY categories_manage ON public.categories FOR ALL TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.tags (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name_hi text NOT NULL, name_en text NOT NULL, slug text NOT NULL UNIQUE CHECK(length(slug) BETWEEN 1 AND 300),
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tags TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.tags TO authenticated;
GRANT ALL ON public.tags TO service_role;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY tags_public ON public.tags FOR SELECT TO anon,authenticated USING(is_active);
CREATE POLICY tags_staff_read ON public.tags FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY tags_manage ON public.tags FOR ALL TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.media_assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cloudinary_public_id text NOT NULL CHECK(length(cloudinary_public_id) BETWEEN 1 AND 500),
 cloudinary_asset_id text NOT NULL UNIQUE, resource_type text NOT NULL CHECK(resource_type IN ('image','video')),
 delivery_type text NOT NULL DEFAULT 'authenticated' CHECK(delivery_type IN ('upload','authenticated','private')),
 secure_url text NOT NULL CHECK(secure_url ~ '^https://res[.]cloudinary[.]com/'),
 format text NOT NULL, folder text NOT NULL CHECK(folder LIKE 'hindustan-janmat/%'), version bigint NOT NULL CHECK(version>0),
 bytes bigint NOT NULL CHECK(bytes>0), width integer NOT NULL CHECK(width>0), height integer NOT NULL CHECK(height>0),
 duration numeric CHECK(duration IS NULL OR duration>=0), alt_text_hi text, alt_text_en text, caption_hi text, caption_en text, credit text,
 uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 status public.media_status NOT NULL DEFAULT 'ready', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(resource_type,delivery_type,cloudinary_public_id)
);
GRANT SELECT(id,cloudinary_public_id,resource_type,delivery_type,secure_url,format,version,width,height,duration,alt_text_hi,alt_text_en,caption_hi,caption_en,credit,status) ON public.media_assets TO anon;
GRANT SELECT ON public.media_assets TO authenticated;
GRANT UPDATE(alt_text_hi,alt_text_en,caption_hi,caption_en,credit) ON public.media_assets TO authenticated;
GRANT ALL ON public.media_assets TO service_role;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY media_staff_read ON public.media_assets FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY media_staff_metadata ON public.media_assets FOR UPDATE TO authenticated USING(status='ready' AND (public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]) OR (uploaded_by=(SELECT auth.uid()) AND public.has_staff_role(ARRAY['journalist']::public.app_role[])))) WITH CHECK(status='ready' AND (public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]) OR (uploaded_by=(SELECT auth.uid()) AND public.has_staff_role(ARRAY['journalist']::public.app_role[]))));
ALTER TABLE public.profiles ADD CONSTRAINT profiles_avatar_fk FOREIGN KEY(avatar_media_id) REFERENCES public.media_assets(id) ON DELETE RESTRICT;

CREATE TABLE public.authors (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 name_hi text NOT NULL, name_en text NOT NULL, slug text NOT NULL UNIQUE CHECK(length(slug) BETWEEN 1 AND 300), bio_hi text,bio_en text,
 avatar_media_id uuid REFERENCES public.media_assets(id) ON DELETE RESTRICT, designation text, is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT(id,name_hi,name_en,slug,bio_hi,bio_en,avatar_media_id,designation,is_active,created_at,updated_at) ON public.authors TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.authors TO authenticated;
GRANT ALL ON public.authors TO service_role;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
CREATE POLICY authors_public ON public.authors FOR SELECT TO anon,authenticated USING(is_active);
CREATE POLICY authors_staff_read ON public.authors FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY authors_manage ON public.authors FOR ALL TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.article_translation_groups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT ON public.article_translation_groups TO authenticated;
GRANT ALL ON public.article_translation_groups TO service_role;
ALTER TABLE public.article_translation_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY groups_staff_read ON public.article_translation_groups FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY groups_staff_create ON public.article_translation_groups FOR INSERT TO authenticated WITH CHECK(created_by=(SELECT auth.uid()) AND public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.articles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), translation_group_id uuid NOT NULL REFERENCES public.article_translation_groups(id) ON DELETE RESTRICT,
 language text NOT NULL CHECK(language IN ('hi','en')), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 500), subtitle text,
 slug text NOT NULL CHECK(length(slug) BETWEEN 1 AND 300), excerpt text,
 content jsonb NOT NULL DEFAULT '{"version":1,"blocks":[]}'::jsonb CHECK(jsonb_typeof(content)='object' AND content ? 'version' AND content ? 'blocks' AND jsonb_typeof(content->'blocks')='array'),
 featured_media_id uuid REFERENCES public.media_assets(id) ON DELETE RESTRICT,
 category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
 author_id uuid REFERENCES public.authors(id) ON DELETE RESTRICT,
 status public.article_status NOT NULL DEFAULT 'draft', is_featured boolean NOT NULL DEFAULT false, is_breaking boolean NOT NULL DEFAULT false,
 seo_title text, seo_description text, published_at timestamptz, scheduled_at timestamptz, archived_at timestamptz,
 created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE RESTRICT,
 updated_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(language,slug), UNIQUE(translation_group_id,language)
);
GRANT SELECT(id,translation_group_id,language,title,subtitle,slug,excerpt,content,featured_media_id,category_id,author_id,status,is_featured,is_breaking,seo_title,seo_description,published_at,scheduled_at,created_at,updated_at) ON public.articles TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY articles_public ON public.articles FOR SELECT TO anon,authenticated USING(status='published' AND published_at<=now() AND (scheduled_at IS NULL OR scheduled_at<=now()));
CREATE POLICY articles_owner_read ON public.articles FOR SELECT TO authenticated USING(created_by=(SELECT auth.uid()) AND public.has_staff_role(ARRAY['journalist']::public.app_role[]));
CREATE POLICY articles_editor_read ON public.articles FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));
CREATE POLICY articles_journalist_create ON public.articles FOR INSERT TO authenticated WITH CHECK(created_by=(SELECT auth.uid()) AND updated_by=(SELECT auth.uid()) AND status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[]));
CREATE POLICY articles_journalist_edit ON public.articles FOR UPDATE TO authenticated USING(created_by=(SELECT auth.uid()) AND status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[])) WITH CHECK(created_by=(SELECT auth.uid()) AND updated_by=(SELECT auth.uid()) AND status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[]));
CREATE POLICY articles_editor_create ON public.articles FOR INSERT TO authenticated WITH CHECK(created_by=(SELECT auth.uid()) AND updated_by=(SELECT auth.uid()) AND public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));
CREATE POLICY articles_editor_edit ON public.articles FOR UPDATE TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[])) WITH CHECK(updated_by=(SELECT auth.uid()) AND public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));
CREATE POLICY articles_admin_delete ON public.articles FOR DELETE TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE FUNCTION public.can_edit_article(_article_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]) OR EXISTS(SELECT 1 FROM public.articles a WHERE a.id=_article_id AND a.created_by=(SELECT auth.uid()) AND a.status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[]));
$$;
REVOKE ALL ON FUNCTION public.can_edit_article(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_edit_article(uuid) TO authenticated,service_role;

CREATE TABLE public.article_tags (
 article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
 tag_id uuid NOT NULL REFERENCES public.tags(id) ON DELETE RESTRICT, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(article_id,tag_id)
);
GRANT SELECT ON public.article_tags TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.article_tags TO authenticated;
GRANT ALL ON public.article_tags TO service_role;
ALTER TABLE public.article_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY article_tags_public ON public.article_tags FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now())) AND EXISTS(SELECT 1 FROM public.tags t WHERE t.id=tag_id AND t.is_active));
CREATE POLICY article_tags_staff_read ON public.article_tags FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id));
CREATE POLICY article_tags_manage ON public.article_tags FOR ALL TO authenticated USING(public.can_edit_article(article_id)) WITH CHECK(public.can_edit_article(article_id));

CREATE TABLE public.article_media (
 article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
 media_asset_id uuid NOT NULL REFERENCES public.media_assets(id) ON DELETE RESTRICT,
 purpose text NOT NULL CHECK(purpose IN ('body','gallery','video','thumbnail')), display_order integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(article_id,media_asset_id,purpose)
);
GRANT SELECT ON public.article_media TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.article_media TO authenticated;
GRANT ALL ON public.article_media TO service_role;
ALTER TABLE public.article_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY article_media_public ON public.article_media FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now())));
CREATE POLICY article_media_staff_read ON public.article_media FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id));
CREATE POLICY article_media_manage ON public.article_media FOR ALL TO authenticated USING(public.can_edit_article(article_id)) WITH CHECK(public.can_edit_article(article_id));
CREATE POLICY media_public ON public.media_assets FOR SELECT TO anon,authenticated USING(status='ready' AND delivery_type='upload' AND (
 EXISTS(SELECT 1 FROM public.articles a WHERE a.featured_media_id=media_assets.id AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now()))
 OR EXISTS(SELECT 1 FROM public.article_media am JOIN public.articles a ON a.id=am.article_id WHERE am.media_asset_id=media_assets.id AND a.status='published' AND a.published_at<=now() AND (a.scheduled_at IS NULL OR a.scheduled_at<=now()))
 OR EXISTS(SELECT 1 FROM public.authors au WHERE au.avatar_media_id=media_assets.id AND au.is_active)));

CREATE TABLE public.media_upload_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 expected_public_id text NOT NULL UNIQUE, resource_type text NOT NULL CHECK(resource_type IN ('image','video')),
 folder text NOT NULL CHECK(folder LIKE 'hindustan-janmat/%'), expires_at timestamptz NOT NULL,
 media_asset_id uuid UNIQUE REFERENCES public.media_assets(id) ON DELETE RESTRICT, completed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(expires_at>created_at)
);
GRANT SELECT ON public.media_upload_requests TO authenticated;
GRANT ALL ON public.media_upload_requests TO service_role;
ALTER TABLE public.media_upload_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY upload_requests_own_read ON public.media_upload_requests FOR SELECT TO authenticated USING(requested_by=(SELECT auth.uid()) AND public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.breaking_news (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), text_hi text NOT NULL CHECK(length(text_hi) BETWEEN 1 AND 500),text_en text CHECK(length(text_en)<=500),link text,
 is_active boolean NOT NULL DEFAULT true,display_order integer NOT NULL DEFAULT 0,starts_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),CHECK(expires_at IS NULL OR expires_at>starts_at),
 CHECK(link IS NULL OR link ~ '^/[^/]' OR link ~ '^https://')
);
GRANT SELECT ON public.breaking_news TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.breaking_news TO authenticated;
GRANT ALL ON public.breaking_news TO service_role;
ALTER TABLE public.breaking_news ENABLE ROW LEVEL SECURITY;
CREATE POLICY breaking_public ON public.breaking_news FOR SELECT TO anon,authenticated USING(is_active AND starts_at<=now() AND (expires_at IS NULL OR expires_at>now()));
CREATE POLICY breaking_manage ON public.breaking_news FOR ALL TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.article_view_stats (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
 view_date date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,view_count bigint NOT NULL DEFAULT 0 CHECK(view_count>=0),
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(article_id,view_date)
);
GRANT SELECT ON public.article_view_stats TO authenticated;
GRANT ALL ON public.article_view_stats TO service_role;
ALTER TABLE public.article_view_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY stats_editor_read ON public.article_view_stats FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.contact_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
 email text NOT NULL CHECK(length(email)<=254 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
 subject text NOT NULL CHECK(length(subject) BETWEEN 1 AND 200),message text NOT NULL CHECK(length(message) BETWEEN 1 AND 5000),
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','read','resolved','spam')),
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,DELETE ON public.contact_messages TO authenticated;
GRANT UPDATE(status) ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY contact_admin_read ON public.contact_messages FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE POLICY contact_admin_update ON public.contact_messages FOR UPDATE TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE POLICY contact_admin_delete ON public.contact_messages FOR DELETE TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.site_settings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),setting_key text NOT NULL UNIQUE CHECK(length(setting_key) BETWEEN 1 AND 120),
 setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY settings_manage ON public.site_settings FOR ALL TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.audit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 action text NOT NULL,entity_type text NOT NULL,entity_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY audit_admin_read ON public.audit_logs FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE FUNCTION public.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
CREATE FUNCTION public.create_news_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN INSERT INTO public.profiles(id,email) VALUES(NEW.id,NEW.email) ON CONFLICT(id) DO NOTHING; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.create_news_profile(),public.touch_updated_at() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER create_news_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_news_profile();
INSERT INTO public.profiles(id,email) SELECT id,email FROM auth.users ON CONFLICT(id) DO NOTHING;

CREATE FUNCTION public.validate_news_article() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='UPDATE' AND current_user IN ('anon','authenticated') AND (NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.id IS DISTINCT FROM OLD.id) THEN RAISE EXCEPTION 'Article ownership is immutable' USING ERRCODE='42501'; END IF;
 IF NEW.status='published' AND (NEW.published_at IS NULL OR NEW.published_at>now() OR NEW.scheduled_at>now()) THEN RAISE EXCEPTION 'Published article requires an arrived publication time'; END IF;
 IF NEW.status='scheduled' AND NEW.scheduled_at IS NULL THEN RAISE EXCEPTION 'Scheduled article requires scheduled_at'; END IF;
 IF NEW.status='archived' THEN NEW.archived_at=coalesce(NEW.archived_at,now()); ELSE NEW.archived_at=NULL; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.validate_news_article() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validate_news_article BEFORE INSERT OR UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.validate_news_article();

CREATE FUNCTION public.validate_media_reference() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE media_id uuid;
BEGIN
 media_id=(to_jsonb(NEW)->>TG_ARGV[0])::uuid;
 IF media_id IS NOT NULL THEN
  PERFORM 1 FROM public.media_assets WHERE id=media_id AND status='ready' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Media asset is not ready'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.validate_media_reference() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER article_media_ready BEFORE INSERT OR UPDATE ON public.article_media FOR EACH ROW EXECUTE FUNCTION public.validate_media_reference('media_asset_id');
CREATE TRIGGER article_featured_ready BEFORE INSERT OR UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.validate_media_reference('featured_media_id');
CREATE TRIGGER author_avatar_ready BEFORE INSERT OR UPDATE ON public.authors FOR EACH ROW EXECUTE FUNCTION public.validate_media_reference('avatar_media_id');
CREATE TRIGGER profile_avatar_ready BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.validate_media_reference('avatar_media_id');

CREATE FUNCTION public.protect_referenced_media() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF OLD.status='ready' AND NEW.status<>'ready' AND (
 EXISTS(SELECT 1 FROM public.articles WHERE featured_media_id=OLD.id) OR EXISTS(SELECT 1 FROM public.article_media WHERE media_asset_id=OLD.id)
 OR EXISTS(SELECT 1 FROM public.authors WHERE avatar_media_id=OLD.id) OR EXISTS(SELECT 1 FROM public.profiles WHERE avatar_media_id=OLD.id)) THEN RAISE EXCEPTION 'Referenced media cannot be deleted'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_referenced_media() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER protect_referenced_media BEFORE UPDATE ON public.media_assets FOR EACH ROW EXECUTE FUNCTION public.protect_referenced_media();

CREATE FUNCTION public.audit_news_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE row_data jsonb;
BEGIN
 IF TG_OP='DELETE' THEN row_data=to_jsonb(OLD); ELSE row_data=to_jsonb(NEW); END IF;
 INSERT INTO public.audit_logs(actor_id,action,entity_type,entity_id) VALUES((SELECT p.id FROM public.profiles p WHERE p.id=auth.uid()),lower(TG_OP),TG_TABLE_NAME,(row_data->>'id')::uuid);
 IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END $$;
REVOKE ALL ON FUNCTION public.audit_news_change() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.increment_article_view(_article_id uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.articles WHERE id=_article_id AND status='published' AND published_at<=now() AND (scheduled_at IS NULL OR scheduled_at<=now())) THEN RAISE EXCEPTION 'Article unavailable'; END IF;
 INSERT INTO public.article_view_stats(article_id,view_date,view_count) VALUES(_article_id,(now() AT TIME ZONE 'UTC')::date,1)
 ON CONFLICT(article_id,view_date) DO UPDATE SET view_count=public.article_view_stats.view_count+1,updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.increment_article_view(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.increment_article_view(uuid) TO service_role;

DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['profiles','user_roles','categories','tags','media_assets','authors','article_translation_groups','articles','article_media','media_upload_requests','breaking_news','article_view_stats','contact_messages','site_settings'] LOOP
 EXECUTE format('CREATE TRIGGER touch_%I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()',t,t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['user_roles','articles','categories','tags','authors','media_assets','breaking_news','site_settings'] LOOP
 EXECUTE format('CREATE TRIGGER audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_news_change()',t,t);
 END LOOP;
END $$;

CREATE INDEX articles_public_language_date ON public.articles(language,published_at DESC,id DESC) WHERE status='published';
CREATE INDEX articles_category_date ON public.articles(category_id,language,published_at DESC,id DESC);
CREATE INDEX articles_author ON public.articles(author_id);
CREATE INDEX articles_owner ON public.articles(created_by,status,updated_at DESC);
CREATE INDEX articles_updater ON public.articles(updated_by);
CREATE INDEX articles_featured_date ON public.articles(language,published_at DESC) WHERE status='published' AND is_featured;
CREATE INDEX articles_breaking_date ON public.articles(language,published_at DESC) WHERE status='published' AND is_breaking;
CREATE INDEX articles_schedule ON public.articles(scheduled_at) WHERE status='scheduled';
CREATE INDEX articles_featured_media ON public.articles(featured_media_id);
CREATE INDEX articles_search ON public.articles USING gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(excerpt,'')));
CREATE INDEX groups_creator ON public.article_translation_groups(created_by);
CREATE INDEX authors_profile ON public.authors(profile_id);
CREATE INDEX authors_avatar ON public.authors(avatar_media_id);
CREATE INDEX profiles_avatar ON public.profiles(avatar_media_id);
CREATE INDEX article_tags_tag ON public.article_tags(tag_id);
CREATE INDEX article_media_asset ON public.article_media(media_asset_id);
CREATE INDEX article_media_order ON public.article_media(article_id,purpose,display_order);
CREATE INDEX media_type_date ON public.media_assets(resource_type,created_at DESC,id DESC);
CREATE INDEX media_uploader ON public.media_assets(uploaded_by);
CREATE INDEX media_status ON public.media_assets(status,updated_at);
CREATE INDEX uploads_owner ON public.media_upload_requests(requested_by);
CREATE INDEX uploads_expiry ON public.media_upload_requests(expires_at) WHERE completed_at IS NULL;
CREATE INDEX breaking_window ON public.breaking_news(starts_at,expires_at,display_order) WHERE is_active;
CREATE INDEX stats_date_article ON public.article_view_stats(view_date,article_id);
CREATE INDEX contact_status_date ON public.contact_messages(status,created_at DESC);
CREATE INDEX contact_email_date ON public.contact_messages(email,created_at DESC);
CREATE INDEX audit_entity_date ON public.audit_logs(entity_type,entity_id,created_at DESC);
CREATE INDEX audit_actor ON public.audit_logs(actor_id);
CREATE INDEX audit_date ON public.audit_logs(created_at);
COMMENT ON TABLE public.user_roles IS 'Trusted roles are separate from profiles; only authorized server workflows assign roles. No metadata-derived privileges.';
COMMENT ON TABLE public.media_assets IS 'Cloudinary metadata only. No binaries, secrets or redundant transformation URLs.';
COMMENT ON TABLE public.site_settings IS 'Non-secret administrative settings only. Credentials belong in encrypted project secrets.';
COMMENT ON TABLE public.article_view_stats IS 'Daily aggregate counts, no visitor identifiers. Server-only increment RPC.';
COMMENT ON TABLE public.articles IS 'Each Hindi/English translation publishes independently. Versioned blocks reference media through article_media. Public reads project safe columns only.';
NOTIFY pgrst,'reload schema';