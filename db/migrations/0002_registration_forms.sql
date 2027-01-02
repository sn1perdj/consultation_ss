CREATE TABLE IF NOT EXISTS registration_forms (
  id UUID PRIMARY KEY,
  record JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_registration_forms_created ON registration_forms (created_at DESC);
CREATE TABLE IF NOT EXISTS registration_form_documents (
  registration_id UUID NOT NULL REFERENCES registration_forms(id) ON DELETE CASCADE,
  document_key TEXT NOT NULL,
  content BYTEA NOT NULL,
  PRIMARY KEY (registration_id, document_key)
);
