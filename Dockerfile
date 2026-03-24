# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:20-slim AS builder
WORKDIR /app

# Build tools required for better-sqlite3 native addon
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

# Copy workspace manifests and shared types together so npm ci sees types.ts
COPY package.json package-lock.json ./
COPY shared/ ./shared/
RUN echo "=== types.ts tail ===" && tail -5 /app/shared/types.ts
COPY client/package.json ./client/
COPY server/package.json ./server/

RUN npm ci

# Copy remaining source
COPY client/ ./client/
COPY server/ ./server/

# Build client (Vite) and server (tsc); shared is types-only, no build step
RUN npm run build -w client && npm run build -w server

# Strip devDependencies before copying to production stage
RUN npm prune --omit=dev

# ── Stage 2: Production ────────────────────────────────────────────────────────
FROM node:20-slim AS production
WORKDIR /app

# Copy pruned node_modules and compiled outputs
COPY --from=builder /app/node_modules      ./node_modules
COPY --from=builder /app/client/dist       ./client/dist
COPY --from=builder /app/server/dist       ./server/dist
COPY --from=builder /app/package.json      ./package.json

ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001
CMD ["node", "server/dist/server/src/index.js"]
