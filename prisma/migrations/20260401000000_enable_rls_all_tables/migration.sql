-- Enable Row Level Security on all public tables exposed to PostgREST.
-- The Prisma connection uses the table-owner role, which bypasses RLS.
-- No SELECT/INSERT/UPDATE/DELETE policies are added, so the Supabase
-- anon and authenticated roles (used by PostgREST) will be denied access.

DO $$ DECLARE t text;
BEGIN
  FOR t IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
