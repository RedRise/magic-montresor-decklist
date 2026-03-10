FROM oven/bun:1 AS deps

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY web/package.json web/bun.lock ./web/
RUN bun install --frozen-lockfile --cwd web

FROM deps AS web-build

COPY web/ ./web/
RUN bun --cwd web vite build

FROM oven/bun:1 AS runtime

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY src/ ./src/
COPY package.json tsconfig.json ./
COPY --from=web-build /app/web/dist ./web/dist
COPY start.sh ./

RUN chmod +x start.sh

ENV PORT=3000
EXPOSE 3000

CMD ["/app/start.sh"]
