-- AlterEnum
ALTER TYPE "JobKind" ADD VALUE 'SEND_EMAIL';

-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "submission_number" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "beneficiaries" ADD COLUMN     "created_by" UUID,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "beneficiary_links" ADD COLUMN     "decision_reason_encrypted" TEXT,
ADD COLUMN     "verified_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "command_receipts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "entity_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "body_hash" TEXT NOT NULL,
    "result" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "command_receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbound_emails" (
    "id" UUID NOT NULL,
    "recipient_encrypted" TEXT NOT NULL,
    "body_encrypted" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "sent_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outbound_emails_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "command_receipts_user_id_action_entity_id_key_key" ON "command_receipts"("user_id", "action", "entity_id", "key");

-- CreateIndex
CREATE INDEX "beneficiaries_created_by_idx" ON "beneficiaries"("created_by");

-- AddForeignKey
ALTER TABLE "beneficiaries" ADD CONSTRAINT "beneficiaries_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "command_receipts" ADD CONSTRAINT "command_receipts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE applications ADD CONSTRAINT valid_submission_number CHECK (submission_number >= 0);
ALTER TABLE beneficiaries ADD CONSTRAINT valid_beneficiary_version CHECK (version >= 1);
CREATE FUNCTION protect_submitted_document() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE submitted integer;
BEGIN
  SELECT submission_number INTO submitted FROM applications WHERE id=OLD.application_id;
  IF OLD.version <= submitted THEN RAISE EXCEPTION 'immutable_submitted_document'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER immutable_submitted_documents BEFORE UPDATE OR DELETE ON application_documents FOR EACH ROW EXECUTE FUNCTION protect_submitted_document();
