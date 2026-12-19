-- Role database untuk Mobile Backend (hak minimal). Jalankan SEKALI di server setelah database
-- direstore. Password dikirim lewat variabel psql, tidak ditulis di berkas ini:
--
--   export MOBILE_DB_PASSWORD="$(openssl rand -hex 24)"      # simpan, nanti dipakai di mobile-services/backend/.env
--   docker compose -f docker-compose.prod.yml --env-file backend/.env exec -T -e MOBILE_DB_PASSWORD db \
--     sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -v mobile_pw="$MOBILE_DB_PASSWORD"' \
--     < deploy/mobile/mobile_app_role.sql
--
-- Aman dijalankan ulang (role dibuat hanya bila belum ada; GRANT bersifat idempoten).

-- 1. Buat role tanpa hak berlebih (bukan superuser, tidak bisa membuat DB/role)
SELECT format('CREATE ROLE mobile_app LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT', :'mobile_pw')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mobile_app') \gexec

-- Bila role sudah ada, samakan password dengan yang baru
SELECT format('ALTER ROLE mobile_app PASSWORD %L', :'mobile_pw')
WHERE EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mobile_app') \gexec

BEGIN;

SELECT format('GRANT CONNECT ON DATABASE %I TO mobile_app', current_database()) \gexec

GRANT USAGE ON SCHEMA public TO mobile_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.addresses TO mobile_app;

GRANT SELECT, INSERT, DELETE ON TABLE public.favorites TO mobile_app;
GRANT UPDATE (favorite_id) ON TABLE public.favorites TO mobile_app;   -- untuk SELECT ... FOR UPDATE

GRANT SELECT ON TABLE public.products TO mobile_app;

GRANT USAGE ON SEQUENCE public.addresses_address_id_seq, public.favorites_favorite_id_seq TO mobile_app;

COMMIT;

-- Cek hasil (jalankan manual): hanya tiga tabel di atas yang boleh muncul.
--   SELECT table_name, privilege_type FROM information_schema.role_table_grants
--   WHERE grantee = 'mobile_app' ORDER BY 1, 2;
--   SELECT rolsuper, rolcreatedb, rolcreaterole FROM pg_roles WHERE rolname = 'mobile_app';   -- semua f
