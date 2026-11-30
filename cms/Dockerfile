FROM node:22-bookworm-slim

WORKDIR /app

ENV NODE_OPTIONS=--max-old-space-size=3072

COPY cms/package.json cms/package-lock.json ./
RUN npm ci

COPY cms/ ./
RUN npm run build

ENV NODE_ENV=production
EXPOSE 1337

CMD ["npm", "run", "start"]
