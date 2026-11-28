FROM node:24-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY tsconfig.json eslint.config.mjs ./
COPY src ./src
COPY tests ./tests
COPY db ./db
RUN npm run build && chown -R node:node dist

USER node
CMD ["node", "dist/src/main.js"]
