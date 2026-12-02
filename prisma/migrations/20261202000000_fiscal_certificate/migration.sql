CREATE TABLE "FiscalCertificate" (
  "companyId" UUID NOT NULL,
  "certificateCiphertext" BYTEA NOT NULL,
  "certificateIv" BYTEA NOT NULL,
  "certificateTag" BYTEA NOT NULL,
  "certificateName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FiscalCertificate_pkey" PRIMARY KEY ("companyId")
);

ALTER TABLE "FiscalCertificate"
  ADD CONSTRAINT "FiscalCertificate_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
