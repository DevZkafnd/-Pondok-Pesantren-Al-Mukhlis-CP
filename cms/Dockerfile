FROM node:22-bookworm-slim

WORKDIR /app

COPY cms/package.json cms/package-lock.json ./
RUN npm ci

COPY cms/ ./
RUN npm run build

ENV NODE_ENV=production
EXPOSE 1337

CMD ["npm", "run", "start"]
