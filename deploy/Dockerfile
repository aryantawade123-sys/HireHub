FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY Frontend/JobPortalFront/package*.json ./
RUN npm ci
COPY Frontend/JobPortalFront/ ./
RUN VITE_DEMO_ACCOUNTS=false VITE_API_URL=/backend npm run build

FROM maven:3.9-eclipse-temurin-17 AS api
WORKDIR /api
COPY Backend/JobPortal/pom.xml .
COPY Backend/JobPortal/src/main src/main
RUN mvn -B -Dmaven.test.skip=true package

FROM caddy:2-alpine AS proxy
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=proxy /usr/bin/caddy /usr/local/bin/caddy
COPY --from=ui /ui/dist ./web
COPY --from=api /api/target/*.jar ./app.jar
COPY Backend/JobPortal/src/main/resources/application.properties.example ./application.properties
COPY deploy/Caddyfile deploy/start.sh ./
ENV PORT=10000
EXPOSE 10000
CMD ["sh", "start.sh"]
