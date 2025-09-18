# Development Environment Dockerfile for Testing
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    curl \
    postgresql-client

# Create application structure
RUN mkdir -p src public

# Copy package files first for better layer caching
COPY package*.json ./

# Install dependencies including required packages
RUN npm install express

# Copy application files
COPY docker/test-env/src/ ./src/
COPY docker/test-env/public/ ./public/

# Set environment variables with defaults
ENV NODE_ENV=test
ENV PORT=3000
ENV TEST_USERNAME=testuser
ENV TEST_PASSWORD=testpass
ENV JWT_SECRET=test-secret-key-change-in-production

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S testapp -u 1001 -G nodejs

# Change ownership of app directory
RUN chown -R testapp:nodejs /app
USER testapp

# Start the application
CMD ["node", "src/app.js"]