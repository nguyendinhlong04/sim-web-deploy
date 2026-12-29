# Image of the website: `next build` in standalone mode, run by Node.
# Built by .github/workflows/web.yml; how it reaches the server: deploy/README.md.
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Read while building, so changing one of them needs a new image.
ARG NEXT_PUBLIC_SITE_URL=https://www.skymobile.jp
ARG NEXT_PUBLIC_SIMCARD_API_URL=https://skymobile.vn
ARG NEXT_PUBLIC_GA_ID=
ARG ANDROID_CERT_SHA256=
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
# Owned by node: Next.js writes regenerated pages into .next.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# robots.txt answers without SimCard, so SimCard being down never marks the site unhealthy.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=2s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/robots.txt').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
