FROM node:24.22.3-bookworm-slim AS build
WORKDIR /lab
COPY package.json package-lock.json ./
RUN npm ci
COPY apps ./apps
COPY shared ./shared
COPY config ./config
COPY content ./content
COPY scripts/check-student-content.ts ./scripts/check-student-content.ts
COPY tsconfig.json vite.classroom.config.ts vite.storefront.config.ts ./
RUN npm run build

FROM node:24.22.3-bookworm-slim AS runtime
WORKDIR /lab
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY shared ./shared
COPY config ./config

FROM runtime AS store
COPY services/store-api ./services/store-api
COPY services/classroom-api/chapter-runtime.ts ./services/classroom-api/chapter-runtime.ts
COPY content/es/classroom ./content/es/classroom
COPY content/es/campaign ./content/es/campaign
COPY content/es/chapters ./content/es/chapters
COPY --from=build /lab/dist/storefront ./dist/storefront
RUN mkdir -p /data/store && chown node:node /data/store
USER node
CMD ["node", "--import", "tsx", "services/store-api/server.ts"]

FROM runtime AS classroom
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/browsers
RUN npx playwright install --with-deps chromium && chmod -R a+rX /opt/browsers
COPY services/classroom-api ./services/classroom-api
COPY services/scenario-runner ./services/scenario-runner
COPY services/terminal ./services/terminal
COPY services/portal ./services/portal
COPY services/obrador ./services/obrador
COPY services/revision ./services/revision
COPY services/guardia ./services/guardia
COPY content ./content
COPY --from=build /lab/dist/classroom ./dist/classroom
RUN mkdir -p /data/classroom && chown node:node /data/classroom
USER node
CMD ["node", "--import", "tsx", "services/classroom-api/server.ts"]
