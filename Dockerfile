# Stage 1: Build dependency environment
FROM node:20-alpine AS base
WORKDIR /app

RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
ARG NPM_REGISTRY=https://mirrors.tuna.tsinghua.edu.cn/npm/
RUN npm config set registry ${NPM_REGISTRY} && npm ci

# Stage 2: Build code
FROM base AS builder
WORKDIR /app
COPY --from=base /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client & Build Standalone Bundle
ENV PRISMA_ENGINES_MIRROR=https://npmmirror.com/mirrors/prisma-engines
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
RUN npx prisma generate
RUN npm run build

# Stage 3: Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PRISMA_ENGINES_MIRROR=https://npmmirror.com/mirrors/prisma-engines
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
CMD ["sh", "-c", "npx prisma db push && node server.js"]
