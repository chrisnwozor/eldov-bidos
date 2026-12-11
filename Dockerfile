# ---------- Stage 1: build ----------
FROM node:22-bookworm-slim AS build
WORKDIR /app

# Copy every workspace's package.json first, so Docker can cache the install step
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/
COPY apps/alerts/package.json ./apps/alerts/
COPY packages/compliance-rules/package.json ./packages/compliance-rules/
RUN npm ci --ignore-scripts

# Now copy the rest of the code and build
COPY . .

# NEXT_PUBLIC_* values are baked in at BUILD time, so they come in as build args
ARG NEXT_PUBLIC_APP_ENV=production
ARG NEXT_PUBLIC_DATA_SOURCE=local
ENV NEXT_PUBLIC_APP_ENV=$NEXT_PUBLIC_APP_ENV \
    NEXT_PUBLIC_DATA_SOURCE=$NEXT_PUBLIC_DATA_SOURCE \
    NEXT_TELEMETRY_DISABLED=1

RUN npm run build --workspace=compliance-rules && npm run build --workspace=web

# ---------- Stage 2: run ----------
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ARG APP_VERSION=unknown
ENV APP_VERSION=$APP_VERSION

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Copy only what is needed to RUN the app (no source code, no dev tools)
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public

# Don't run as root
USER node

EXPOSE 3000
CMD ["node", "apps/web/server.js"]