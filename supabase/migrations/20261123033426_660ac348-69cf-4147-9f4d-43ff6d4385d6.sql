CREATE FUNCTION public.editorial_analytics(_from date,_to date) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF NOT private.has_staff_role(ARRAY['editor','admin','super_admin']::public.app_role[]) OR _to<_from OR _to-_from>90 THEN RAISE EXCEPTION 'Editorial access and a ninety-day range required'; END IF;
 SELECT jsonb_build_object(
 'daily',coalesce((SELECT jsonb_agg(x ORDER BY x.date) FROM (SELECT view_date::text date,sum(view_count)::bigint views FROM public.article_view_stats WHERE view_date BETWEEN _from AND _to GROUP BY view_date)x),'[]'::jsonb),
 'top',coalesce((SELECT jsonb_agg(x) FROM (SELECT a.id,a.title,a.category_id,sum(s.view_count)::bigint views FROM public.article_view_stats s JOIN public.articles a ON a.id=s.article_id WHERE s.view_date BETWEEN _from AND _to GROUP BY a.id,a.title,a.category_id ORDER BY sum(s.view_count) DESC LIMIT 20)x),'[]'::jsonb),
 'categories',coalesce((SELECT jsonb_agg(x) FROM (SELECT c.id,c.name_hi,c.name_en,sum(s.view_count)::bigint views FROM public.article_view_stats s JOIN public.articles a ON a.id=s.article_id JOIN public.categories c ON c.id=a.category_id WHERE s.view_date BETWEEN _from AND _to GROUP BY c.id,c.name_hi,c.name_en ORDER BY sum(s.view_count) DESC LIMIT 20)x),'[]'::jsonb),
 'publication',coalesce((SELECT jsonb_agg(x ORDER BY x.date) FROM (SELECT (published_at AT TIME ZONE 'UTC')::date::text date,count(*)::integer articles FROM public.articles WHERE published_at>=_from::timestamptz AND published_at<(_to+1)::timestamptz AND status='published' GROUP BY (published_at AT TIME ZONE 'UTC')::date)x),'[]'::jsonb)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.editorial_analytics(date,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.editorial_analytics(date,date) TO authenticated;
CREATE FUNCTION public.editorial_total_views() RETURNS bigint LANGUAGE sql STABLE SET search_path='' AS $$ SELECT coalesce(sum(view_count),0)::bigint FROM public.article_view_stats $$;
REVOKE ALL ON FUNCTION public.editorial_total_views() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.editorial_total_views() TO authenticated;