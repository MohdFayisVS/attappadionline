BEGIN;
DO $$ BEGIN IF current_database() <> 'attappadi_production' THEN RAISE EXCEPTION 'Not the production database'; END IF; END $$;
CREATE TABLE IF NOT EXISTS migration.local_admin_sessions(sid varchar PRIMARY KEY, sess json NOT NULL, expire timestamp(6) NOT NULL);
CREATE INDEX IF NOT EXISTS local_admin_sessions_expire ON migration.local_admin_sessions(expire);
COMMIT;
