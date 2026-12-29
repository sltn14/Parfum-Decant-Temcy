#!/usr/bin/env bash
# Uji pemulihan cadangan terbaru ke database SEMENTARA, lalu menghapusnya. Database utama tidak disentuh.
#   docker compose -f docker-compose.prod.yml --env-file backend/.env exec backup bash /scripts/restore_test.sh
set -euo pipefail
: "${DB_USER:?}" "${DB_PASSWORD:?}" "${DB_HOST:?}"
export PGPASSWORD="$DB_PASSWORD" PGHOST="$DB_HOST" PGPORT="${DB_PORT:-5432}" PGUSER="$DB_USER"

FILE="${1:-$(ls -1t "${BACKUP_DIR:-/backups}"/decant_temcy_*.dump 2>/dev/null | head -1)}"
[[ -n "$FILE" && -f "$FILE" ]] || { echo "Tidak ada berkas cadangan" >&2; exit 1; }

TMPDB="uji_pulih_$(date +%s)"
createdb "$TMPDB"
trap 'dropdb --if-exists "$TMPDB"' EXIT
pg_restore -d "$TMPDB" --no-owner --exit-on-error "$FILE"

echo "Isi $FILE setelah dipulihkan:"
for t in users products orders order_items; do
  printf '  %-12s %s baris\n' "$t" "$(psql -d "$TMPDB" -tAc "SELECT count(*) FROM public.$t")"
done
[[ "$(psql -d "$TMPDB" -tAc 'SELECT count(*) FROM public.products')" -gt 0 ]] || { echo "GAGAL: tabel products kosong" >&2; exit 1; }
echo "PEMULIHAN OK"
