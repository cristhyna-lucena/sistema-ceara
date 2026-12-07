ALTER TABLE applications ADD COLUMN source_card_id UUID REFERENCES cards(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 ADD COLUMN request_kind TEXT NOT NULL DEFAULT 'FIRST';
ALTER TABLE applications ADD CONSTRAINT application_request_kind CHECK
 ((request_kind='FIRST' AND source_card_id IS NULL) OR (request_kind IN ('RENEW','REISSUE') AND source_card_id IS NOT NULL));
CREATE UNIQUE INDEX one_open_card_request ON applications(source_card_id)
 WHERE source_card_id IS NOT NULL AND status IN ('DRAFT','SUBMITTED','IN_REVIEW','NEEDS_COMPLEMENT','APPROVED');
