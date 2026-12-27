# ==============================================================================
# MyDaily Backend — Production Multi-Stage Dockerfile
# Works on Render, Railway, Fly.io, or any Docker host.
# ==============================================================================

FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

# Cache dependencies first
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Build jar (skip tests during image build; run tests in CI)
COPY src ./src
RUN mvn clean package -DskipTests -B

# Lightweight JRE 21 runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Run as non-root user
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

# Use container-friendly JVM memory flags and respect cloud PORT env var
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
