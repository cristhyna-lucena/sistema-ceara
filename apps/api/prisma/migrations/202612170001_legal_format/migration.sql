-- Formato do texto legal: TEXT (texto simples, versões antigas) ou HTML (editor completo).
ALTER TABLE "legal_versions" ADD COLUMN "format" TEXT NOT NULL DEFAULT 'TEXT';
