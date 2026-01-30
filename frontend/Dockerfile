# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy all necessary files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* .npmrc* ./
COPY tailwind.config.base.js* ./
COPY tsconfig.json* ./
COPY packages ./packages
COPY apps ./apps

# Install dependencies
RUN pnpm install --frozen-lockfile || pnpm install

# Build the application
RUN pnpm build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy everything from builder
COPY --from=builder /app ./

# Expose port
EXPOSE 5173

# Start the application in production mode
CMD ["pnpm", "start"]
