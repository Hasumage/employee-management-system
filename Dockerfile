FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run db:generate && npm run build
FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* && mkdir -p /data && chown node:node /data
COPY --from=build /app /app
ENV NODE_ENV=production DATABASE_URL=file:/data/directory.db
USER node
EXPOSE 3000
CMD ["sh","-c","npm run db:migrate && node backend/dist/backend/prisma/seed.js && exec node backend/dist/backend/src/server.js"]
