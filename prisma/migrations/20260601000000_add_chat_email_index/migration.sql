-- ChatConversation: look up a returning customer's conversation by email
-- (visitorId/IP changes across devices, so email is the stable key).
CREATE INDEX IF NOT EXISTS "ChatConversation_visitorEmail_idx" ON "ChatConversation"("visitorEmail");
