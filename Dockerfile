FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir /app/data && chown node:node /app/data
COPY --chown=node:node package.json ./
COPY --chown=node:node worker ./worker
COPY --chown=node:node public ./public
COPY --chown=node:node drizzle ./drizzle
COPY --chown=node:node scripts ./scripts
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node","scripts/start.mjs"]
