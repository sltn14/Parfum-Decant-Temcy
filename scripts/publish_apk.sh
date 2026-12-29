#!/usr/bin/env bash
# Terbitkan APK di website: salin ke downloads/ dan tulis app.json yang dibaca halaman /aplikasi.
#   bash scripts/publish_apk.sh <berkas.apk> <versi>      contoh: bash scripts/publish_apk.sh ~/app-release.apk 1.0.0
set -euo pipefail

APK="${1:-}"; VERSION="${2:-}"
[[ -f "$APK" && -n "$VERSION" ]] || { echo "Pemakaian: $0 <berkas.apk> <versi>" >&2; exit 1; }
[[ "$VERSION" =~ ^[0-9]+(\.[0-9]+){1,2}$ ]] || { echo "Versi harus berbentuk angka, mis. 1.0.0" >&2; exit 1; }
# APK adalah berkas ZIP yang memuat AndroidManifest.xml
[[ "$(head -c 2 "$APK")" == "PK" ]] && grep -qa "AndroidManifest.xml" "$APK" || { echo "Bukan berkas APK: $APK" >&2; exit 1; }

DIR="$(cd "$(dirname "$0")/.." && pwd)/downloads"
NAME="decant-temcy-$VERSION.apk"
mkdir -p "$DIR"
[[ ! -e "$DIR/$NAME" ]] || { echo "Versi $VERSION sudah terbit. Naikkan nomor versinya." >&2; exit 1; }

install -m 644 "$APK" "$DIR/$NAME"
printf '{"file":"%s","version":"%s","size":%s,"updated":"%s","sha256":"%s"}\n' \
  "$NAME" "$VERSION" "$(wc -c < "$DIR/$NAME" | tr -d ' ')" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  "$(sha256sum "$DIR/$NAME" | cut -d' ' -f1)" > "$DIR/app.json.tmp"
chmod 644 "$DIR/app.json.tmp"
mv "$DIR/app.json.tmp" "$DIR/app.json"   # diganti terakhir supaya halaman tidak menunjuk berkas yang belum ada
echo "Terbit: $NAME"
