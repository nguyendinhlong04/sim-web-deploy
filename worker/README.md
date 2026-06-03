# NTT area-check worker (GCP Cloud Run)

A persistent Playwright service that runs the **same** `proxy-runner` code as the
Next app. When `AREA_CHECK_WORKER_URL` is set on Vercel, the area-check API
delegates all NTT browser work here instead of launching a browser in the
serverless function.

**Why:** NTT's F5 WAF blocks Vercel's datacenter IPs and serverless cold-starts
make the browser flaky. A single always-warm worker with one controllable egress
IP (optionally behind residential proxies from the `AreaProxy` table) fixes that,
and also fixes the East live-page multi-instance problem.

```
User → skymobile.jp (Vercel, thin API) → HTTP → this worker (Cloud Run, 1 instance,
        warm Chromium) → NTT (egress = worker IP, + residential proxies)
```

## Endpoints (internal)
`GET /health` · `POST /search` · `POST /resolve` · `POST /banchi`
(all POST require header `x-worker-secret: <AREA_CHECK_WORKER_SECRET>`).

---

## Deploy (run from the repo root)

Prereqs: install the **gcloud CLI**, then `gcloud auth login` (use the project's
Google account), and pick/create a GCP project with **billing enabled**.

```bash
# 0) Config — edit these
export PROJECT=your-gcp-project-id
export REGION=asia-northeast1                 # Tokyo (close to NTT)
export REPO=app                               # Artifact Registry repo name
export IMAGE="$REGION-docker.pkg.dev/$PROJECT/$REPO/area-check-worker:latest"
export WORKER_SECRET="$(openssl rand -hex 24)"   # shared secret (save it!)

gcloud config set project "$PROJECT"

# 1) Enable APIs + create the image repo (one-time)
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGION" || true

# 2) Build the image (Cloud Build — no local Docker needed)
gcloud builds submit --config worker/cloudbuild.yaml --substitutions=_IMAGE="$IMAGE" .

# 3) Deploy to Cloud Run (1 always-warm instance; East live pages need a single instance)
gcloud run deploy area-check-worker \
  --image "$IMAGE" --region "$REGION" \
  --memory 2Gi --cpu 2 --min-instances 1 --max-instances 1 --concurrency 8 --timeout 60 \
  --allow-unauthenticated \
  --set-env-vars "AREA_CHECK_IS_WORKER=1,AREA_CHECK_WORKER_SECRET=$WORKER_SECRET,DATABASE_URL=<supabase pooled url>,DIRECT_URL=<supabase direct url>"

# 4) Get the URL
gcloud run services describe area-check-worker --region "$REGION" --format="value(status.url)"
```

`--allow-unauthenticated` is fine: the worker is protected by the `x-worker-secret`
header (only Vercel knows it). For stricter security, drop it and call the worker
with a Cloud Run identity token instead.

Copy `DATABASE_URL` / `DIRECT_URL` from the app's `.env` (the worker reads the
`AreaProxy` table). Consider GCP Secret Manager instead of plain `--set-env-vars`.

## Point Vercel at the worker

Set these on Vercel (Project → Settings → Environment Variables) and redeploy:

```
AREA_CHECK_WORKER_URL=<the Cloud Run URL from step 4>
AREA_CHECK_WORKER_SECRET=<the same WORKER_SECRET>
```

With those set, every /home-wifi check runs on the worker. Unset them to fall
back to the in-Vercel browser. The worker itself must **never** set
`AREA_CHECK_WORKER_URL` (it sets `AREA_CHECK_IS_WORKER=1` so it runs locally).

## Verify
```bash
curl -s "$URL/health"        # {"ok":true,...}
```
Then run a check on https://www.skymobile.jp/home-wifi. Add residential proxies in
`/admin/proxies` if NTT still blocks the worker's datacenter IP.
