import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/public-client";

export const attachStaffBearer = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await supabase.auth.getSession();
  return next({
    headers: data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {},
  });
});
