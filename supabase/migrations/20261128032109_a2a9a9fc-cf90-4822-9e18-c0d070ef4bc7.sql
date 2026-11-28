ALTER TABLE public.articles ADD COLUMN search_vector tsvector GENERATED ALWAYS AS (to_tsvector('simple'::regconfig,coalesce(title,'')||' '||coalesce(subtitle,'')||' '||coalesce(excerpt,'')||' '||coalesce(content::text,''))) STORED;
CREATE INDEX articles_full_search_idx ON public.articles USING gin(search_vector);
GRANT SELECT(search_vector) ON public.articles TO anon;
CREATE FUNCTION private.track_contact_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN PERFORM private.count_activity('contact_submitted'); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.track_contact_activity() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER contact_activity_counts AFTER INSERT ON public.contact_messages FOR EACH ROW EXECUTE FUNCTION private.track_contact_activity();
CREATE OR REPLACE FUNCTION public.record_public_activity(_slot integer,_activity text) RETURNS boolean LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF _activity<>'reader_search' THEN RAISE EXCEPTION 'Unsupported activity'; END IF;
 IF NOT public.allow_public_request('view',_slot) THEN RETURN false; END IF;
 PERFORM private.count_activity(_activity); RETURN true; END $$;