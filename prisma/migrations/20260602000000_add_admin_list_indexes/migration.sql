-- PostComment: admin comments list filters by status globally (no postId),
-- which the existing postId-led composite index does not cover.
CREATE INDEX IF NOT EXISTS "PostComment_status_createdAt_idx" ON "PostComment"("status", "createdAt" DESC);

-- Order: default admin list has no status filter and sorts by createdAt desc.
CREATE INDEX IF NOT EXISTS "Order_createdAt_idx" ON "Order"("createdAt" DESC);
