# syntax=docker/dockerfile:1
FROM node:20-alpine AS builder
WORKDIR /app

# Install deps
COPY package.json package-lock.json* ./
RUN npm install

# Copy source
COPY tsconfig.json ./tsconfig.json
COPY src ./src
COPY data ./data

# Build TypeScript
RUN npm run build

# --- Runtime image ---
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Install production deps
COPY package.json ./
RUN npm install --omit=dev

# Copy built app
COPY --from=builder /app/dist ./dist

# Ensure data dir exists
RUN mkdir -p /app/data
ENV PORT=3001
ENV DB_PATH=/app/data/chat.db
EXPOSE 3001

CMD ["node", "dist/index.js"]
