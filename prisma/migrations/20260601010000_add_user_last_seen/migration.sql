-- Agent presence heartbeat: track when an admin/agent was last active so the
-- chat widget can show "online" without a persistent socket connection.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastSeenAt" TIMESTAMP(3);
