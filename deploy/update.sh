#!/usr/bin/env bash
# Runs every 2 minutes (skymobile-web-update.timer). When GitHub has published a
# new image, starts it; when that one does not become healthy, puts the previous
# version back and does not try the bad one again.
set -euo pipefail
cd /opt/skymobile-web
# The image is public. Root's saved ghcr.io login belongs to another project and
# is refused here, so use an empty Docker login of our own.
export DOCKER_CONFIG=/opt/skymobile-web/.docker

exec 9>.lock
flock -n 9 || exit 0

docker compose pull --quiet web
new=$(docker image inspect --format '{{.Id}}' "$(docker compose config --images)")
old=$(docker inspect --format '{{.Image}}' skymobile-web 2>/dev/null || true)
[ "$new" != "$old" ] || exit 0
[ "$new" != "$(cat .bad-image 2>/dev/null)" ] || exit 0

if docker compose up -d --wait --wait-timeout 120 web; then
  echo "Now running $new"
  docker image prune -f --filter "label=org.opencontainers.image.source=https://github.com/nguyendinhlong04/sim-web-deploy" >/dev/null
  exit 0
fi

echo "$new did not become healthy" >&2
docker compose logs --tail 50 web >&2
echo "$new" > .bad-image
if [ -n "$old" ]; then
  WEB_IMAGE="$old" docker compose up -d --wait --wait-timeout 120 web
  echo "Back on $old" >&2
fi
exit 1
