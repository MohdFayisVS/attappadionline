#!/bin/bash
# Installed root-owned; only this exact no-argument command allowed for the CI account.
set -Eeuo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
base=/opt/attappadi-online
service=attappadi-online.service
[[ $EUID == 0 && $# == 0 ]]
exec 9>/run/lock/attappadi-deploy.lock
flock -n 9 || { echo 'Another deployment is running' >&2; exit 1; }
[[ -L "$base/current" && -f "$base/.env" ]]
old=$(readlink -f "$base/current")
[[ "$old" == "$base" || "$old" == "$base/releases/"* ]]
[[ -r "$old/server-dist/server.js" ]]
[[ $(df -PB1 "$base" | awk 'NR==2 {print $4}') -gt 2147483648 ]] || { echo 'Need 2 GiB free' >&2; exit 1; }
archive=$(mktemp /var/tmp/attappadi-release.XXXXXX)
stage=$(mktemp -d /var/lib/attappadi-release-staging/.incoming.XXXXXX)
linktmp="$base/.current.$BASHPID"
switched=false
success=false
cleanup() {
  rc=$?
  if [[ "$switched" == true && "$success" != true ]]; then
    echo 'Health check failed; reverting code only' >&2
    rm -f "$linktmp"
    ln -s "$old" "$linktmp" && mv -Tf "$linktmp" "$base/current" && systemctl restart "$service" || echo 'ROLLBACK RESTART FAILED: contact administrator' >&2
  fi
  rm -f "$archive" "$linktmp"
  [[ -z "$stage" ]] || rm -rf -- "$stage"
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 2' HUP INT TERM
# Bound the input, duration, and expanded size. A truncated archive is rejected.
timeout 300 head -c 104857601 > "$archive"
[[ $(stat -c %s "$archive") -le 104857600 ]]
sha=$(python3 /usr/local/libexec/attappadi-unpack-release.py "$archive" "$stage")
release="$base/releases/$sha"
[[ ! -e "$release" ]] || { echo 'This release already exists; inspect current before retrying.' >&2; exit 1; }
# Install dependencies as a separate unprivileged build account, never root or the app user.
chown -R -h attappadi-build:attappadi-build "$stage"
runuser -u attappadi-build -- env HOME=/var/lib/attappadi-build PATH="$PATH" npm --prefix "$stage" ci --omit=dev --ignore-scripts --no-audit --no-fund
chown -R -h root:attappadi-web "$stage"
find "$stage" -type d -exec chmod 0750 {} +
find "$stage" -type f -exec chmod u+rw,g+r,g-w,o-rwx {} +
ln -s "$base/.env" "$stage/.env"
runuser -u attappadi-web -- test -r "$stage/server-dist/server.js"
node --check "$stage/server-dist/server.js"
# Backup before switching. Never import a dump during a code rollback.
systemctl start attappadi-backup.service
mv "$stage" "$release"
stage=''
ln -s "$release" "$linktmp"
mv -Tf "$linktmp" "$base/current"
switched=true
systemctl restart "$service"
for attempt in {1..20}; do
  if systemctl is-active --quiet "$service" &&
     curl -fsS --max-time 4 http://127.0.0.1:3100/api/news/recent -o /dev/null &&
     curl -fsS --max-time 4 --resolve www.attappadionline.in:443:127.0.0.1 https://www.attappadionline.in/ -o /dev/null &&
     [[ $(curl -sS --max-time 4 --resolve www.attappadionline.in:443:127.0.0.1 -o /dev/null -w '%{http_code}' https://www.attappadionline.in/api/admin/session) == 401 ]]; then
    success=true
    printf 'Deployed release %s; HTTPS, public API and admin protection passed.\n' "$sha"
    exit 0
  fi
  sleep 2
done
exit 1
