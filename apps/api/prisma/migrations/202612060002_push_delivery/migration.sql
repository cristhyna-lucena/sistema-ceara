ALTER TABLE device_tokens ADD COLUMN session_id UUID, ADD COLUMN project_id UUID,
 ADD COLUMN registered_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE device_tokens ADD CONSTRAINT device_tokens_session_id_fkey FOREIGN KEY (session_id) REFERENCES auth_sessions(id) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE push_deliveries (
 id UUID PRIMARY KEY, notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 device_id UUID NOT NULL REFERENCES device_tokens(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 session_id UUID NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', attempts INTEGER NOT NULL DEFAULT 0,
 receipt_checks INTEGER NOT NULL DEFAULT 0, ticket_id TEXT,
 next_run_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, lease_until TIMESTAMPTZ(3),
 created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT push_deliveries_notification_id_device_id_key UNIQUE(notification_id,device_id)
);
CREATE INDEX push_deliveries_status_next_run_at_idx ON push_deliveries(status,next_run_at);
