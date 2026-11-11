CREATE TYPE public.app_role AS ENUM ('journalist','editor','admin','super_admin');
CREATE TYPE public.article_status AS ENUM ('draft','in_review','scheduled','published','archived');

CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 full_name text NOT NULL DEFAULT '', email text, avatar_url text,
 is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_own_read ON public.profiles FOR SELECT TO authenticated USING (id=auth.uid());

CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 role public.app_role NOT NULL, UNIQUE(user_id,role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_own_read ON public.user_roles FOR SELECT TO authenticated USING (user_id=auth.uid());

CREATE FUNCTION public.has_staff_role(_roles public.app_role[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id
 WHERE r.user_id=(SELECT auth.uid()) AND p.is_active AND r.role=ANY(_roles));
$$;
REVOKE ALL ON FUNCTION public.has_staff_role(public.app_role[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_staff_role(public.app_role[]) TO authenticated, service_role;

CREATE POLICY profiles_staff_read ON public.profiles FOR SELECT TO authenticated USING (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE POLICY profiles_self_edit ON public.profiles FOR UPDATE TO authenticated USING (id=auth.uid()) WITH CHECK (id=auth.uid());
CREATE POLICY profiles_super_edit ON public.profiles FOR UPDATE TO authenticated USING (public.has_staff_role(ARRAY['super_admin']::public.app_role[])) WITH CHECK (public.has_staff_role(ARRAY['super_admin']::public.app_role[]));
CREATE POLICY profiles_admin_edit ON public.profiles FOR UPDATE TO authenticated USING (public.has_staff_role(ARRAY['admin']::public.app_role[]) AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=profiles.id AND r.role IN ('admin','super_admin'))) WITH CHECK (public.has_staff_role(ARRAY['admin']::public.app_role[]) AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=profiles.id AND r.role IN ('admin','super_admin')));

CREATE FUNCTION public.can_manage_role(_user uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT public.has_staff_role(ARRAY['super_admin']::public.app_role[]) OR (
 public.has_staff_role(ARRAY['admin']::public.app_role[]) AND _user<>(SELECT auth.uid())
 AND _role IN ('journalist','editor') AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user AND role IN ('admin','super_admin')));
$$;
REVOKE ALL ON FUNCTION public.can_manage_role(uuid,public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_role(uuid,public.app_role) TO authenticated, service_role;
CREATE POLICY roles_admin_read ON public.user_roles FOR SELECT TO authenticated USING (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE POLICY roles_manage_insert ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.can_manage_role(user_id,role));
CREATE POLICY roles_manage_update ON public.user_roles FOR UPDATE TO authenticated USING (public.can_manage_role(user_id,role)) WITH CHECK (public.can_manage_role(user_id,role));
CREATE POLICY roles_manage_delete ON public.user_roles FOR DELETE TO authenticated USING (public.can_manage_role(user_id,role));

CREATE FUNCTION public.protect_profile_fields() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF current_user IN ('anon','authenticated') THEN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.email IS DISTINCT FROM OLD.email OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'Protected profile field' USING ERRCODE='42501'; END IF;
  IF NEW.is_active IS DISTINCT FROM OLD.is_active AND NOT public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]) THEN RAISE EXCEPTION 'Only administrators manage staff activation' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_profile_fields BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();
CREATE FUNCTION public.create_user_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN INSERT INTO public.profiles(id,email) VALUES(NEW.id,NEW.email); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.create_user_profile() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER create_news_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_user_profile();
INSERT INTO public.profiles(id,email) SELECT id,email FROM auth.users ON CONFLICT(id) DO NOTHING;

CREATE TABLE public.categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name_hi text NOT NULL, name_en text NOT NULL,
 slug text NOT NULL UNIQUE, description_hi text, description_en text,
 display_order integer NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_public ON public.categories FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY categories_staff_read ON public.categories FOR SELECT TO authenticated USING (public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY categories_manage ON public.categories FOR ALL TO authenticated USING (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.tags (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name_hi text NOT NULL, name_en text NOT NULL, slug text NOT NULL UNIQUE,
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tags TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tags TO authenticated;
GRANT ALL ON public.tags TO service_role;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY tags_public ON public.tags FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY tags_staff_read ON public.tags FOR SELECT TO authenticated USING (public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY tags_manage ON public.tags FOR ALL TO authenticated USING (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.authors (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 name_hi text NOT NULL, name_en text NOT NULL, slug text NOT NULL UNIQUE,
 bio_hi text, bio_en text, avatar_url text, designation text, is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT(id,name_hi,name_en,slug,bio_hi,bio_en,avatar_url,designation,is_active,created_at,updated_at) ON public.authors TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.authors TO authenticated;
GRANT ALL ON public.authors TO service_role;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
CREATE POLICY authors_public ON public.authors FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY authors_staff_read ON public.authors FOR SELECT TO authenticated USING (public.has_staff_role(ARRAY['journalist','editor','admin','super_admin']::public.app_role[]));
CREATE POLICY authors_manage ON public.authors FOR ALL TO authenticated USING (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.articles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), translation_group_id uuid NOT NULL DEFAULT gen_random_uuid(),
 language text NOT NULL CHECK(language IN ('hi','en')), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 500),
 subtitle text, slug text NOT NULL CHECK(length(slug) BETWEEN 1 AND 300), excerpt text, content jsonb NOT NULL DEFAULT '[]'::jsonb,
 featured_image text, image_caption text, image_credit text,
 category_id uuid NOT NULL REFERENCES public.categories(id), author_id uuid REFERENCES public.authors(id) ON DELETE SET NULL,
 status public.article_status NOT NULL DEFAULT 'draft', is_featured boolean NOT NULL DEFAULT false,
 seo_title text, seo_description text, og_image text, published_at timestamptz, scheduled_at timestamptz,
 created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id), updated_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(language,slug), UNIQUE(translation_group_id,language)
);
GRANT SELECT ON public.articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY articles_public ON public.articles FOR SELECT TO anon, authenticated USING (status='published' AND published_at<=now() AND (scheduled_at IS NULL OR scheduled_at<=now()));
CREATE POLICY articles_owner_read ON public.articles FOR SELECT TO authenticated USING (created_by=auth.uid() AND public.has_staff_role(ARRAY['journalist']::public.app_role[]));
CREATE POLICY articles_editor_read ON public.articles FOR SELECT TO authenticated USING (public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));
CREATE POLICY articles_journalist_insert ON public.articles FOR INSERT TO authenticated WITH CHECK (created_by=auth.uid() AND updated_by=auth.uid() AND status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[]));
CREATE POLICY articles_journalist_update ON public.articles FOR UPDATE TO authenticated USING (created_by=auth.uid() AND status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[])) WITH CHECK (created_by=auth.uid() AND updated_by=auth.uid() AND status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[]));
CREATE POLICY articles_editor_insert ON public.articles FOR INSERT TO authenticated WITH CHECK (created_by=auth.uid() AND updated_by=auth.uid() AND public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));
CREATE POLICY articles_editor_update ON public.articles FOR UPDATE TO authenticated USING (public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[])) WITH CHECK (updated_by=auth.uid() AND public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));
CREATE POLICY articles_admin_delete ON public.articles FOR DELETE TO authenticated USING (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE FUNCTION public.validate_article() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='UPDATE' AND current_user IN ('anon','authenticated') AND (NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.id IS DISTINCT FROM OLD.id) THEN RAISE EXCEPTION 'Article ownership is immutable' USING ERRCODE='42501'; END IF;
 IF NEW.status='published' AND (NEW.published_at IS NULL OR NEW.published_at>now() OR NEW.scheduled_at>now()) THEN RAISE EXCEPTION 'Published article must have a nonfuture publication time'; END IF;
 IF NEW.status='scheduled' AND NEW.scheduled_at IS NULL THEN RAISE EXCEPTION 'Scheduled article needs scheduled_at'; END IF;
 IF NEW.featured_image ~ '(^/|://|\.\.)' OR NEW.og_image ~ '(^/|://|\.\.)' THEN RAISE EXCEPTION 'Store relative media paths, not URLs'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_news_article BEFORE INSERT OR UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.validate_article();

CREATE TABLE public.article_tags (
 article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
 tag_id uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE, PRIMARY KEY(article_id,tag_id)
);
GRANT SELECT ON public.article_tags TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.article_tags TO authenticated;
GRANT ALL ON public.article_tags TO service_role;
ALTER TABLE public.article_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY article_tags_public ON public.article_tags FOR SELECT TO anon,authenticated USING (EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id) AND EXISTS(SELECT 1 FROM public.tags t WHERE t.id=tag_id));
CREATE POLICY article_tags_manage ON public.article_tags FOR ALL TO authenticated USING (public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]) OR EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id AND a.created_by=auth.uid() AND a.status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[]))) WITH CHECK (public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]) OR EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id AND a.created_by=auth.uid() AND a.status IN ('draft','in_review') AND public.has_staff_role(ARRAY['journalist']::public.app_role[])));

CREATE TABLE public.breaking_news (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), text_hi text NOT NULL, text_en text, link text,
 is_active boolean NOT NULL DEFAULT true, display_order integer NOT NULL DEFAULT 0,
 starts_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(expires_at IS NULL OR expires_at>starts_at), CHECK(link IS NULL OR link ~ '^/[^/]' OR link ~ '^https://')
);
GRANT SELECT ON public.breaking_news TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.breaking_news TO authenticated;
GRANT ALL ON public.breaking_news TO service_role;
ALTER TABLE public.breaking_news ENABLE ROW LEVEL SECURITY;
CREATE POLICY breaking_public ON public.breaking_news FOR SELECT TO anon,authenticated USING (is_active AND starts_at<=now() AND (expires_at IS NULL OR expires_at>now()));
CREATE POLICY breaking_manage ON public.breaking_news FOR ALL TO authenticated USING (public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.article_views (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
 viewed_at timestamptz NOT NULL DEFAULT now(), anonymous_session_id uuid
);
GRANT SELECT ON public.article_views TO authenticated;
GRANT ALL ON public.article_views TO service_role;
ALTER TABLE public.article_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY views_staff_read ON public.article_views FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));

CREATE TABLE public.contact_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
 email text NOT NULL CHECK(length(email)<=254 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
 subject text NOT NULL CHECK(length(subject) BETWEEN 1 AND 200), message text NOT NULL CHECK(length(message) BETWEEN 1 AND 5000),
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','read','resolved','spam')), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY contact_admin_read ON public.contact_messages FOR SELECT TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE POLICY contact_admin_update ON public.contact_messages FOR UPDATE TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));
CREATE POLICY contact_admin_delete ON public.contact_messages FOR DELETE TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE TABLE public.site_settings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), setting_key text NOT NULL UNIQUE, setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY settings_manage ON public.site_settings FOR ALL TO authenticated USING(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[])) WITH CHECK(public.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]));

CREATE FUNCTION public.record_article_view(_article_id uuid, _session_id uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.articles WHERE id=_article_id AND status='published' AND published_at<=now() AND (scheduled_at IS NULL OR scheduled_at<=now())) THEN RAISE EXCEPTION 'Article unavailable' USING ERRCODE='42501'; END IF;
 IF _session_id IS NOT NULL THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(_article_id::text||_session_id::text,0));
  IF EXISTS(SELECT 1 FROM public.article_views WHERE article_id=_article_id AND anonymous_session_id=_session_id AND viewed_at>now()-interval '30 minutes') THEN RETURN; END IF;
 END IF;
 INSERT INTO public.article_views(article_id,anonymous_session_id) VALUES(_article_id,_session_id);
END $$;
REVOKE ALL ON FUNCTION public.record_article_view(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_article_view(uuid,uuid) TO anon,authenticated,service_role;
CREATE FUNCTION public.submit_contact_message(_name text,_email text,_subject text,_message text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM public.contact_messages WHERE email=lower(trim(_email)) AND created_at>now()-interval '1 minute') THEN RAISE EXCEPTION 'Please wait before sending another message'; END IF;
 INSERT INTO public.contact_messages(name,email,subject,message) VALUES(trim(_name),lower(trim(_email)),trim(_subject),trim(_message));
END $$;
REVOKE ALL ON FUNCTION public.submit_contact_message(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_contact_message(text,text,text,text) TO anon,authenticated,service_role;

CREATE FUNCTION public.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER touch_profiles BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_categories BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_authors BEFORE UPDATE ON public.authors FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_articles BEFORE UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_breaking BEFORE UPDATE ON public.breaking_news FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_settings BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX articles_public_date ON public.articles(published_at DESC) WHERE status='published';
CREATE INDEX articles_category_date ON public.articles(category_id,published_at DESC);
CREATE INDEX articles_author ON public.articles(author_id);
CREATE INDEX articles_owner ON public.articles(created_by,status);
CREATE INDEX articles_updated_by ON public.articles(updated_by);
CREATE INDEX articles_schedule ON public.articles(scheduled_at) WHERE status='scheduled';
CREATE INDEX authors_profile ON public.authors(profile_id);
CREATE INDEX article_tags_tag ON public.article_tags(tag_id);
CREATE INDEX breaking_window ON public.breaking_news(starts_at,expires_at) WHERE is_active;
CREATE INDEX article_views_article_time ON public.article_views(article_id,viewed_at DESC);
CREATE INDEX article_views_session ON public.article_views(article_id,anonymous_session_id,viewed_at DESC);
CREATE INDEX contact_email_time ON public.contact_messages(email,created_at DESC);
CREATE INDEX contact_status_time ON public.contact_messages(status,created_at DESC);
COMMENT ON TABLE public.user_roles IS 'Trusted staff authorization. No role is taken from editable user metadata; profiles intentionally have no role column.';
COMMENT ON TABLE public.articles IS 'Each translation publishes independently; translation_group_id joins language versions. Media fields store paths in the private news-media bucket.';
COMMENT ON TABLE public.site_settings IS 'Administrative non-secret settings only. Never store credentials here.';