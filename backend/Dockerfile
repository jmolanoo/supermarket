# ==============================================================================
# Stage 1: Build Spring Boot Fat JAR with Maven & JDK 21
# ==============================================================================
FROM maven:3.9.9-eclipse-temurin-21 AS builder

WORKDIR /build

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src
RUN mvn clean package -DskipTests -B

# ==============================================================================
# Stage 2: Minimal JRE 21 Runtime
# ==============================================================================
FROM eclipse-temurin:21-jre-jammy

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system supermarket \
    && useradd --system --gid supermarket supermarket

WORKDIR /app

COPY --from=builder /build/target/supermarket-backend-0.0.1-SNAPSHOT.jar /app/app.jar
RUN chown supermarket:supermarket /app/app.jar

USER supermarket

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
