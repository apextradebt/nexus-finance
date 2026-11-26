# Appli React (Vite) servie par Caddy, qui relaie aussi /api vers l'API — contexte : racine du dépôt
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig*.json tailwind.config.js postcss.config.js ./
COPY public ./public
COPY src ./src
# Même adresse que l'appli : pas de CORS, et l'appli marche quelle que soit l'adresse du Mac
ENV VITE_API_URL=/api
RUN npm run build

FROM caddy:2-alpine
COPY deploy/mac/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 80 443
