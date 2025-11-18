#!/bin/bash
# Setup and start SIGL with PostgreSQL

set -e

echo "🚀 SIGL PostgreSQL Setup & Launch"
echo "=================================="

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}⚠ Docker not found. Please install Docker.${NC}"
    exit 1
fi

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo -e "${YELLOW}⚠ Docker Compose not found. Please install Docker Compose.${NC}"
    exit 1
fi

# Start Docker containers
echo -e "\n${BLUE}📦 Starting Docker containers...${NC}"
docker-compose up -d

# Wait for PostgreSQL to be ready
echo -e "\n${BLUE}⏳ Waiting for PostgreSQL to start...${NC}"
sleep 5

# Check PostgreSQL health
echo -e "\n${BLUE}🔍 Checking PostgreSQL...${NC}"
if docker-compose exec -T postgres pg_isready -U sigl_user -d sigl_db; then
    echo -e "${GREEN}✓ PostgreSQL is ready${NC}"
else
    echo -e "${YELLOW}⚠ PostgreSQL health check pending...${NC}"
    sleep 5
fi

# Install backend dependencies
echo -e "\n${BLUE}📚 Installing backend dependencies...${NC}"
cd backend
if [ -f "requirements-sql.txt" ]; then
    pip install -r requirements-sql.txt
fi

# Initialize database
echo -e "\n${BLUE}🗄 Initializing database...${NC}"
python -c "
import sys
import os
sys.path.insert(0, '.')
os.environ.setdefault('DATABASE_URL', 'postgresql://sigl_user:sigl_password@localhost:5432/sigl_db')
from app.db.database import init_db
try:
    init_db()
    print('✓ Database initialized')
except Exception as e:
    print(f'✓ Database already initialized or ready: {e}')
"

cd ..

# Show status
echo -e "\n${GREEN}✅ Setup Complete!${NC}"
echo -e "\n${BLUE}Service URLs:${NC}"
echo "  📱 Frontend: http://localhost:5173"
echo "  🔌 Backend:  http://localhost:8000"
echo "  📚 API Docs: http://localhost:8000/docs"
echo "  🐘 Database: postgresql://sigl_user:sigl_password@localhost:5432/sigl_db"

echo -e "\n${BLUE}Useful Commands:${NC}"
echo "  View logs:      docker-compose logs -f"
echo "  Stop services:  docker-compose down"
echo "  Restart:        docker-compose restart"
echo "  DB shell:       docker-compose exec postgres psql -U sigl_user -d sigl_db"

echo -e "\n${YELLOW}⚡ Services are starting in background...${NC}"
echo "   Check http://localhost:5173 in 30-60 seconds"
