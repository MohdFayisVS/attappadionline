#!/bin/bash
# Run manually with sudo once, supplying ONLY the dedicated public SSH key file.
set -Eeuo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
[[ $EUID == 0 && $# == 1 ]]
src=$(cd "$(dirname "$0")" && pwd)
base=/opt/attappadi-online
[[ -f "$base/.env" && -f "$base/server-dist/server.js" ]]
[[ ! -e "$base/current" && ! -L "$base/current" ]] || { echo 'Already initialized; inspect existing setup' >&2; exit 1; }
key=$(cat "$1")
[[ "$key" =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+(\ [A-Za-z0-9_.@-]+)?$ ]] || { echo 'Expected one Ed25519 public key' >&2; exit 1; }
getent passwd attappadi-build >/dev/null || useradd --system --create-home --home-dir /var/lib/attappadi-build --shell /usr/sbin/nologin attappadi-build
getent passwd attappadi-deploy >/dev/null || useradd --system --home-dir /var/lib/attappadi-deploy --shell /bin/bash attappadi-deploy
passwd -l attappadi-deploy >/dev/null
install -d -m 0755 -o root -g root /var/lib/attappadi-deploy /var/lib/attappadi-deploy/.ssh /usr/local/libexec
printf 'restrict,command="sudo -n /usr/local/sbin/attappadi-receive-release" %s\n' "$key" > /var/lib/attappadi-deploy/.ssh/authorized_keys
chmod 0644 /var/lib/attappadi-deploy/.ssh/authorized_keys
install -o root -g root -m 0755 "$src/receive-release.sh" /usr/local/sbin/attappadi-receive-release
install -o root -g root -m 0755 "$src/unpack-release.py" /usr/local/libexec/attappadi-unpack-release.py
printf 'attappadi-deploy ALL=(root) NOPASSWD: /usr/local/sbin/attappadi-receive-release ""\n' > /etc/sudoers.d/attappadi-deploy
chmod 0440 /etc/sudoers.d/attappadi-deploy
visudo -cf /etc/sudoers.d/attappadi-deploy
install -d -m 0750 -o root -g attappadi-web "$base/releases"
install -d -m 0711 -o root -g root /var/lib/attappadi-release-staging
ln -s "$base" "$base/current"
install -d -m 0755 /etc/systemd/system/attappadi-online.service.d
cat > /etc/systemd/system/attappadi-online.service.d/release.conf <<'EOF'
[Service]
WorkingDirectory=/opt/attappadi-online/current
ExecStart=
ExecStart=/usr/bin/node /opt/attappadi-online/current/server-dist/server.js
EOF
systemctl daemon-reload
# Baseline is still the original working installation; no restart here.
echo 'Receiver ready. Existing website has not restarted.'
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
