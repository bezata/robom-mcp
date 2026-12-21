FROM oven/bun:1.4.5 AS build
WORKDIR /build
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY tsconfig.json ./
COPY scripts/build.ts scripts/
COPY skills/robom/SKILL.md skills/robom/
COPY src/ src/
RUN bun run build

# Local stdio discovery. Never copy profiles or publish a browser approval endpoint.
FROM node:24-bookworm-slim
WORKDIR /app
COPY LICENSE.md THIRD_PARTY_NOTICES.txt ./
COPY --from=build /build/dist/cli.js ./cli.mjs
USER node
CMD ["node", "cli.mjs", "stdio"]
