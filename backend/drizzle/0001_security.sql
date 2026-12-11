-- Security layer. Expects the Supabase-provided auth.users table and the
-- anon / authenticated roles (tests create equivalents in test/support/auth-stub.sql).

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_id_auth_users_fk
  FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE;
--> statement-breakpoint
-- Every new auth user gets a customer profile. The role is never read from user-supplied metadata.
CREATE FUNCTION public.handle_new_auth_user() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, role)
  VALUES (
    NEW.id,
    left(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'name'), ''), split_part(NEW.email, '@', 1)), 100),
    lower(NEW.email),
    'customer'
  );
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
--> statement-breakpoint
-- Least-privileged role used by the Express API. Enable login once, by hand:
--   ALTER ROLE app_api WITH LOGIN PASSWORD '<strong password>';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
    CREATE ROLE app_api NOLOGIN;
  END IF;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON public.profiles, public.events, public.bookings FROM anon, authenticated;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO app_api;
--> statement-breakpoint
GRANT SELECT ON public.profiles TO app_api;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO app_api;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON public.bookings TO app_api;
--> statement-breakpoint
GRANT SELECT ON public.profiles, public.events, public.bookings TO authenticated;
--> statement-breakpoint
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY profiles_api_read ON public.profiles FOR SELECT TO app_api USING (true);
--> statement-breakpoint
CREATE POLICY events_api_all ON public.events FOR ALL TO app_api USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY bookings_api_all ON public.bookings FOR ALL TO app_api USING (true) WITH CHECK (true);
--> statement-breakpoint
-- Direct Supabase (PostgREST) access: read-only, and only a user's own private rows.
CREATE POLICY profiles_read_own ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
--> statement-breakpoint
CREATE POLICY events_read_all ON public.events FOR SELECT TO authenticated USING (true);
--> statement-breakpoint
CREATE POLICY bookings_read_own ON public.bookings FOR SELECT TO authenticated USING (user_id = auth.uid());
