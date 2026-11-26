# API NestJS de Rémy (nexus-erp-api) — contexte de build : racine du dépôt
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY nexus-erp-api/package.json nexus-erp-api/package-lock.json ./
RUN npm ci
COPY nexus-erp-api/ ./
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./
EXPOSE 3001
USER node
CMD ["node", "dist/main"]
