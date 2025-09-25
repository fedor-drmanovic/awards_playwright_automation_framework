# Awards and Grants Application Dockerfile
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    curl \
    postgresql-client \
    tzdata

# Create application structure
RUN mkdir -p src public uploads

# Copy package files first for better layer caching
COPY docker/awards-grants-app/package.json ./

# Install dependencies from package.json
RUN npm install --only=production

# Copy application files
COPY docker/awards-grants-app/src/ ./src/
COPY docker/awards-grants-app/public/ ./public/

# Set environment variables with defaults
ENV NODE_ENV=production
ENV PORT=3000
ENV JWT_SECRET=awards-grants-secret-change-in-production
ENV DATABASE_URL=postgresql://awards:awards@postgres:5432/awards_db
ENV REDIS_URL=redis://redis:6379
ENV TZ=UTC

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S awards -u 1001 -G nodejs

# Create uploads directory and set permissions
RUN mkdir -p /app/uploads && \
    chown -R awards:nodejs /app

USER awards

# Start the application
CMD ["node", "src/app.js"]
