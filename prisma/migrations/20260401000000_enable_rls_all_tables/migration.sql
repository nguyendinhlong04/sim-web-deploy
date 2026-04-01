-- Enable Row Level Security on all public tables exposed to PostgREST.
-- The Prisma connection uses the table-owner role, which bypasses RLS.
-- No SELECT/INSERT/UPDATE/DELETE policies are added, so the Supabase
-- anon and authenticated roles (used by PostgREST) will be denied access.

ALTER TABLE public."_prisma_migrations"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."User"                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Post"                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PostTranslation"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Visitor"                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Page"                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PageTranslation"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SimProduct"                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SimProductTranslation"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SimProductMedia"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SimProductInfo"              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SimProductInfoTranslation"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."LandingSection"              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."LandingSectionTranslation"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ChatConversation"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ChatMessage"                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ChatGreeting"                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ChatCannedResponse"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SiteConfig"                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Order"                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."OrderItem"                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductCategory"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductCategoryTranslation"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Product"                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductTranslation"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductMedia"                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductSpec"                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductVariant"              ENABLE ROW LEVEL SECURITY;
