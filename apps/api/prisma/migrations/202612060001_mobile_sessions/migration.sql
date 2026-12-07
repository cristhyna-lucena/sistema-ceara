ALTER TABLE "auth_sessions"
  ADD COLUMN "audience" TEXT NOT NULL DEFAULT 'WEB',
  ADD COLUMN "access_expires_at" TIMESTAMPTZ(3);
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_audience_check"
  CHECK (("audience" = 'WEB' AND "access_expires_at" IS NULL) OR
         ("audience" = 'MOBILE' AND "access_expires_at" IS NOT NULL AND "access_expires_at" <= "expires_at"));
CREATE TABLE "mobile_refresh_tokens" (
  "id" UUID NOT NULL,
  "session_id" UUID NOT NULL,
  "token_hash" TEXT NOT NULL,
  "used_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "mobile_refresh_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "mobile_refresh_tokens_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "auth_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "mobile_refresh_tokens_token_hash_key" ON "mobile_refresh_tokens"("token_hash");
CREATE INDEX "mobile_refresh_tokens_session_id_idx" ON "mobile_refresh_tokens"("session_id");
