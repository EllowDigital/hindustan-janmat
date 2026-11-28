CREATE TABLE public.staff_bootstrap (id boolean PRIMARY KEY DEFAULT true CHECK (id), claim_id uuid, claimed_at timestamptz, completed_user_id uuid REFERENCES auth.users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON public.staff_bootstrap FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.staff_bootstrap TO service_role;
ALTER TABLE public.staff_bootstrap ENABLE ROW LEVEL SECURITY;
INSERT INTO public.staff_bootstrap(id) VALUES(true);
CREATE TRIGGER touch_staff_bootstrap BEFORE UPDATE ON public.staff_bootstrap FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE FUNCTION public.claim_staff_bootstrap() RETURNS uuid LANGUAGE plpgsql SET search_path='' AS $$
DECLARE token uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(827346219);
 IF EXISTS(SELECT 1 FROM public.user_roles) OR EXISTS(SELECT 1 FROM public.staff_bootstrap WHERE completed_user_id IS NOT NULL) THEN RAISE EXCEPTION 'Setup is closed'; END IF;
 IF EXISTS(SELECT 1 FROM public.staff_bootstrap WHERE claimed_at>now()-interval '10 minutes') THEN RAISE EXCEPTION 'Please wait before retrying'; END IF;
 token=gen_random_uuid();
 UPDATE public.staff_bootstrap SET claim_id=token,claimed_at=now() WHERE id=true;
 RETURN token;
END; $$;
REVOKE ALL ON FUNCTION public.claim_staff_bootstrap() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_staff_bootstrap() TO service_role;
CREATE FUNCTION public.complete_staff_bootstrap(_claim uuid,_user uuid,_email text) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(827346219);
 IF EXISTS(SELECT 1 FROM public.user_roles) THEN RAISE EXCEPTION 'Setup is closed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.staff_bootstrap WHERE id=true AND claim_id=_claim AND completed_user_id IS NULL AND claimed_at>now()-interval '10 minutes') THEN RAISE EXCEPTION 'Setup reservation expired'; END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=_user AND lower(email)=lower(_email) AND invited_at IS NOT NULL) THEN RAISE EXCEPTION 'Invited identity required'; END IF;
 UPDATE public.profiles SET is_active=true,full_name='Testing Administrator' WHERE id=_user;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profile missing'; END IF;
 INSERT INTO public.user_roles(user_id,role) VALUES(_user,'super_admin');
 UPDATE public.staff_bootstrap SET completed_user_id=_user WHERE id=true;
 INSERT INTO public.audit_logs(actor_id,action,entity_type,entity_id) VALUES(_user,'first_admin_invited','profiles',_user);
END; $$;
REVOKE ALL ON FUNCTION public.complete_staff_bootstrap(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_staff_bootstrap(uuid,uuid,text) TO service_role;