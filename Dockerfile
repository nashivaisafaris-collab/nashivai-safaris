FROM node:22-bookworm-slim AS admin-builder
WORKDIR /app/admin
ENV NEXT_TELEMETRY_DISABLED=1
COPY admin/package*.json ./
RUN npm ci --no-audit --no-fund
COPY admin/ ./
RUN npm run build

FROM node:22-bookworm-slim AS api
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server/ server/
COPY database/ database/
COPY public/ public/
COPY --from=admin-builder /app/public/admin-app/ public/admin-app/
RUN node server/compress-static.mjs && chown -R node:node public/assets/africa-map.json* public/admin-app
USER node
EXPOSE 5174
CMD ["sh", "-c", "node server/migrate.mjs --missing-only && exec node server/site.mjs"]

FROM node:22-bookworm-slim AS web-builder
WORKDIR /app/web
ENV NEXT_TELEMETRY_DISABLED=1
ENV NASHIVAI_API_ORIGIN=http://api:5174
COPY --from=api /app/node_modules /app/node_modules
COPY server/ /app/server/
COPY database/ /app/database/
COPY web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=5173
ENV NASHIVAI_API_ORIGIN=http://api:5174
COPY --from=web-builder --chown=node:node /app/web/.next/standalone ./
COPY --from=web-builder --chown=node:node /app/web/.next/static ./.next/static
COPY --from=api --chown=node:node /app/public/assets ./public/assets
COPY --from=api --chown=node:node /app/public/media ./public/media
COPY --from=api --chown=node:node /app/public/favicon.ico ./public/favicon.ico
USER node
EXPOSE 5173
CMD ["node", "server.js"]
