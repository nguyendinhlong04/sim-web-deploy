# Running the site

1. Merge into `main`. `.github/workflows/web.yml` builds the Docker image, checks
   that it serves pages and publishes it as `ghcr.io/nguyendinhlong04/sim-web-deploy`.
2. Every 2 minutes the server looks for a new image (`update.sh`) and starts it.
   If it does not become healthy, the previous version is put back.
3. nginx on the server handles HTTPS, sends `skymobile.jp` to
   `www.skymobile.jp`, and keeps resized photos, share pictures and scripts.

The repository is public, so GitHub never gets access to the server: the server
fetches the image, and no job may run on a runner installed there.

## Install, or apply a change in this folder

As root on the server:

```bash
mkdir -p /root/skymobile-web && cd /root/skymobile-web
curl -fsSL https://codeload.github.com/nguyendinhlong04/sim-web-deploy/tar.gz/refs/heads/main | tar xz --strip-components=1
bash deploy/install.sh
```

The first run starts the site on `127.0.0.1:8083`. Once `skymobile.jp` and
`www.skymobile.jp` both point to the server, run `bash deploy/install.sh` again:
it gets the certificate (renewed by certbot's own timer) and opens HTTPS.

Two things this server shares with other projects: port 443, which
`/etc/nginx/stream.d/sky-443.conf` hands on to `127.0.0.1:4443`, and root's
saved ghcr.io login, which cannot read this image. The scripts use port 4443 and
an empty `DOCKER_CONFIG` of their own; leave both shared parts as they are.

## Look after it

```bash
systemctl status skymobile-web-update.timer        # is it checking?
journalctl -u skymobile-web-update -n 50           # what the last updates did
docker logs --tail 100 skymobile-web               # errors of the site itself
systemctl start skymobile-web-update               # update now
```

Go back to an older version and stay there (12 first characters of the commit):

```bash
systemctl stop skymobile-web-update.timer
cd /opt/skymobile-web
export DOCKER_CONFIG=/opt/skymobile-web/.docker
WEB_IMAGE=ghcr.io/nguyendinhlong04/sim-web-deploy:<commit> docker compose up -d --wait
```

`systemctl start skymobile-web-update.timer` follows `main` again.
