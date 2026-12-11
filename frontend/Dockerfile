FROM node:22-bookworm-slim AS build

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
COPY docs/content-source/ /app/docs/content-source/

ARG PUBLIC_STRAPI_URL=http://cms:1337
ARG PUBLIC_R2_URL=https://media.ponpesalmukhlis.id
ARG CMS_PUBLIC_URL=https://media.ponpesalmukhlis.id
ARG PUBLIC_CMS_URL
ARG PUBLIC_SITE_URL=https://almukhlis.ac.id
ENV PUBLIC_STRAPI_URL=$PUBLIC_STRAPI_URL
ENV PUBLIC_R2_URL=$PUBLIC_R2_URL
ENV CMS_PUBLIC_URL=$CMS_PUBLIC_URL
ENV PUBLIC_CMS_URL=$PUBLIC_CMS_URL
ENV PUBLIC_SITE_URL=$PUBLIC_SITE_URL
ENV NODE_OPTIONS=--max-old-space-size=1024

RUN npm run content:check \
    && npm run astro -- check \
    && npm run astro -- build

FROM node:22-bookworm-slim AS runtime

WORKDIR /app

# Astro SSR (adapter @astrojs/node, mode standalone) TIDAK mem-bundle
# dependensi: modul seperti react, react-dom, dan @astrojs/* diimpor langsung
# dari node_modules saat runtime (dist/server/renderers.mjs, entry.mjs).
# Karena itu dependensi produksi wajib dipasang di image runtime, agar tidak
# muncul ERR_MODULE_NOT_FOUND saat container start.
ENV NODE_ENV=production
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /app/frontend/dist ./dist

ENV HOST=0.0.0.0
ENV PORT=4321
EXPOSE 4321

CMD ["node", "./dist/server/entry.mjs"]
