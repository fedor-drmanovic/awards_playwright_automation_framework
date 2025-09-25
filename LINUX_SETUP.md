# Linux Docker Setup for Awards & Grants Portal

This guide explains how to run the Awards & Grants Portal using Linux containers instead of Windows containers.

## Key Changes for Linux Compatibility

### 1. Docker Compose Configuration
- Removed obsolete `version` field from docker-compose.yml
- Added proper health checks for all services
- Used explicit volume binding syntax for better cross-platform compatibility
- Created `docker-compose.linux.yml` with Linux-optimized settings

### 2. Package.json Fixes
- Removed `"type": "module"` to fix CommonJS/ESM conflicts
- Added all required dependencies for the awards and grants application
- Updated Docker service names in npm scripts

### 3. Environment Configuration
- Created `.env.linux` with Linux-specific settings
- Removed Windows Docker host configuration
- Added proper PostgreSQL and Redis settings

### 4. Database Initialization
- Created PostgreSQL initialization scripts in `docker/init-scripts/`
- Added proper database schema with indexes and triggers
- Included sample data for testing

## Quick Start

### Prerequisites
- Docker Engine 20.10+
- Docker Compose V2 (or docker-compose 1.29+)
- Linux environment (Ubuntu, CentOS, etc.)

### 1. Setup Environment
```bash
# Copy Linux environment configuration
cp .env.linux .env

# Make startup script executable
chmod +x docker/startup-linux.sh
```

### 2. Start Services
```bash
# Option 1: Use the startup script (recommended)
./docker/startup-linux.sh start

# Option 2: Use docker compose directly
docker compose -f docker-compose.linux.yml up -d
```

### 3. Verify Installation
```bash
# Check service status
./docker/startup-linux.sh status

# Or check manually
curl http://localhost:3000/health
```

## Available Services

| Service | Port | URL | Description |
|---------|------|-----|-------------|
| Awards & Grants App | 3000 | http://localhost:3000 | Main application |
| PostgreSQL | 5432 | localhost:5432 | Database |
| Redis | 6379 | localhost:6379 | Cache/Session store |

## Application Features

The Awards & Grants Portal includes:

### Authentication System
- User registration and login
- JWT-based authentication
- Role-based access (admin/applicant)
- Demo credentials:
  - **Admin**: admin / admin123
  - **Applicant**: applicant / applicant123

### Awards Management
- Browse available awards and grants
- Filter by category and search
- View award details and eligibility
- Real-time award statistics

### Application System
- Submit applications for awards
- Track application status
- View application history
- Proposal management

### API Endpoints
- RESTful API for all operations
- Comprehensive validation
- Rate limiting and security headers
- Health check and status endpoints

## Using the Startup Script

The `docker/startup-linux.sh` script provides convenient commands:

```bash
# Start all services
./docker/startup-linux.sh start

# Check service status and health
./docker/startup-linux.sh status

# Run tests (Playwright + Newman)
./docker/startup-linux.sh test

# View logs
./docker/startup-linux.sh logs

# Stop services
./docker/startup-linux.sh stop

# Clean up everything
./docker/startup-linux.sh clean

# Restart services
./docker/startup-linux.sh restart
```

## Running Tests

### 1. Playwright E2E Tests
```bash
# Run in Docker
docker compose -f docker-compose.linux.yml --profile test up playwright-runner

# Or using script
./docker/startup-linux.sh test
```

### 2. Newman API Tests
```bash
# Run in Docker
docker compose -f docker-compose.linux.yml --profile test up newman-runner

# Or locally
npm run test:postman
```

## Database Schema

The PostgreSQL database includes:

### Tables
- `users` - User accounts with authentication
- `awards` - Available awards and grants
- `applications` - User applications for awards

### Features
- UUID primary keys
- Proper foreign key relationships
- Indexes for performance
- Triggers for timestamp updates
- Sample data for testing

## Configuration Files

### Environment Variables (.env.linux)
```env
BASE_URL=http://localhost:3000
NODE_ENV=production
DATABASE_URL=postgresql://awards:awards@localhost:5432/awards_db
JWT_SECRET=awards-grants-secret-please-change-in-production
```

### Docker Compose (docker-compose.linux.yml)
- Optimized for Linux containers
- Proper volume bindings
- Health checks for all services
- Network isolation

## Troubleshooting

### Common Issues

1. **Port conflicts**
   ```bash
   # Check what's using the ports
   sudo netstat -tlnp | grep :3000
   sudo netstat -tlnp | grep :5432
   ```

2. **Permission issues**
   ```bash
   # Fix volume permissions
   sudo chown -R $USER:$USER reports/
   ```

3. **Services not healthy**
   ```bash
   # Check logs
   docker compose -f docker-compose.linux.yml logs awards-grants-app
   ```

4. **Database connection issues**
   ```bash
   # Test PostgreSQL connection
   docker compose -f docker-compose.linux.yml exec postgres psql -U awards -d awards_db -c "SELECT version();"
   ```

### Performance Optimization

For production use:
1. Use specific image tags instead of `latest`
2. Configure resource limits
3. Set up log rotation
4. Use external databases for scalability
5. Enable SSL/TLS for security

## Migration from Windows

If migrating from Windows Docker Desktop:

1. **Backup data** (if using volumes)
2. **Switch Docker to Linux containers** (in Docker Desktop)
3. **Use the Linux configuration files**
4. **Update paths** in any custom scripts
5. **Test thoroughly** before production use

## Security Considerations

- Change default JWT secret in production
- Use strong database passwords
- Enable SSL/TLS in production
- Implement proper firewall rules
- Regular security updates for base images

## Development Workflow

1. **Start services**: `./docker/startup-linux.sh start`
2. **Make changes** to application code
3. **Rebuild if needed**: `docker compose -f docker-compose.linux.yml build`
4. **Test changes**: `./docker/startup-linux.sh test`
5. **View logs**: `./docker/startup-linux.sh logs`
6. **Stop when done**: `./docker/startup-linux.sh stop`