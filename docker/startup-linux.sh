#!/bin/bash

# Awards & Grants Portal - Linux Docker Startup Script
# This script helps start the Docker environment on Linux systems

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Awards & Grants Portal - Linux Docker Setup${NC}"
echo "=========================================="

# Check if Docker is installed and running
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: Docker is not installed or not in PATH${NC}"
    echo "Please install Docker first: https://docs.docker.com/engine/install/"
    exit 1
fi

if ! docker info &> /dev/null; then
    echo -e "${RED}Error: Docker daemon is not running${NC}"
    echo "Please start Docker daemon first"
    exit 1
fi

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo -e "${RED}Error: Docker Compose is not installed${NC}"
    echo "Please install Docker Compose first"
    exit 1
fi

# Use docker compose (new) if available, otherwise fall back to docker-compose
DOCKER_COMPOSE_CMD="docker compose"
if ! docker compose version &> /dev/null; then
    DOCKER_COMPOSE_CMD="docker-compose"
fi

echo -e "${GREEN}✓ Docker is running${NC}"

# Copy Linux environment file if .env doesn't exist
if [ ! -f .env ]; then
    if [ -f .env.linux ]; then
        echo -e "${YELLOW}Copying Linux environment configuration...${NC}"
        cp .env.linux .env
    else
        echo -e "${YELLOW}Warning: No .env file found. Creating basic configuration...${NC}"
        cat > .env << EOF
BASE_URL=http://localhost:3000
NODE_ENV=production
DATABASE_URL=postgresql://awards:awards@localhost:5432/awards_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=awards-grants-secret-please-change-in-production
EOF
    fi
fi

# Create necessary directories
echo -e "${YELLOW}Creating necessary directories...${NC}"
mkdir -p reports/postman
mkdir -p reports/playwright
mkdir -p reports/allure-results

# Check if using Linux compose file
COMPOSE_FILE="docker-compose.yml"
if [ -f "docker-compose.linux.yml" ]; then
    COMPOSE_FILE="docker-compose.linux.yml"
    echo -e "${YELLOW}Using Linux-specific Docker Compose configuration${NC}"
fi

# Function to start services
start_services() {
    echo -e "${BLUE}Starting Docker services...${NC}"
    $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE up -d
    
    echo -e "${YELLOW}Waiting for services to be healthy...${NC}"
    
    # Wait for PostgreSQL
    echo -n "Waiting for PostgreSQL..."
    for i in {1..30}; do
        if $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE exec -T postgres pg_isready -U awards -d awards_db &> /dev/null; then
            echo -e " ${GREEN}✓${NC}"
            break
        fi
        echo -n "."
        sleep 2
    done
    
    # Wait for Redis
    echo -n "Waiting for Redis..."
    for i in {1..15}; do
        if $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE exec -T redis redis-cli ping &> /dev/null; then
            echo -e " ${GREEN}✓${NC}"
            break
        fi
        echo -n "."
        sleep 2
    done
    
    # Wait for Awards & Grants App
    echo -n "Waiting for Awards & Grants App..."
    for i in {1..60}; do
        if curl -f http://localhost:3000/health &> /dev/null; then
            echo -e " ${GREEN}✓${NC}"
            break
        fi
        echo -n "."
        sleep 2
    done
}

# Function to show service status
show_status() {
    echo -e "${BLUE}Service Status:${NC}"
    $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE ps
    
    echo -e "\n${BLUE}Service Health:${NC}"
    echo -n "Awards & Grants App: "
    if curl -f http://localhost:3000/health &> /dev/null; then
        echo -e "${GREEN}✓ Healthy${NC}"
    else
        echo -e "${RED}✗ Unhealthy${NC}"
    fi
    
    echo -n "PostgreSQL: "
    if $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE exec -T postgres pg_isready -U awards -d awards_db &> /dev/null; then
        echo -e "${GREEN}✓ Ready${NC}"
    else
        echo -e "${RED}✗ Not Ready${NC}"
    fi
    
    echo -n "Redis: "
    if $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE exec -T redis redis-cli ping &> /dev/null; then
        echo -e "${GREEN}✓ Ready${NC}"
    else
        echo -e "${RED}✗ Not Ready${NC}"
    fi
}

# Function to run tests
run_tests() {
    echo -e "${BLUE}Running Playwright tests...${NC}"
    $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE --profile test up --build playwright-runner
    
    echo -e "${BLUE}Running Newman API tests...${NC}"
    $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE --profile test up --build newman-runner
}

# Function to show logs
show_logs() {
    $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE logs -f
}

# Function to stop services
stop_services() {
    echo -e "${YELLOW}Stopping Docker services...${NC}"
    $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE down
}

# Function to clean up
cleanup() {
    echo -e "${YELLOW}Cleaning up Docker resources...${NC}"
    $DOCKER_COMPOSE_CMD -f $COMPOSE_FILE down -v --remove-orphans
    docker system prune -f
}

# Main script logic
case "${1:-start}" in
    "start")
        start_services
        show_status
        echo -e "\n${GREEN}🎉 Awards & Grants Portal is ready!${NC}"
        echo -e "   Web Interface: ${BLUE}http://localhost:3000${NC}"
        echo -e "   Health Check:  ${BLUE}http://localhost:3000/health${NC}"
        echo -e "   API Status:    ${BLUE}http://localhost:3000/api/status${NC}"
        ;;
    "status")
        show_status
        ;;
    "test")
        run_tests
        ;;
    "logs")
        show_logs
        ;;
    "stop")
        stop_services
        ;;
    "clean")
        cleanup
        ;;
    "restart")
        stop_services
        sleep 2
        start_services
        show_status
        ;;
    *)
        echo -e "${BLUE}Usage: $0 {start|status|test|logs|stop|clean|restart}${NC}"
        echo ""
        echo -e "${YELLOW}Commands:${NC}"
        echo "  start    - Start all services (default)"
        echo "  status   - Show service status"
        echo "  test     - Run tests"
        echo "  logs     - Show service logs"
        echo "  stop     - Stop all services"
        echo "  clean    - Stop services and clean up"
        echo "  restart  - Restart all services"
        exit 1
        ;;
esac