# Docker Implementation & Container Strategy

## Overview

HostelOps uses **Docker** for containerization with **Docker Compose** for orchestration. This document explains the complete containerization strategy.

---

## Dockerfile Strategies

### 1. Backend Dockerfile (Node.js)

**File:** `backend/Dockerfile`

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

ENV PORT=4000

EXPOSE 4000

CMD ["node", "index.js"]
```

**Analysis:**

| Line | Purpose | Best Practice |
|------|---------|----------------|
| `FROM node:18-alpine` | Use base image | Alpine for small size (140 MB vs 900 MB) |
| `WORKDIR /app` | Set working directory | Isolates app files |
| `COPY package*.json` | Copy dependencies | Includes package-lock.json if exists |
| `RUN npm install --production` | Install deps | Only production deps (dev excluded) |
| `COPY . .` | Copy source code | Done after deps for layer caching |
| `ENV PORT=4000` | Set environment | Externally configurable via docker-compose |
| `EXPOSE 4000` | Document port | Metadata only (not actual mapping) |
| `CMD ["node", "index.js"]` | Start command | Overridable entrypoint |

**Build Command:**
```bash
docker build -t hostel-backend:latest backend/
```

**Run Command:**
```bash
docker run -p 4000:4000 -e PORT=4000 hostel-backend:latest
```

---

### 2. Frontend Dockerfile (Multi-Stage Build)

**File:** `frontend/Dockerfile`

```dockerfile
# Build Stage
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --silent
COPY . .
RUN npm run build

# Production Stage
FROM nginx:stable-alpine
COPY --from=build /app/build /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**Multi-Stage Build Advantage:**

```
Build Image Size:     900 MB (Node.js + npm)
                        ↓
                    npm run build
                        ↓
Static Output:        ~3 MB (HTML/CSS/JS)
                        ↓
Production Image:     25 MB (Nginx only, no Node.js)

Savings: 875 MB per image!
```

**Stage 1: Build**
- Image: node:18-alpine (140 MB)
- Creates optimized production build
- Installs dependencies
- Compiles React code
- **Discarded in final image**

**Stage 2: Production**
- Image: nginx:stable-alpine (25 MB)
- Copies build output from Stage 1
- Serves static files
- Much smaller final size

**Build Command:**
```bash
docker build -t hostel-frontend:latest frontend/
```

---

## Docker Compose Configuration

**File:** `docker-compose.yml`

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    container_name: hostel-backend
    environment:
      - PORT=4000
    ports:
      - "4000:4000"
    restart: unless-stopped
    networks:
      - hostel-network

  nginx:
    image: nginx:alpine
    container_name: hostel-nginx
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - ./frontend/build:/usr/share/nginx/html:ro
    depends_on:
      - backend
    networks:
      - hostel-network

networks:
  hostel-network:
    driver: bridge
```

**Configuration Explained:**

### Backend Service
```yaml
backend:
  build: ./backend              # Build from Dockerfile
  container_name: hostel-backend # Unique name for DNS
  
  environment:                   # Container environment variables
    - PORT=4000               
  
  ports:                        # Host:Container port mapping
    - "4000:4000"              # Exposed for testing only
  
  restart: unless-stopped       # Auto-restart on crash
  networks:
    - hostel-network           # Connect to bridge network
```

### Nginx Service
```yaml
nginx:
  image: nginx:alpine           # Use pre-built image (not build)
  container_name: hostel-nginx
  
  ports:
    - "80:80"                  # Only port exposed to internet
  
  volumes:                      # Mount local files into container
    - ./nginx.conf:...config   # Read-only Nginx config
      :ro                      # :ro = read-only
    - ./frontend/build:...html # React build files
      :ro
  
  depends_on:
    - backend                  # Start backend first
  
  networks:
    - hostel-network
```

### Networks
```yaml
networks:
  hostel-network:
    driver: bridge             # Internal network only
```

---

## Container Lifecycle

### 1. Build & Start Containers

```bash
docker-compose up --build
```

**What happens:**
```
Step 1: Parse docker-compose.yml
Step 2: Check if images exist
Step 3: Build backend image (if not cached)
        → docker build -t hostel-backend ./backend
Step 4: Create hostel-network bridge
Step 5: Create hostel-backend container
        → Assign IP: 172.20.0.2
        → Start: node index.js
Step 6: Create hostel-nginx container
        → Mount volumes
        → Register DNS: nginx
        → Listen on :80
Step 7: Both containers ready on hostel-network
```

**Console Output:**
```
Creating network "skill-lab_hostel-network" with driver "bridge"
Building backend
Step 1/7 : FROM node:18-alpine
...
Successfully built abc123def456
Creating hostel-backend ... done
Creating hostel-nginx ... done
hostel-backend    | Backend listening on 4000
hostel-nginx      | /docker-entrypoint.sh: /docker-entrypoint.d/ is not empty
hostel-nginx      | /docker-entrypoint.sh: launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
```

### 2. Verify Running Containers

```bash
docker ps
```

**Output:**
```
CONTAINER ID   IMAGE           COMMAND              CREATED   STATUS
abc123def456   skill-lab-backend   "node index.js"  10s ago   Up 8s
def456abc789   nginx:alpine    "/docker-entrypoint.sh"10s ago  Up 7s
```

### 3. Access Services

```bash
# Via Nginx (Public)
curl http://localhost/
curl http://localhost/admin  
curl http://localhost/api/complaints

# Backend Direct (for testing)
curl http://localhost:4000/api/complaints

# From inside backend container
docker exec hostel-backend curl http://localhost:4000/api/complaints
```

### 4. View Logs

```bash
# Backend logs
docker logs hostel-backend

# Nginx logs
docker logs hostel-nginx

# Follow logs (live)
docker logs -f hostel-backend

# Last 50 lines
docker logs --tail 50 hostel-backend

# All logs
docker-compose logs
```

### 5. Debug Containers

```bash
# Execute command in running container
docker exec hostel-backend npm list

# Interactive shell in container
docker exec -it hostel-backend /bin/sh
  # Inside container:
  # ls -la         # List files
  # ps aux         # View processes
  # node -v        # Check Node version
  # exit           # Exit shell

# Check container stats
docker stats
```

### 6. Stop Containers

```bash
# Graceful stop (SIGTERM)
docker-compose stop
# Waits 10 seconds before force stop

# Stop specific service
docker-compose stop backend

# Immediate stop (SIGKILL)
docker-compose kill

# Stop and remove containers
docker-compose down
```

### 7. Remove Everything (Clean Slate)

```bash
# Remove containers & volumes
docker-compose down -v

# Remove unused images
docker image prune -a

# Remove all networks
docker network prune

# Complete cleanup
docker system prune -a --volumes
```

---

## Image Management

### 1. Building Images

```bash
# Build all services
docker-compose build

# Build specific service
docker-compose build backend

# Build without cache (fresh)
docker-compose build --no-cache

# Build with custom tag
docker build -t hostel-backend:v1.0.0 ./backend
```

### 2. Image Tagging

```bash
# Tag an image
docker tag image-id registry/hostel-backend:1.0.0

# View image info
docker inspect image-id

# Image size
docker images --no-trunc hostel-backend
```

### 3. Pushing to Container Registry

```bash
# Docker Hub
docker login
docker tag hostel-backend:latest username/hostel-backend:latest
docker push username/hostel-backend:latest

# Pull from registry
docker pull username/hostel-backend:latest
```

---

## Environment Configuration

### Setting Environment Variables

**Method 1: Environment Variables** (direct)
```yaml
environment:
  - NODE_ENV=production
  - PORT=4000
  - LOG_LEVEL=debug
```

**Method 2: Environment File** (.env file)
```bash
# Create .env file
NODE_ENV=production
PORT=4000
DATABASE_URL=postgres://localhost/hostel
```

```yaml
env_file:
  - .env
```

**Method 3: Secrets** (production)
```yaml
secrets:
  db_password:
    file: ./db_password.txt

services:
  backend:
    secrets:
      - db_password
```

### Accessing Environment Variables in Node.js

```javascript
// backend/index.js
const PORT = process.env.PORT || 4000;
const NODE_ENV = process.env.NODE_ENV || 'development';

console.log(`Environment: ${NODE_ENV}`);
console.log(`Listening on port: ${PORT}`);
```

---

## Volume Management

### Shared Volumes

```yaml
volumes:
  # Read-only config mount
  - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro

  # Read-write data volume
  - ./data:/app/data:rw

  # Named volume (managed by Docker)
  - db-data:/var/lib/mysql
```

### Named Volumes (Persistent Data)

```bash
# Create named volume
docker volume create hostel-db-data

# Use in docker-compose
volumes:
  db-data:
    driver: local

# List volumes
docker volume ls

# Inspect volume
docker volume inspect hostel-db-data

# Backup volume
docker run --rm -v hostel-db-data:/data \
  -v $(pwd):/backup \
  alpine tar czf /backup/db-backup.tar.gz /data
```

---

## Network Management

### Docker Network Types

| Type | Use Case | Example |
|------|----------|---------|
| **bridge** | Multi-container on same host | Our hostel-network |
| **host** | Direct host network access | Rarely used |
| **overlay** | Swarm/Kubernetes clusters | Not for Docker Compose |
| **none** | No networking | Isolated containers |

### Inspect Network

```bash
# List all networks
docker network ls

# Inspect specific network
docker network inspect hostel-network

# Output:
{
  "Name": "hostel-network",
  "Driver": "bridge",
  "Containers": {
    "abc123...": {
      "Name": "hostel-backend",
      "IPv4Address": "172.20.0.2/16"
    },
    "def456...": {
      "Name": "hostel-nginx",
      "IPv4Address": "172.20.0.3/16"
    }
  }
}
```

### Network Communication Test

```bash
# Test backend → nginx connectivity
docker exec hostel-backend curl http://nginx:80

# Test nginx → backend connectivity
docker exec hostel-nginx curl http://backend:4000

# Both should return successfully
```

---

## Health Checks

### Implementing Health Checks

```yaml
backend:
  image: hostel-backend
  healthcheck:
    test: ["CMD", "curl", "-f", "http://localhost:4000/api/complaints"]
    interval: 30s        # Check every 30 seconds
    timeout: 10s         # Wait 10 seconds for response
    retries: 3           # Mark unhealthy after 3 failures
    start_period: 40s    # Wait 40s before first check

nginx:
  image: nginx:alpine
  healthcheck:
    test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost"]
    interval: 30s
    timeout: 10s
    retries: 3
```

### Monitor Health

```bash
# Check container health status
docker ps

# Output shows Health status column:
# Up 2 minutes (healthy)
# Up 2 minutes (unhealthy)

# View health check results
docker inspect hostel-backend | grep -A 20 '"Health"'
```

---

## Logging Configuration

### Enable Logging

```yaml
services:
  backend:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"      # Max log file size
        max-file: "3"        # Keep 3 rotated files
        lable: "hostel"
```

### View Logs

```bash
# Follow logs in real-time
docker compose logs -f

# Show last 100 lines
docker compose logs --tail 100

# Filter by service
docker compose logs backend
docker compose logs nginx

# Since specific time
docker logs --since 10m hostel-backend
```

---

## Resource Limits

### CPU & Memory Constraints

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '0.5'        # Max 50% CPU
          memory: 512M       # Max 512 MB RAM
        reservations:
          cpus: '0.25'       # Minimum 25% CPU
          memory: 256M       # Minimum 256 MB

  nginx:
    deploy:
      resources:
        limits:
          cpus: '0.25'
          memory: 256M
```

### Monitor Resource Usage

```bash
# Real-time stats
docker stats

# Output:
CONTAINER ID  CPU %    MEM USAGE
abc123def456  0.15%    45.2 MiB
def456abc789  0.08%    12.1 MiB
```

---

## Troubleshooting Docker Issues

### Issue 1: Container Won't Start

```bash
# Check error logs
docker logs hostel-backend

# If exit code 1:
docker run -it hostel-backend /bin/sh
# Manually test what fails

# Environment issue:
docker exec hostel-backend env | grep PORT
```

### Issue 2: Port Already in Use

```bash
# Find process on port 80
lsof -i :80                    # macOS/Linux
netstat -ano | findstr :80      # Windows

# Kill process
kill -9 <PID>                  # macOS/Linux
taskkill /PID <PID> /F         # Windows

# Or change docker-compose.yml
ports:
  - "8080:80"  # Use different host port
```

### Issue 3: Cannot Resolve Service Name

```bash
# Verify network exists
docker network ls | grep hostel-network

# Inspect network
docker network inspect hostel-network

# Fix: Wait for services to be registered
# Or restart all containers
docker-compose down && docker-compose up
```

### Issue 4: Permission Denied Errors

```bash
# Check file permissions
docker exec hostel-backend ls -la /app

# Run as specific user (add to Dockerfile)
USER node:node

# Or use docker exec with privilege
docker exec --user root hostel-backend chmod 755 /app
```

---

## Best Practices

### 1. ✅ Use Minimal Base Images
```dockerfile
# ✓ Good: 140 MB
FROM node:18-alpine

# ✗ Bad: 900 MB
FROM node:18
```

### 2. ✅ Layer Caching
```dockerfile
# ✓ Good: Dependencies cached
COPY package*.json ./
RUN npm install
COPY . .

# ✗ Bad: Cache busted on every change
COPY . .
RUN npm install
```

### 3. ✅ .dockerignore File
```
node_modules/
npm-debug.log
.git
.gitignore
README.md
dist/
```

### 4. ✅ Security: Don't Run as Root
```dockerfile
USER node:node
```

### 5. ✅ Restart Policy
```yaml
restart: unless-stopped  # ✓ Good
restart: always         # ✗ Overkill
```

### 6. ✅ Environment Variables
```yaml
environment:           # ✓ Good
  - PORT=${PORT}
```

---

## Conclusion

The HostelOps Docker setup provides:
- ✅ Lightweight multi-stage builds
- ✅ Network isolation
- ✅ Easy orchestration with Compose
- ✅ Production-ready configuration
- ✅ Clear resource management
