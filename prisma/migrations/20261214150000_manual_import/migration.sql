CREATE TABLE "ManualOffer" (
  "id" TEXT PRIMARY KEY,
  "offerId" TEXT NOT NULL,
  "variant" TEXT NOT NULL,
  "productId" TEXT NOT NULL UNIQUE REFERENCES "Product"("id") ON DELETE CASCADE,
  "metadata" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("offerId", "variant")
);
CREATE TABLE "ManualOfferImage" (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "contentType" TEXT NOT NULL,
  "content" BYTEA NOT NULL
);
CREATE INDEX "ManualOfferImage_productId_idx" ON "ManualOfferImage"("productId");
