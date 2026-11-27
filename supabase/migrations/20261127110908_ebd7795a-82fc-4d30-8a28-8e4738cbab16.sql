CREATE TABLE public.daily_activity_counts(
 activity_date date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
 activity text NOT NULL CHECK (activity IN ('article_created','article_submitted','article_published','contact_submitted','reader_search')),
 event_count bigint NOT NULL DEFAULT 0 CHECK (event_count>=0),
 PRIMARY KEY(activity_date,activity));
GRANT SELECT ON public.daily_activity_counts TO authenticated;
GRANT ALL ON public.daily_activity_counts TO service_role;
ALTER TABLE public.daily_activity_counts ENABLE ROW LEVEL SECURITY;
CREATE POLICY activity_editorial_read ON public.daily_activity_counts FOR SELECT TO authenticated USING (private.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]));

CREATE FUNCTION private.count_activity(_activity text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 INSERT INTO public.daily_activity_counts(activity_date,activity,event_count) VALUES((now() AT TIME ZONE 'UTC')::date,_activity,1)
 ON CONFLICT(activity_date,activity) DO UPDATE SET event_count=public.daily_activity_counts.event_count+1 $$;
REVOKE ALL ON FUNCTION private.count_activity(text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.track_article_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 IF TG_OP='INSERT' THEN PERFORM private.count_activity('article_created'); END IF;
 IF NEW.status='in_review' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'in_review') THEN PERFORM private.count_activity('article_submitted'); END IF;
 IF NEW.status='published' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN PERFORM private.count_activity('article_published'); END IF;
 RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.track_article_activity() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER article_activity_counts AFTER INSERT OR UPDATE OF status ON public.articles FOR EACH ROW EXECUTE FUNCTION private.track_article_activity();

CREATE FUNCTION public.record_public_activity(_slot integer,_activity text) RETURNS boolean LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF _activity NOT IN ('contact_submitted','reader_search') THEN RAISE EXCEPTION 'Unsupported activity'; END IF;
 IF _activity='reader_search' AND NOT public.allow_public_request('view',_slot) THEN RETURN false; END IF;
 PERFORM private.count_activity(_activity); RETURN true; END $$;
REVOKE ALL ON FUNCTION public.record_public_activity(integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_public_activity(integer,text) TO service_role;
GRANT USAGE ON SCHEMA private TO service_role;
GRANT EXECUTE ON FUNCTION private.count_activity(text) TO service_role;

CREATE FUNCTION public.editorial_activity(_from date,_to date) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path='' AS $$ BEGIN
 IF NOT private.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]) OR _to<_from OR _to-_from>90 THEN RAISE EXCEPTION 'Editorial access and a ninety-day range required'; END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('activity',activity,'count',total)) FROM (SELECT activity,sum(event_count)::bigint total FROM public.daily_activity_counts WHERE activity_date BETWEEN _from AND _to GROUP BY activity) x),'[]'::jsonb); END $$;
REVOKE ALL ON FUNCTION public.editorial_activity(date,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.editorial_activity(date,date) TO authenticated;