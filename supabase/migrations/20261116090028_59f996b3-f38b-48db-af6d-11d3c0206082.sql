CREATE OR REPLACE FUNCTION public.publish_due_articles() RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$ DECLARE a record; done integer=0; BEGIN
 FOR a IN SELECT id,scheduled_at FROM public.articles WHERE status='scheduled' AND scheduled_at<=now() ORDER BY scheduled_at LIMIT 100 FOR UPDATE SKIP LOCKED LOOP
  BEGIN UPDATE public.articles SET status='published',published_at=a.scheduled_at WHERE id=a.id;done=done+1; EXCEPTION WHEN OTHERS THEN CONTINUE; END;
 END LOOP; RETURN done;END $$;
REVOKE ALL ON FUNCTION public.publish_due_articles() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.publish_due_articles() TO service_role;
CREATE FUNCTION public.begin_media_deletion(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$ BEGIN
 PERFORM 1 FROM public.media_assets WHERE id=_id AND status IN ('ready','deleting') FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Asset unavailable'; END IF;
 IF EXISTS(SELECT 1 FROM public.articles WHERE featured_media_id=_id OR social_media_id=_id) OR EXISTS(SELECT 1 FROM public.article_media WHERE media_asset_id=_id) OR EXISTS(SELECT 1 FROM public.authors WHERE avatar_media_id=_id) OR EXISTS(SELECT 1 FROM public.profiles WHERE avatar_media_id=_id) THEN RAISE EXCEPTION 'Asset is referenced'; END IF;
 UPDATE public.media_assets SET status='deleting' WHERE id=_id;
END $$;
REVOKE ALL ON FUNCTION public.begin_media_deletion(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.begin_media_deletion(uuid) TO service_role;
NOTIFY pgrst,'reload schema';