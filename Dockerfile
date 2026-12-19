FROM node:22-alpine
LABEL org.opencontainers.image.title="Aircraft Monitor" \
      org.opencontainers.image.description="Live-Anzeige der Flugzeuge über dem eigenen Standort" \
      org.opencontainers.image.licenses="CC-BY-NC-SA-4.0"
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js ./
COPY public ./public
RUN mkdir -p /app/data && chown -R node:node /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "server.js"]
