-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- CreateIndex
CREATE INDEX "Product_inStock_sortOrder_idx" ON "Product"("inStock", "sortOrder");
