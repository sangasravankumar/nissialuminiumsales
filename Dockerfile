# Root Dockerfile for single-click Render / PaaS deployment of the Spring Boot backend
FROM maven:3.9.6-eclipse-temurin-21 AS builder
WORKDIR /build

COPY backend/pom.xml .
RUN mvn -B -q dependency:go-offline

COPY backend/src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN mkdir -p /app/storage
COPY --from=builder /build/target/nissi-sales-backend-*.jar /app/app.jar
COPY backend/docker-entrypoint.sh /app/docker-entrypoint.sh
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

ENV SERVER_PORT=8080 \
    STORAGE_ROOT_DIR=/app/storage

EXPOSE 8080
ENTRYPOINT ["/app/docker-entrypoint.sh"]
