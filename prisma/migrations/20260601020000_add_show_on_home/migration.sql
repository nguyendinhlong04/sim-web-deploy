-- Homepage visibility toggle for SIM products and catalog products.
-- Existing rows default to visible so the current homepage selection is preserved;
-- admins can now switch individual products off from the list pages.
ALTER TABLE "SimProduct" ADD COLUMN IF NOT EXISTS "showOnHome" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "showOnHome" BOOLEAN NOT NULL DEFAULT true;
