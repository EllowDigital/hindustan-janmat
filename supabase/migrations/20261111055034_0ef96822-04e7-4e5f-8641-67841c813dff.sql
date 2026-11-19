CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon,authenticated,service_role;
ALTER FUNCTION public.has_staff_role(public.app_role[]) SET SCHEMA private;
ALTER FUNCTION public.can_manage_role(uuid,public.app_role) SET SCHEMA private;
ALTER FUNCTION public.record_article_view(uuid,uuid) SET SCHEMA private;
ALTER FUNCTION public.submit_contact_message(text,text,text,text) SET SCHEMA private;
REVOKE ALL ON FUNCTION private.has_staff_role(public.app_role[]) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION private.can_manage_role(uuid,public.app_role) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION private.has_staff_role(public.app_role[]),private.can_manage_role(uuid,public.app_role) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION private.can_manage_role(_user uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT private.has_staff_role(ARRAY['super_admin']::public.app_role[]) OR (
 private.has_staff_role(ARRAY['admin']::public.app_role[]) AND _user<>(SELECT auth.uid())
 AND _role IN ('journalist','editor') AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user AND role IN ('admin','super_admin')));
$$;
CREATE OR REPLACE FUNCTION public.protect_profile_fields() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF current_user IN ('anon','authenticated') THEN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.email IS DISTINCT FROM OLD.email OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'Protected profile field' USING ERRCODE='42501'; END IF;
  IF NEW.is_active IS DISTINCT FROM OLD.is_active AND NOT private.has_staff_role(ARRAY['admin','super_admin']::public.app_role[]) THEN RAISE EXCEPTION 'Only administrators manage staff activation' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION public.record_article_view(_article_id uuid, _session_id uuid DEFAULT NULL) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT private.record_article_view(_article_id,_session_id); $$;
CREATE FUNCTION public.submit_contact_message(_name text,_email text,_subject text,_message text) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT private.submit_contact_message(_name,_email,_subject,_message); $$;
REVOKE ALL ON FUNCTION public.record_article_view(uuid,uuid),public.submit_contact_message(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_article_view(uuid,uuid),public.submit_contact_message(text,text,text,text) TO anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.create_user_profile() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.touch_updated_at(),public.protect_profile_fields(),public.validate_article() FROM PUBLIC,anon,authenticated;
COMMENT ON SCHEMA private IS 'Not exposed via PostgREST. Fixed-search-path security helpers are callable only for policy checks and bounded visitor operations.';