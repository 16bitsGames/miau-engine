FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY *.js desktop-player.cjs ./
COPY public ./public
ENV NODE_ENV=production HOST=0.0.0.0 PORT=7777
USER node
EXPOSE 7777
CMD ["node", "server.js"]
