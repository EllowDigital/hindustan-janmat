ALTER FUNCTION public.complete_staff_bootstrap(uuid,uuid,text) SECURITY DEFINER;
REVOKE ALL ON FUNCTION public.complete_staff_bootstrap(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_staff_bootstrap(uuid,uuid,text) TO service_role;