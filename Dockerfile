# ==========================================
# Stage 1: Build dependency environment
# ==========================================
FROM node:22-alpine AS base
WORKDIR /app

# Enable proxy during build if passed
ARG http_proxy
ARG https_proxy

RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./

ARG NPM_REGISTRY=https://registry.npmmirror.com/
RUN npm config set registry ${NPM_REGISTRY} && npm ci

# ==========================================
# Stage 2: Build code
# ==========================================
FROM base AS builder
WORKDIR /app

# Enable proxy during build if passed
ARG http_proxy
ARG https_proxy

# Provide a dummy DATABASE_URL during build so Prisma schema generation doesn't crash
ENV DATABASE_URL="file:./dev.db"

# 1. 先把本地的东西全丢进去（包含我们第一步在本地下载好的 .prisma 引擎）
COPY . .

# 2. 从上一阶段复制刚安装的其它 node_modules（这一步会覆盖普通包，但保留上面的 prisma 引擎）
COPY --from=base /app/node_modules ./node_modules

# 💡 彻底删掉 PRISMA_ENGINES_MIRROR，直接离线生成
RUN npx prisma generate
RUN npm run build

# Prune devDependencies to keep production node_modules clean and lightweight
RUN npm prune --omit=dev

# ==========================================
# Stage 3: Runner
# ==========================================
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy the prebuilt and pruned production node_modules from builder (includes prisma CLI and dotenv)
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules

USER nextjs

EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push && node server.js"]