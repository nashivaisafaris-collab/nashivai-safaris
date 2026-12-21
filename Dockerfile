FROM node:22-bookworm-slim AS admin
WORKDIR /app/admin
ENV NEXT_TELEMETRY_DISABLED=1
COPY admin/package*.json ./
RUN npm ci --no-audit --no-fund
COPY admin/ ./
RUN npm run build

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server/ server/
COPY database/ database/
COPY public/ public/
COPY --from=admin /app/public/admin-app/ public/admin-app/
RUN node server/build-public.mjs && chown -R node:node public/dist public/index.html public/boot.js* public/assets/africa-map.json* public/admin-app
USER node
EXPOSE 5173
CMD ["sh", "-c", "node server/migrate.mjs --missing-only && exec node server/site.mjs"]
