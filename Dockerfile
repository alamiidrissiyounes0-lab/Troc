FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000 \
    PHOTO_STORAGE_ROOT=/app/var/private-photos

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund \
    && npm cache clean --force

COPY src ./src
COPY web ./web
COPY database ./database
COPY scripts ./scripts

RUN mkdir -p /app/var/private-photos \
    && chown -R node:node /app

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health/live').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
