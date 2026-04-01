-- Post: status + publishedAt for listing queries, authorId FK
CREATE INDEX "Post_status_publishedAt_idx" ON "Post"("status", "publishedAt" DESC);
CREATE INDEX "Post_authorId_idx" ON "Post"("authorId");

-- SimProduct: status + sort for catalog listing
CREATE INDEX "SimProduct_status_sortOrder_createdAt_idx" ON "SimProduct"("status", "sortOrder", "createdAt" DESC);

-- SimProductMedia: FK + sort
CREATE INDEX "SimProductMedia_productId_sortOrder_idx" ON "SimProductMedia"("productId", "sortOrder");

-- SimProductInfo: FK + sort
CREATE INDEX "SimProductInfo_productId_sortOrder_idx" ON "SimProductInfo"("productId", "sortOrder");

-- ProductCategory: status + sort, parentId FK
CREATE INDEX "ProductCategory_status_sortOrder_idx" ON "ProductCategory"("status", "sortOrder");
CREATE INDEX "ProductCategory_parentId_idx" ON "ProductCategory"("parentId");

-- Product: category + status + sort (per-category listing), status + sort + date (global listing), brand (filter)
CREATE INDEX "Product_categoryId_status_sortOrder_idx" ON "Product"("categoryId", "status", "sortOrder");
CREATE INDEX "Product_status_sortOrder_createdAt_idx" ON "Product"("status", "sortOrder", "createdAt" DESC);
CREATE INDEX "Product_brand_idx" ON "Product"("brand");

-- ProductMedia: FK + sort
CREATE INDEX "ProductMedia_productId_sortOrder_idx" ON "ProductMedia"("productId", "sortOrder");

-- ProductSpec: FK
CREATE INDEX "ProductSpec_productId_idx" ON "ProductSpec"("productId");

-- ProductVariant: FK + sort
CREATE INDEX "ProductVariant_productId_sortOrder_idx" ON "ProductVariant"("productId", "sortOrder");

-- Order: status + date for admin listing
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt" DESC);

-- OrderItem: FK
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- LandingSection: status + sort
CREATE INDEX "LandingSection_status_sortOrder_idx" ON "LandingSection"("status", "sortOrder");

-- ChatConversation: status + updated (agent dashboard), assignedTo FK, visitorId lookup
CREATE INDEX "ChatConversation_status_updatedAt_idx" ON "ChatConversation"("status", "updatedAt" DESC);
CREATE INDEX "ChatConversation_assignedTo_idx" ON "ChatConversation"("assignedTo");
CREATE INDEX "ChatConversation_visitorId_idx" ON "ChatConversation"("visitorId");

-- ChatMessage: FK + time ordering
CREATE INDEX "ChatMessage_conversationId_createdAt_idx" ON "ChatMessage"("conversationId", "createdAt");
