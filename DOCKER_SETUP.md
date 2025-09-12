# Docker Testing Environment Setup

This document explains how to configure and use the Docker testing environment for UI/automation/API testing.

## Overview

The Docker environment provides a complete testing stack:
- **Test Application**: Node.js app with test endpoints and UI
- **PostgreSQL**: Database for application data
- **Redis**: Cache/session storage
- **Playwright Runner**: Containerized E2E testing
- **Newman Runner**: Containerized API testing with Postman collections

## Configuration Complete ✅

All necessary settings have been configured:

### 1. Dockerfile for Test Application
- Located: `docker/test-env/Dockerfile.app`
- Includes health check endpoint at `/health`
- Provides test UI and API endpoints
- Runs on port 3000

### 2. Docker Compose Configuration
- Main file: `docker-compose.yml` (root directory)
- Alternative: `docker/compose/docker-compose.yml`
- Service dependencies and health checks configured
- Container networking properly set up

### 3. Environment Variables
- `.env` updated with Docker container URLs
- `DOCKER_BASE_URL=http://test-app:3000`
- `DOCKER_DATABASE_URL` and `DOCKER_REDIS_URL` configured

### 4. Playwright Configuration
- Auto-detects container environment via `CI` variable
- Proper base URLs for local vs container testing
- Health check integration with Docker services

### 5. GitHub Actions Workflows
- Updated with proper Docker startup sequences
- Health check validation before running tests
- Service dependency management

## Usage Commands

### Basic Docker Operations
```bash
# Start core services (app, database, cache)
npm run docker:start

# Start all services
npm run docker:up

# Check service status
npm run docker:status

# View logs
npm run docker:logs

# Stop services
npm run docker:down

# Clean up (remove containers, volumes, networks)
npm run docker:clean
```

### Running Tests
```bash
# Run Playwright tests in Docker
npm run docker:test

# Run Postman/Newman API tests in Docker
npm run docker:test:api

# Run tests locally against Docker app
npm run test
```

### Development Workflow
```bash
# 1. Start the test environment
npm run docker:start

# 2. Wait for services (check health)
curl http://localhost:3000/health

# 3. Run tests
npm run test

# 4. View results in reports/ directory

# 5. Stop services when done
npm run docker:down
```

## Test Application Endpoints

The Docker test app provides these endpoints for testing:

- `GET /` - Test UI with login form
- `GET /health` - Health check (returns JSON status)
- `GET /api/status` - API status endpoint
- `GET /api/test` - Basic test endpoint
- `POST /api/auth/login` - Test login (use: testuser/testpass)

## Re-enabling Automatic Tests

When ready to enable automatic GitHub Actions tests:

1. Edit `.github/workflows/playwright-windows.yml`
2. Edit `.github/workflows/complete-testing.yml`
3. Uncomment the `on:` sections with push/pull_request triggers
4. Tests will run automatically on code changes

## Service Health Monitoring

All services include health checks:
- **test-app**: HTTP health check on `/health`
- **postgres**: `pg_isready` command
- **redis**: `redis-cli ping` command

Services won't start dependents until health checks pass.

## Troubleshooting

### Services won't start
```bash
# Check service logs
docker-compose logs test-app
docker-compose logs postgres
docker-compose logs redis

# Check service status
npm run docker:status
```

### Tests can't connect to app
- Verify health endpoint: `curl http://localhost:3000/health`
- Check port mapping: `docker-compose ps`
- Review network configuration in docker-compose.yml

### Permission issues (Windows)
- Ensure Docker Desktop is running as administrator
- Check volume mount permissions
- Verify Windows path mappings in compose file

## Configuration Files

Key configuration files for Docker environment:
- `docker-compose.yml` - Main compose configuration
- `docker/test-env/Dockerfile.app` - Test application container
- `docker/Dockerfile.playwright` - Playwright test runner
- `playwright.config.js` - Test configuration with Docker support
- `.env` - Environment variables including Docker URLs
- `utils/dockerUtils.js` - Docker utility functions