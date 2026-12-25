# Production image: builds the SvelteKit app (adapter-node), then runs it on
# a slim runtime stage. Migrations run at container start, before the server
# boots (drizzle-kit is a devDependency, needed here to run `db:migrate`).
FROM node:24-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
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
