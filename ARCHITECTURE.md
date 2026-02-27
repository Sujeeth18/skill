# Architecture & Networking Strategy

## System Architecture Overview

```
📊 HostelOps - Complete System Architecture

┌──────────────────────────────────────────────────────────────────────────┐
│                        PRODUCTION ENVIRONMENT                            │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │ PUBLIC INTERNET (Port 80 HTTP)                                 │    │
│  └──────────────────────┬─────────────────────────────────────────┘    │
│                         │ HTTP Requests                                 │
│                         ▼                                               │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                  🔄 NGINX REVERSE PROXY                         │    │
│  │  ┌──────────────────────────────────────────────────────┐     │    │
│  │  │ Container: hostel-nginx                              │     │    │
│  │  │ Image: nginx:alpine                                  │     │    │
│  │  │ Exposed Port: 0.0.0.0:80 → 80/tcp                   │     │    │
│  │  │ Config: /etc/nginx/conf.d/default.conf               │     │    │
│  │  └──────────────────────────────────────────────────────┘     │    │
│  │                         │                                      │    │
│  │          ┌──────────────┼──────────────┐                      │    │
│  │          ▼              ▼              ▼                      │    │
│  │      location /    location /api  health check               │    │
│  │      (Static)      (Proxy to                                 │    │
│  │                     backend:4000)                            │    │
│  └──────────────┬─────────────────────────┬──────────────────────┘    │
│                 │                         │                           │
│                 ▼                         ▼                           │
│  ┌──────────────────────────┐  ┌──────────────────────────────┐     │
│  │   FRONTEND SERVICE       │  │    BACKEND SERVICE           │     │
│  │ 🎨 React Application     │  │ 🖥️ Node.js Express API        │     │
│  │                          │  │                              │     │
│  │ Container: hostel-nginx  │  │ Container: hostel-backend    │     │
│  │ Image: nginx:alpine      │  │ Image: node:18-alpine        │     │
│  │ Internal Address:        │  │ Internal Address:            │     │
│  │   http://nginx:80        │  │   http://backend:4000        │     │
│  │ Mount: /usr/share/       │  │ Expose: 4000                 │     │
│  │  nginx/html              │  │ Env: PORT=4000              │     │
│  │                          │  │                              │     │
│  │ Routes Served:           │  │ Endpoints:                   │     │
│  │ ├─ /                     │  │ ├─ POST /register           │     │
│  │ ├─ /admin               │  │ ├─ POST /login              │     │
│  │ └─ All SPA routes       │  │ ├─ POST /complaints         │     │
│  │    (via try_files)       │  │ ├─ GET /complaints          │     │
│  │                          │  │ └─ PATCH /complaints/:id    │     │
│  └──────────────────────────┘  └──────────────────────────────┘     │
│                                           │                          │
│                                           ▼                          │
│                    ┌────────────────────────────────┐               │
│                    │   💾 DATA STORE                │               │
│                    ├────────────────────────────────┤               │
│                    │ Type: In-Memory Array           │               │
│                    │ Variable: const complaints = [] │               │
│                    │ Persistence: None (demo)        │               │
│                    │                                │               │
│                    │ Structure:                      │               │
│                    │ {                               │               │
│                    │   id: number,                   │               │
│                    │   category: string,             │               │
│                    │   description: string,          │               │
│                    │   priority: 'Low'|'Medium'|... │               │
│                    │   status: 'pending'|'in-...    │               │
│                    │   createdAt: ISO8601            │               │
│                    │ }                               │               │
│                    └────────────────────────────────┘               │
│                                                                      │
└──────────────────────────────────────────────────────────────────────────┘

DOCKER NETWORK: hostel-network (bridge driver)
- Provides internal service discovery via DNS
- Container names resolve to container IPs
- Isolated from host network by default
- Only exposed port: 80

RESTART POLICY: unless-stopped
- Automatic recovery on crash
- Manual stop required
- Container preserves none of shutdown
```

---

## Request Flow Diagrams

### 1. **Frontend Page Load** 
```
Client Browser
    │
    │ 1. GET http://localhost/
    │
    ▼
Nginx Port 80 (0.0.0.0:80)
    │
    │ 2. Match location / block
    │ 3. Read /usr/share/nginx/html/index.html
    │ 4. try_files $uri /index.html
    │
    ▼
React Build Output (static files)
    │
    │ 5. index.html
    │ 6. main.a30d814d.js
    │ 7. main.e6c13ad2.css
    │
    ▼
Client Browser
    │
    │ 8. Executes JavaScript
    │ 9. Router checks path (/ or /admin)
    │ 10. Renders StudentModule or AdminModule
    │
    ▼
Student / Admin Dashboard Displayed
```

### 2. **Student Submits Complaint**
```
Student UI
├─ Input: Category = "Plumbing"
├─ Input: Description = "Tap leaking"
├─ Input: Priority = "High"
└─ Click: Submit Button
    │
    ▼
React Form Handler
├─ Validation: Check required fields
├─ Payload: JSON object
└─ fetch('/api/complaints', POST)
    │
    ▼
Browser Network Layer
└─ HTTP POST request to localhost (relative URL)
    │
    ▼
Nginx Reverse Proxy (Port 80)
├─ Receive request on :80
├─ Headers: Content-Type: application/json
├─ Path: /api/complaints
├─ Match: location /api/ { proxy_pass http://backend:4000 }
├─ Resolve DNS: backend → 172.20.0.2 (container IP)
└─ Forward: POST http://172.20.0.2:4000/api/complaints
    │
    ▼
Backend Express Server (Port 4000)
├─ Middleware: express.json() parses body
├─ Route: POST /api/complaints handler
├─ Extract: { category, description, priority }
├─ Create: complaint object with auto-increment id
├─ Set: status = "pending", createdAt = now
├─ Store: complaints.push(complaint)
└─ Response: 201 Created + complaint JSON
    │
    ▼
Nginx Receives Response
├─ Status: 201
├─ Body: JSON complaint object
├─ Headers: Content-Type: application/json
└─ Forward to browser
    │
    ▼
Browser JavaScript Handler
├─ Parse: res.json()
├─ Clear: Form fields
├─ Alert: "Success!"
├─ Trigger: fetchComplaints()
└─ Re-render: UI with updated list
```

### 3. **Admin Filters & Updates Complaint**
```
Admin Dashboard
├─ Category Filter: Select "Plumbing"
└─ Click: Apply
    │
    ▼
React Admin Module
├─ Build URL: /api/complaints?category=Plumbing
└─ fetch(url)
    │
    ▼
Nginx Proxy
├─ Route: location /api/ { proxy_pass ... }
├─ Forward: GET http://backend:4000/api/complaints?category=Plumbing
    │
    ▼
Backend Express
├─ Middleware: express.json()
├─ Route: GET /api/complaints
├─ Parse Query: const { category } = req.query
├─ Filter: result = complaints.filter(c => c.category === category)
├─ Response: 200 OK + filtered array
    │
    ▼
Admin UI Lists Filtered Results
├─ Display: Only "Plumbing" complaints
│
└─ Admin Updates Status: Select "in-progress"
   │
   ▼
   React Update Handler
   ├─ Payload: { status: "in-progress" }
   └─ fetch('/api/complaints/1', PATCH)
       │
       ▼
       Nginx Proxy: PATCH /api/complaints/1
       │
       ▼
       Backend Express
       ├─ Parse ID: parseInt(params.id)
       ├─ Find: complaint by id
       ├─ Update: complaint.status = "in-progress"
       └─ Response: Updated complaint
           │
           ▼
           Frontend Updates UI
           └─ Status badge changes color & text
```

---

## Network Isolation Strategy

```
┌─────────────────────────────────────────┐
│ EXTERNAL NETWORK (World)                 │
│                                         │
│ Ports Open:                             │
│ ✓ :80/tcp (HTTP)                        │
│ ✗ :4000/tcp (Backend blocked)           │
│ ✗ :3000/tcp (Frontend dev blocked)      │
└──────────────────┬──────────────────────┘
                   │
                   │ Only :80 exposed
                   │ via Port 80:80 mapping
                   │
                   ▼
┌──────────────────────────────────────────┐
│ DOCKER HOST (your-server)                │
│                                          │
│ Network Namespace                        │
│ ┌──────────────────────────────────────┐│
│ │ DOCKER BRIDGE NETWORK                ││
│ │ (hostel-network)                     ││
│ │ Driver: bridge (internal only)       ││
│ │                                      ││
│ │ IP Range: 172.20.0.0/16              ││
│ │                                      ││
│ │ ┌────────────────────────────────┐  ││
│ │ │ Nginx Container                │  ││
│ │ │ 172.20.0.2:80                  │  ││
│ │ │                                │  ││
│ │ │ Port Mapping:                  │  ││
│ │ │ Host :80 ──→ Container :80     │  ││
│ │ │ Only exposed port              │  ││
│ │ └────────────┬───────────────────┘  ││
│ │              │ (internal DNS)       ││
│ │              │ nginx:80             ││
│ │              │                      ││
│ │ ┌────────────▼───────────────────┐  ││
│ │ │ Backend Container              │  ││
│ │ │ 172.20.0.3:4000               │  ││
│ │ │                                │  ││
│ │ │ Port Mapping: None             │  ││
│ │ │ (Accessed via proxy only)      │  ││
│ │ │                                │  ││
│ │ │ Internal DNS: backend:4000     │  ││
│ │ └────────────────────────────────┘  ││
│ │                                      ││
│ └──────────────────────────────────────┘│
│                                          │
└──────────────────────────────────────────┘
```

### Key Security Features:

1. **Only Port 80 Exposed**
   - Backend port 4000 not exposed
   - No direct access without Nginx

2. **Internal DNS Resolution**
   - "backend" → 172.20.0.3
   - "nginx" → 172.20.0.2
   - No public DNS needed

3. **Network Isolation**
   - Docker network separate from host
   - Firewall blocks other ports
   - Containers unreachable from outside

4. **Reverse Proxy Protection**
   - Nginx validates all requests
   - Can apply rate limiting
   - Can filter malicious traffic
   - Can encrypt HTTPS (future)

---

## Firewall Rules for Production

### Linux (iptables)
```bash
#!/bin/bash
# Enable port 80 only
sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 4000 -j DROP
sudo iptables -A INPUT -p tcp --dport 3000 -j DROP
sudo iptables -P INPUT DROP  # Default deny

# Save rules
sudo iptables-save > /etc/iptables/rules.v4
```

### Windows Firewall
```powershell
# Allow Nginx (Port 80)
New-NetFirewallRule -DisplayName "Allow HTTP" `
    -Direction Inbound `
    -Action Allow `
    -Protocol TCP `
    -LocalPort 80

# Block Backend (Port 4000)
New-NetFirewallRule -DisplayName "Block Backend" `
    -Direction Inbound `
    -Action Block `
    -Protocol TCP `
    -LocalPort 4000

# View active rules
Get-NetFirewallRule -Direction Inbound | 
    Where-Object {$_.Enabled -eq $true} | 
    Select-Object DisplayName,Direction,Action
```

### AWS Security Group
```yaml
SecurityGroupIngress:
  - IpProtocol: tcp
    FromPort: 80
    ToPort: 80
    CidrIp: 0.0.0.0/0  # Allow all for HTTP

SecurityGroupEgress:
  - IpProtocol: -1
    CidrIp: 0.0.0.0/0  # Allow all outbound
```

---

## Container Networking Detailed Explanation

### Docker Compose Network Creation
```yaml
version: '3.8'
services:
  backend:
    # ...
    networks:
      - hostel-network
  
  nginx:
    # ...
    networks:
      - hostel-network

networks:
  hostel-network:
    driver: bridge  # Internal bridge network
```

### How Communication Works

1. **Container Startup**
   ```
   docker-compose up
   ├─ Create bridge network: hostel-network
   ├─ Start backend container
   │  ├─ Assign IP: 172.20.0.2
   │  ├─ Register DNS: backend
   │  └─ Listen: 0.0.0.0:4000
   │
   └─ Start nginx container
      ├─ Assign IP: 172.20.0.3
      ├─ Register DNS: nginx
      ├─ Listen: 0.0.0.0:80
      └─ Mount local config
   ```

2. **Service Discovery**
   ```
   When Nginx resolves "backend:4000":
   ├─ Query Docker's internal DNS (127.0.0.11:53)
   ├─ Returns: 172.20.0.2
   ├─ Creates connection to 172.20.0.2:4000
   └─ Success!
   ```

3. **Isolation from Host**
   ```
   ┌─ Host Network: 192.168.1.100
   │
   ├─ Only Port 80:80 mapped to host
   │
   └─ Container Network: 172.20.0.0/16 (internal only)
      ├─ Nginx: 172.20.0.2:80 (private)
      └─ Backend: 172.20.0.3:4000 (private)
   ```

---

## Performance Considerations

### CPU & Memory
```yaml
# Recommended for development
backend:
  mem_limit: 512m
  cpus: "0.5"

nginx:
  mem_limit: 256m
  cpus: "0.25"
```

### Network Performance
- **Internal Communication**: ~1ms latency (non-routed, same host)
- **External Communication**: Network latency + Nginx proxy overhead (~5-10ms)

### Connection Pooling
```javascript
// Backend should maintain connection pools
// for future database integration
const pool = mysql.createPool({
  connectionLimit: 10,
  host: 'localhost',
  user: 'root',
  password: 'secret',
  database: 'hostel'
});
```

---

## Disaster Recovery

### Data Backup Strategy
```bash
# Backup complaint data (daily)
docker exec hostel-backend node -e "
  const fs = require('fs');
  // In production: dump database
  // docker exec container mysqldump database > backup.sql
"

# Restore procedure
docker cp backup.sql hostel-backend:/app/
docker exec hostel-backend mysql < backup.sql
```

### Failover Strategy
```bash
# Health check
curl http://localhost/api/complaints
# If returns 502 (bad gateway):
# 1. Check backend logs: docker logs hostel-backend
# 2. Restart backend: docker-compose restart backend
# 3. Verify: curl http://localhost/
```

---

## Conclusion

The HostelOps architecture demonstrates:
- ✅ Proper network isolation
- ✅ Reverse proxy protection
- ✅ Container security best practices
- ✅ Production-ready networking
- ✅ Clear request flow documentation
