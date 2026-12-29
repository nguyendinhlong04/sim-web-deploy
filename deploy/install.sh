#!/usr/bin/env bash
# Installs or updates everything the website needs on the server. Run as root:
#
#   bash deploy/install.sh
#
# Safe to run again. It only touches its own files: /opt/skymobile-web, two
# nginx sites named skymobile.jp*, and the skymobile-web-update timer. Run it
# once before the domain points here (the site then answers on 127.0.0.1:8083
# only) and once after, to get the certificate and open HTTPS.
set -euo pipefail
src="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[ "$(id -u)" = 0 ] || { echo "Run as root." >&2; exit 1; }
export DOCKER_CONFIG=/opt/skymobile-web/.docker   # see update.sh
for cmd in docker nginx certbot dig flock curl; do
  command -v "$cmd" >/dev/null || { echo "Missing: $cmd" >&2; exit 1; }
done

# HTTPS arrives through the shared port 443 (see nginx/skymobile.jp.conf).
if ! ss -lntH 'sport = :4443' | grep -q 127.0.0.1; then
  echo "nginx does not listen on 127.0.0.1:4443; this server is set up differently." >&2; exit 1
fi

# Another program on our port, or another nginx site with our name: stop here.
if ! docker inspect skymobile-web >/dev/null 2>&1 && ss -lntH 'sport = :8083' | grep -q .; then
  echo "Port 8083 is already in use." >&2; exit 1
fi
if grep -lE 'server_name[^;]*skymobile\.jp' /etc/nginx/sites-enabled/* /etc/nginx/conf.d/* 2>/dev/null \
    | grep -vE '/skymobile\.jp(-http)?\.conf$'; then
  echo "The nginx file above already serves skymobile.jp." >&2; exit 1
fi

echo "== Website"
install -d /opt/skymobile-web
changed=$(cmp -s "$src/docker-compose.yml" /opt/skymobile-web/docker-compose.yml || echo yes)
install -m 644 "$src/docker-compose.yml" /opt/skymobile-web/
install -m 755 "$src/update.sh" /opt/skymobile-web/
(cd /opt/skymobile-web && docker compose config --quiet)
/opt/skymobile-web/update.sh
[ -z "$changed" ] || (cd /opt/skymobile-web && docker compose up -d --wait web)
install -m 644 "$src"/systemd/skymobile-web-update.* /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now skymobile-web-update.timer
curl -fsS -o /dev/null --max-time 20 http://127.0.0.1:8083/vi
echo "Running on 127.0.0.1:8083"

# Turns one nginx site on; takes it back when nginx refuses the result, so the
# other sites on this server keep running.
site() {
  local file="/etc/nginx/sites-available/$1" link="/etc/nginx/sites-enabled/$1" backup
  backup=$(mktemp)
  [ -f "$file" ] && cp "$file" "$backup"
  install -m 644 "$src/nginx/$1" "$file"
  ln -sfn "$file" "$link"
  if nginx -t 2>/dev/null; then
    rm -f "$backup"
    systemctl reload nginx
    return
  fi
  nginx -t || true
  if [ -s "$backup" ]; then cp "$backup" "$file"; else rm -f "$link" "$file"; fi
  rm -f "$backup"
  echo "nginx refused $1; the previous configuration is back." >&2
  exit 1
}

echo "== nginx"
install -d /var/www/certbot /var/cache/nginx
site skymobile.jp-http.conf

if [ ! -e /etc/letsencrypt/live/skymobile.jp/fullchain.pem ]; then
  for name in skymobile.jp www.skymobile.jp; do
    addresses=$(dig +short @8.8.8.8 "$name" A | grep -E '^[0-9.]+$' || true)
    for ip in ${addresses:-none}; do
      if ! ip -4 -o addr show | grep -qF " $ip/"; then
        echo "$name points to $ip, not to this server yet."
        echo "Change its DNS record, wait a few minutes, then run this script again."
        exit 0
      fi
    done
  done
  echo "== Certificate"
  certbot certonly --non-interactive --webroot -w /var/www/certbot \
    --cert-name skymobile.jp -d skymobile.jp -d www.skymobile.jp \
    --deploy-hook "systemctl reload nginx"
fi
site skymobile.jp.conf
# nginx needs a moment to hand over after the reload.
for try in 1 2 3 4 5; do
  sleep 2
  curl -fsS -o /dev/null --max-time 20 --resolve www.skymobile.jp:443:127.0.0.1 https://www.skymobile.jp/vi && break
  [ "$try" -lt 5 ] || exit 1
done
echo "https://www.skymobile.jp is live from this server."
