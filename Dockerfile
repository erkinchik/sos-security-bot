# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
COPY assets ./assets
RUN npm run build

# Stage 2: Production
FROM node:20-alpine

WORKDIR /app

RUN addgroup -S nodejs && adduser -S bot -G nodejs

COPY --from=builder --chown=bot:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=bot:nodejs /app/dist ./dist
COPY --from=builder --chown=bot:nodejs /app/assets ./assets
COPY --from=builder --chown=bot:nodejs /app/package.json ./package.json

USER bot

CMD ["node", "dist/index.js"]
