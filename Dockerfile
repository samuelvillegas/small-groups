# Production image: builds the SvelteKit app (adapter-node), then runs it on
# a slim runtime stage. Migrations run at container start, before the server
# boots (drizzle-kit is a devDependency, needed here to run `db:migrate`).
FROM node:24-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# These are never real, and nothing here needs them to work: SvelteKit's
# build step evaluates auth.ts/Resend's constructors once (they throw on an
# empty-looking value), but $env/dynamic/private resolves from the
# container's actual environment at request time, not from what was present
# during this build — verified by building with these placeholders, then
# running the resulting image with completely different runtime env vars:
# the app used the runtime ones, not these. Coolify supplies the real values
# when the container runs; this image never sees them, and this build never
# needs a GitHub Actions secret or an --build-arg for a real one. ARGs (not
# plain ENV) so they're build-only and overridable without editing this
# file, per docker's own SecretsUsedInArgOrEnv lint (a sound warning in
# general, a false positive here — these are placeholders, not secrets).
ARG BUILD_DATABASE_URL="postgres://build:build@localhost:5432/build"
ARG BUILD_APP_DATABASE_URL="postgres://build:build@localhost:5432/build"
ARG BUILD_ORIGIN="http://localhost:3000"
ARG BUILD_BETTER_AUTH_SECRET="build-time-placeholder-not-a-real-secret"
ARG BUILD_RESEND_API_KEY="re_build_time_placeholder_not_real"
ENV DATABASE_URL=$BUILD_DATABASE_URL \
    APP_DATABASE_URL=$BUILD_APP_DATABASE_URL \
    ORIGIN=$BUILD_ORIGIN \
    BETTER_AUTH_SECRET=$BUILD_BETTER_AUTH_SECRET \
    RESEND_API_KEY=$BUILD_RESEND_API_KEY
RUN npm run build

FROM node:24-slim AS runtime

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/drizzle.config.ts ./drizzle.config.ts
COPY --from=build /app/src/lib/server/db/schema.ts ./src/lib/server/db/schema.ts

ENV NODE_ENV=production
EXPOSE 3000

CMD ["sh", "-c", "npm run db:migrate && node build"]
