# NTT area-check worker — persistent Playwright + the shared proxy-runner code.
# Base image ships a Chromium matching playwright-core ~1.57.0.
FROM mcr.microsoft.com/playwright:v1.57.0-jammy

WORKDIR /app

# Browsers are already in the base image — don't re-download during npm install.
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
ENV NODE_ENV=production
# This process executes locally (no delegation back to itself).
ENV AREA_CHECK_IS_WORKER=1
ENV PORT=8080

# Install dependencies (root package.json; needs playwright-core, undici,
# @prisma/client at runtime and tsx + prisma to run/generate).
COPY package.json package-lock.json ./
RUN npm ci

# Generate the Prisma client (schema only; no DB connection needed at build).
COPY prisma ./prisma
RUN npx prisma generate

# App source the worker reuses (@/ → ./src via tsconfig paths) + the worker entry.
COPY tsconfig.json ./
COPY src ./src
COPY worker ./worker

EXPOSE 8080
CMD ["npx", "tsx", "worker/index.ts"]
