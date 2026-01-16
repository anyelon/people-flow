# Docker Compose Guide

This project uses Docker Compose to manage development services (MongoDB, Firebase Emulator, etc.).

## Quick Start

```bash
# Start all services
npm run docker:up

# Start only MongoDB
npm run db:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

## Services

### MongoDB
- **Container**: `mongodb-dev`
- **Port**: `27017`
- **Database**: `auth-dev`
- **Image**: `mongo:7`
- **Health Check**: Automatic ping check every 10s

### Data Persistence
Data is stored in Docker volumes:
- `mongodb_data` - Database data
- `mongodb_config` - MongoDB configuration

Data persists across container restarts unless explicitly removed.

## Available Commands

### General Docker Compose

| Command | Description |
|---------|-------------|
| `npm run docker:up` | Start all services in background |
| `npm run docker:down` | Stop all services |
| `npm run docker:logs` | View logs from all services |
| `npm run docker:restart` | Restart all services |
| `npm run docker:clean` | Stop services and remove volumes (⚠️ deletes data) |

### MongoDB Specific

| Command | Description |
|---------|-------------|
| `npm run db:up` | Start only MongoDB |
| `npm run db:down` | Stop MongoDB |
| `npm run db:logs` | View MongoDB logs |
| `npm run db:shell` | Open MongoDB shell (mongosh) |
| `npm run db:reset` | Reset MongoDB (⚠️ deletes all data) |

### Direct Docker Compose

```bash
# Start services
docker compose up -d

# Stop services
docker compose down

# View status
docker compose ps

# View logs
docker compose logs -f mongodb

# Execute commands in MongoDB container
docker compose exec mongodb mongosh auth-dev

# Restart a specific service
docker compose restart mongodb
```

## Configuration

### docker-compose.yml

The `docker-compose.yml` file defines all services. To modify:

```yaml
services:
  mongodb:
    image: mongo:7                    # MongoDB version
    ports:
      - '27017:27017'                 # Port mapping
    environment:
      - MONGO_INITDB_DATABASE=auth-dev  # Initial database
    volumes:
      - mongodb_data:/data/db         # Data persistence
```

### Environment Variables

MongoDB connection is configured in `.env.local` files:

**apps/admin-api/.env.local:**
```bash
MONGODB_URI=mongodb://localhost:27017/auth-dev
MONGODB_DATABASE=auth-dev
```

## Common Tasks

### Reset Database
```bash
# Stop MongoDB and delete all data
npm run db:reset

# Or manually:
docker compose down mongodb
docker volume rm nx-nextjs-react-shadcn-mongodb_mongodb_data
docker compose up -d mongodb
```

### View Database Contents
```bash
# Open MongoDB shell
npm run db:shell

# Inside mongosh:
show dbs
use auth-dev
show collections
db.users.find()
```

### Backup Database
```bash
# Backup to file
docker compose exec mongodb mongodump --db=auth-dev --out=/tmp/backup

# Copy backup from container
docker compose cp mongodb:/tmp/backup ./backup
```

### Restore Database
```bash
# Copy backup to container
docker compose cp ./backup mongodb:/tmp/backup

# Restore from backup
docker compose exec mongodb mongorestore --db=auth-dev /tmp/backup/auth-dev
```

## Troubleshooting

### MongoDB won't start
```bash
# Check logs
npm run db:logs

# Common issues:
# - Port 27017 already in use
# - Insufficient disk space
# - Corrupted data volume
```

### Connection refused
```bash
# Check if MongoDB is running
docker compose ps mongodb

# Should show: Up (healthy)
# If not healthy, check logs:
npm run db:logs
```

### Clean slate
```bash
# Remove everything and start fresh
npm run docker:clean
npm run docker:up
```

### Permission issues
```bash
# Fix volume permissions (macOS/Linux)
docker compose down
docker volume rm nx-nextjs-react-shadcn-mongodb_mongodb_data
docker compose up -d
```

## Adding Firebase Emulator

To enable Firebase Emulator, uncomment the `firebase-emulator` service in `docker-compose.yml`:

```yaml
firebase-emulator:
  image: node:20-alpine
  container_name: firebase-emulator
  ports:
    - '4000:4000'   # Emulator UI
    - '9099:9099'   # Auth Emulator
  # ... rest of config
```

Then:
```bash
docker compose up -d firebase-emulator
```

## Production Considerations

**⚠️ Development Only**: This Docker Compose setup is for local development only.

For production:
- Use managed MongoDB services (MongoDB Atlas, AWS DocumentDB)
- Use Firebase production (not emulator)
- Implement proper authentication
- Use environment-specific configurations
- Set up proper backups and monitoring

## Network

All services run on a dedicated Docker network: `firebase-auth-network`

This allows services to communicate using container names:
```
mongodb://mongodb:27017/auth-dev  # From within Docker network
```

From host machine (your code):
```
mongodb://localhost:27017/auth-dev  # From host machine
```
