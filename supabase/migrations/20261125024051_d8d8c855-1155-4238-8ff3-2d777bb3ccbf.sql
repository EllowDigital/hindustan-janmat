ALTER TABLE public.site_settings ADD COLUMN logo_media_id uuid REFERENCES public.media_assets(id) ON DELETE RESTRICT, ADD COLUMN favicon_media_id uuid REFERENCES public.media_assets(id) ON DELETE RESTRICT;
CREATE INDEX site_settings_logo_idx ON public.site_settings(logo_media_id);
CREATE INDEX site_settings_favicon_idx ON public.site_settings(favicon_media_id);
GRANT SELECT(setting_key,setting_value,logo_media_id,favicon_media_id) ON public.site_settings TO anon;
CREATE POLICY publication_settings_public ON public.site_settings FOR SELECT TO anon USING(setting_key='publication');
CREATE TRIGGER site_logo_ready BEFORE INSERT OR UPDATE OF logo_media_id ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.validate_media_reference('logo_media_id');
CREATE TRIGGER site_favicon_ready BEFORE INSERT OR UPDATE OF favicon_media_id ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.validate_media_reference('favicon_media_id');
CREATE POLICY branding_media_public ON public.media_assets FOR SELECT TO anon,authenticated USING(status='ready' AND EXISTS(SELECT 1 FROM public.site_settings s WHERE s.setting_key='publication' AND (s.logo_media_id=media_assets.id OR s.favicon_media_id=media_assets.id)));
CREATE OR REPLACE FUNCTION public.begin_media_deletion(_id uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 PERFORM 1 FROM public.media_assets WHERE id=_id AND status IN ('ready','deleting') FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Asset unavailable'; END IF;
 IF EXISTS(SELECT 1 FROM public.articles WHERE featured_media_id=_id OR social_media_id=_id) OR EXISTS(SELECT 1 FROM public.article_media WHERE media_asset_id=_id) OR EXISTS(SELECT 1 FROM public.authors WHERE avatar_media_id=_id) OR EXISTS(SELECT 1 FROM public.profiles WHERE avatar_media_id=_id) OR EXISTS(SELECT 1 FROM public.site_settings WHERE logo_media_id=_id OR favicon_media_id=_id) THEN RAISE EXCEPTION 'Asset is referenced'; END IF;
 UPDATE public.media_assets SET status='deleting' WHERE id=_id;
END; $$;
CREATE FUNCTION public.protect_branding_media() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF OLD.status='ready' AND NEW.status<>'ready' AND EXISTS(SELECT 1 FROM public.site_settings WHERE logo_media_id=OLD.id OR favicon_media_id=OLD.id) THEN RAISE EXCEPTION 'Branding media is referenced'; END IF; RETURN NEW;
END; $$;
CREATE TRIGGER protect_branding_media BEFORE UPDATE OF status ON public.media_assets FOR EACH ROW EXECUTE FUNCTION public.protect_branding_media();