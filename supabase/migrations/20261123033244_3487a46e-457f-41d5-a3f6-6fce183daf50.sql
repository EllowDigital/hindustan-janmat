CREATE TABLE public.public_request_buckets(operation text NOT NULL CHECK(operation IN ('contact','view')),slot integer NOT NULL CHECK(slot>=0 AND slot<8192),window_at timestamptz NOT NULL,request_count integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(operation,slot));
REVOKE ALL ON public.public_request_buckets FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.public_request_buckets TO service_role;
ALTER TABLE public.public_request_buckets ENABLE ROW LEVEL SECURITY;
CREATE POLICY deny_client_rate_access ON public.public_request_buckets FOR ALL TO anon,authenticated USING(false) WITH CHECK(false);
CREATE TRIGGER touch_public_request_buckets BEFORE UPDATE ON public.public_request_buckets FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE FUNCTION public.allow_public_request(_operation text,_slot integer) RETURNS boolean LANGUAGE plpgsql SET search_path='' AS $$
DECLARE count_value integer; threshold integer;
BEGIN
 threshold=CASE WHEN _operation='contact' THEN 3 WHEN _operation='view' THEN 120 ELSE 0 END;
 IF threshold=0 THEN RAISE EXCEPTION 'Invalid operation'; END IF;
 INSERT INTO public.public_request_buckets(operation,slot,window_at,request_count) VALUES(_operation,_slot,date_trunc('hour',now()),1)
 ON CONFLICT(operation,slot) DO UPDATE SET window_at=date_trunc('hour',now()),request_count=CASE WHEN public.public_request_buckets.window_at=date_trunc('hour',now()) THEN least(public.public_request_buckets.request_count+1,threshold+1) ELSE 1 END
 RETURNING request_count INTO count_value;
 RETURN count_value<=threshold;
END; $$;
REVOKE ALL ON FUNCTION public.allow_public_request(text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.allow_public_request(text,integer) TO service_role;
CREATE FUNCTION public.submit_public_contact(_slot integer,_name text,_email text,_subject text,_message text) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF length(trim(_name)) NOT BETWEEN 1 AND 200 OR length(_email)>254 OR _email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(trim(_subject)) NOT BETWEEN 1 AND 300 OR length(trim(_message)) NOT BETWEEN 10 AND 5000 THEN RAISE EXCEPTION 'Invalid message'; END IF;
 IF NOT public.allow_public_request('contact',_slot) THEN RAISE EXCEPTION 'Too many messages'; END IF;
 INSERT INTO public.contact_messages(name,email,subject,message,status) VALUES(trim(_name),lower(trim(_email)),trim(_subject),trim(_message),'new');
END; $$;
REVOKE ALL ON FUNCTION public.submit_public_contact(integer,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_public_contact(integer,text,text,text,text) TO service_role;
CREATE FUNCTION public.record_public_view(_slot integer,_article uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT public.allow_public_request('view',_slot) THEN RETURN; END IF;
 PERFORM public.increment_article_view(_article);
END; $$;
REVOKE ALL ON FUNCTION public.record_public_view(integer,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_public_view(integer,uuid) TO service_role;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE INDEX IF NOT EXISTS articles_title_search_idx ON public.articles USING gin(title extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS articles_excerpt_search_idx ON public.articles USING gin(excerpt extensions.gin_trgm_ops);