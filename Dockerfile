# Build the browser application and bundle it into the Spring Boot application.
FROM node:22-bookworm-slim AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM eclipse-temurin:21-jdk-jammy AS backend-build
# The Maven wrapper validates and extracts its pinned ZIP distribution.
RUN apt-get update && apt-get install -y --no-install-recommends unzip && rm -rf /var/lib/apt/lists/*
WORKDIR /build/backend
COPY backend/.mvn/ .mvn/
COPY backend/mvnw backend/pom.xml ./
COPY backend/src/ src/
COPY --from=frontend-build /build/frontend/dist/ src/main/resources/static/
RUN ./mvnw --batch-mode -DskipTests package

FROM eclipse-temurin:21-jre-jammy AS runtime
WORKDIR /app
RUN groupadd --system --gid 10001 krushi && useradd --system --uid 10001 --gid krushi --home-dir /app krushi
COPY --from=backend-build --chown=10001:10001 /build/backend/target/*.jar /app/app.jar
COPY --chown=10001:10001 deploy/entrypoint.sh /app/entrypoint.sh
USER 10001:10001
ENV SESSION_COOKIE_SECURE=true
EXPOSE 8084
ENTRYPOINT ["/bin/sh", "/app/entrypoint.sh"]
