FROM node:22-bookworm-slim AS build

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
COPY docs/content-source/ /app/docs/content-source/

ARG PUBLIC_STRAPI_URL=http://cms:1337
ARG PUBLIC_R2_URL
ARG PUBLIC_SITE_URL=https://almukhlis.ac.id
ENV PUBLIC_STRAPI_URL=$PUBLIC_STRAPI_URL
ENV PUBLIC_R2_URL=$PUBLIC_R2_URL
ENV PUBLIC_SITE_URL=$PUBLIC_SITE_URL

RUN npm run content:check \
    && npm run astro -- check \
    && npm run astro -- build

FROM node:22-bookworm-slim

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /app/frontend/dist ./dist

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
EXPOSE 4321

CMD ["node", "./dist/server/entry.mjs"]
