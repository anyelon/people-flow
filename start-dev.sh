#!/bin/bash

# Development startup script for Firebase Auth MVP
# Starts MongoDB via Docker Compose, then web, admin, and admin-api applications

echo "🚀 Starting Firebase Auth MVP Development Environment..."
echo ""

# Check if Docker Compose is available
if command -v docker-compose &> /dev/null || docker compose version &> /dev/null 2>&1; then
    echo "📦 Starting services with Docker Compose..."

    # Use docker compose (v2) or docker-compose (v1)
    COMPOSE_CMD="docker compose"
    if ! docker compose version &> /dev/null 2>&1; then
        COMPOSE_CMD="docker-compose"
    fi

    # Start MongoDB service
    if $COMPOSE_CMD up -d mongodb 2>/dev/null; then
        echo "✅ MongoDB started via Docker Compose"
        echo "   - Container: mongodb-dev"
        echo "   - Port: 27017"

        # Wait for MongoDB to be healthy
        echo "⏳ Waiting for MongoDB to be ready..."
        timeout=30
        elapsed=0
        while [ $elapsed -lt $timeout ]; do
            if $COMPOSE_CMD ps mongodb 2>/dev/null | grep -q "healthy\|running"; then
                echo "✅ MongoDB is ready!"
                break
            fi
            sleep 2
            elapsed=$((elapsed + 2))
        done

        if [ $elapsed -ge $timeout ]; then
            echo "⚠️  MongoDB health check timeout - continuing anyway"
        fi
    else
        echo "⚠️  Could not start MongoDB with Docker Compose"
        echo "   Run 'docker-compose up -d' manually or check Docker is running"
    fi
else
    echo "⚠️  Docker Compose not found - skipping MongoDB"
    echo "   Install Docker Desktop or Docker Compose to enable database features"
fi

echo ""
echo "🔥 Starting applications..."
echo "   - Web:       http://localhost:3000"
echo "   - Admin:     http://localhost:3002"
echo "   - Admin API: http://localhost:3001"
echo "   - API Docs:  http://localhost:3001/docs"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Start all applications in parallel
npx nx run-many --target=dev --projects=web,admin --parallel=2 & \
npx nx serve admin-api

# Cleanup on exit
trap "echo ''; echo '🛑 Shutting down...'; kill 0" EXIT
