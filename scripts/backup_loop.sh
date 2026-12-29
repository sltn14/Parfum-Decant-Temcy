#!/usr/bin/env bash
# Dijalankan service "backup" di docker-compose.prod.yml: cadangan setiap hari pukul 02:00 WIB.
# Saat pertama start langsung membuat satu cadangan bila belum ada. Gagal = dicoba lagi 10 menit kemudian.
set -uo pipefail
umask 077

BACKUP_DIR="${BACKUP_DIR:-/backups}"
UPLOADS_DIR="${UPLOADS_DIR:-/uploads}"
KEEP="${KEEP:-14}"
HOUR_UTC=19   # 19:00 UTC = 02:00 WIB

run_backup() {
  bash /scripts/backup_db.sh || return 1
  local file="$BACKUP_DIR/uploads_$(date +%Y%m%d_%H%M%S).tar.gz"
  tar -czf "$file.partial" -C "$UPLOADS_DIR" . || { rm -f "$file.partial"; echo "Cadangan gambar gagal" >&2; return 1; }
  mv "$file.partial" "$file"
  ls -1t "$BACKUP_DIR"/uploads_*.tar.gz | tail -n +"$((KEEP + 1))" | while read -r old; do rm -f -- "$old"; done
  echo "[$(date '+%F %T')] Cadangan gambar dibuat: $file"
}

backup_until_ok() { until run_backup; do echo "Dicoba lagi 10 menit lagi" >&2; sleep 600; done; }

mkdir -p "$BACKUP_DIR"
ls "$BACKUP_DIR"/decant_temcy_*.dump >/dev/null 2>&1 || backup_until_ok

while true; do
  now=$(date -u +%s)
  next=$(( now / 86400 * 86400 + HOUR_UTC * 3600 ))
  (( next <= now )) && next=$(( next + 86400 ))
  sleep $(( next - now ))
  backup_until_ok
done
