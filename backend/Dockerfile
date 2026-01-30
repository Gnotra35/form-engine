# Build stage
FROM golang:1.24-alpine AS builder

# Set build directory
WORKDIR /app

# Install system dependencies (gcc and musl-dev for CGO if needed)
RUN apk add --no-cache gcc musl-dev

# Leverage Docker cache for dependencies
COPY go.mod go.sum ./
RUN go mod download

# Copy the rest of the source code
COPY . .

# Build the application
# Use CGO_ENABLED=0 for a static binary (easier for alpine runtime)
RUN CGO_ENABLED=0 GOOS=linux go build -o /app/server ./cmd/server/main.go

# Run stage
FROM alpine:latest

# Install runtime dependencies
RUN apk --no-cache add ca-certificates curl tzdata

# Set working directory
WORKDIR /app

# Create a non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy the compiled binary from the builder stage
COPY --from=builder /app/server .

# Change ownership to the non-root user
RUN chown appuser:appgroup /app/server

# Switch to non-root user
USER appuser

# Documentation and metadata
EXPOSE 8080

# Recommended: Add a health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8080/ping || exit 1

# Start the server
CMD ["./server"]
