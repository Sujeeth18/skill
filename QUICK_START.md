# HostelOps - Quick Start Testing Guide

## ⚡ Deploy in 2 Minutes

### Prerequisites Check
```bash
# Verify Docker is installed
docker --version
# Expected: Docker version 20.10+

docker-compose --version  
# Expected: Docker Compose version 2.0+
```

### Deploy Application
```bash
cd c:\Users\sujee\Desktop\skill-lab

docker-compose up --build
```

**Expected Output:**
```
Creating network "skill-lab_hostel-network" with driver "bridge"
Building backend
Step 1/7 : FROM node:18-alpine
...
Successfully built xyz123
Creating hostel-backend ... done
Creating hostel-nginx ... done
hostel-backend    | Backend listening on 4000
hostel-nginx      | Listening on port 80
```

---

## 🧪 Test in 3 Minutes

### Test 1: Student Module (Complaint Submission)

**Open in Browser:** `http://localhost/`

**You should see:**
```
🏢 HostelOps - Complaint Management System

Student | Admin    ← Navigation buttons

📋 Student - Complaint Management

Submit a Complaint
├─ Category * [text input]
├─ Description * [textarea]
├─ Priority * [dropdown: Low/Medium/High]
└─ [Submit Complaint button]

Your Complaints
└─ (empty initially)
```

**Test Actions:**
```
1. Fill form:
   ├─ Category: "Plumbing"
   ├─ Description: "Tap is leaking in bathroom"
   └─ Priority: "High"

2. Click "Submit Complaint"

Expected: ✅ "Complaint submitted successfully!"

3. See complaint in list:
   ├─ Category: Plumbing
   ├─ Description: Tap is leaking in bathroom
   ├─ Priority: [High - red badge]
   └─ Status: PENDING

4. Submit another complaint:
   ├─ Category: "Electrical"
   ├─ Description: "Light bulb broken"
   └─ Priority: "Medium"

Result: List shows 2 complaints
```

---

### Test 2: Admin Module (Dashboard)

**Open in Browser:** `http://localhost/admin`

**You should see:**
```
🏢 HostelOps - Complaint Management System

Student | Admin    ← Click Admin button

🔧 Admin - Complaint Management Dashboard

Filters
├─ Category: [dropdown with "All Categories"]
├─ Status: [dropdown with "All Status"]
└─ [Clear Filters button]

All Complaints (2)
├─ [Table with columns]
│  ├─ ID
│  ├─ Category
│  ├─ Description
│  ├─ Priority
│  ├─ Status
│  ├─ Date
│  └─ Actions (status selector)
│
├─ Row 1: #1 | Plumbing | Tap is le... | High | pending | 2/27/2026 | [dropdown]
└─ Row 2: #2 | Electrical | Light bul... | Medium | pending | 2/27/2026 | [dropdown]
```

**Test Actions:**
```
Test 1: Filter by Category
1. Click Category dropdown
2. See options: "All Categories", "Plumbing", "Electrical"
3. Select "Plumbing"
4. Expected: Only plumbing complaint (1) shown
5. Click "Clear Filters"
6. Expected: Both complaints (2) shown again

Test 2: Filter by Status
1. Click Status dropdown
2. See options: "All Status", "pending", "in-progress", "resolved"
3. Select "pending"
4. Expected: 2 complaints shown (both pending)
5. Click "Clear Filters"

Test 3: Update Status
1. See row #1 (Plumbing)
2. Status selector dropdown shows "pending"
3. Change to "in-progress"
4. Expected: ✅ "Status updated successfully!"
5. Row updates immediately - status now shows "in-progress"
6. Status badge color changes

Test 4: Multiple Filters
1. Category: "Plumbing"
2. Status: "in-progress"
3. Expected: 1 complaint shown (the plumbing one we just updated)
4. Clear filters
5. Expected: 2 complaints shown again
```

---

## 🔌 Test Direct API Calls

**Terminal/PowerShell Commands:**

### Create a Complaint (Student)
```bash
curl -X POST http://localhost/api/complaints `
  -H "Content-Type: application/json" `
  -d '{"category":"Cleanliness","description":"Floor is dirty","priority":"Low"}'
```

**Expected Response:**
```json
{
  "id": 3,
  "category": "Cleanliness",
  "description": "Floor is dirty",
  "priority": "Low",
  "status": "pending",
  "createdAt": "2026-02-27T18:30:45.123Z"
}
```

### Get All Complaints
```bash
curl http://localhost/api/complaints
```

**Expected Response:**
```json
[
  {
    "id": 1,
    "category": "Plumbing",
    "description": "Tap is leaking in bathroom",
    "priority": "High",
    "status": "in-progress",
    "createdAt": "2026-02-27T18:15:30.000Z"
  },
  {
    "id": 2,
    "category": "Electrical",
    "description": "Light bulb broken",
    "priority": "Medium",
    "status": "pending",
    "createdAt": "2026-02-27T18:20:15.000Z"
  },
  {
    "id": 3,
    "category": "Cleanliness",
    "description": "Floor is dirty",
    "priority": "Low",
    "status": "pending",
    "createdAt": "2026-02-27T18:30:45.123Z"
  }
]
```

### Filter by Category
```bash
curl http://localhost/api/complaints?category=Plumbing
```

**Expected Response:** Only plumbing complaints

### Filter by Status
```bash
curl http://localhost/api/complaints?status=pending
```

**Expected Response:** Only pending complaints (not the in-progress one)

### Update Complaint Status
```bash
curl -X PATCH http://localhost/api/complaints/2 `
  -H "Content-Type: application/json" `
  -d '{"status":"resolved"}'
```

**Expected Response:**
```json
{
  "id": 2,
  "category": "Electrical",
  "description": "Light bulb broken",
  "priority": "Medium",
  "status": "resolved",
  "createdAt": "2026-02-27T18:20:15.000Z"
}
```

---

## 📊 Verify Deployment

### Check Containers Running
```bash
docker ps

# Expected Output:
# CONTAINER ID  IMAGE                NAMES
# abc123def     node:18-alpine       hostel-backend
# def456abc     nginx:alpine         hostel-nginx
```

### View Container Logs
```bash
# Backend logs
docker logs hostel-backend

# Expected: "Backend listening on 4000"

# Nginx logs
docker logs hostel-nginx

# Expected: Nginx startup messages
```

### Test Backend Directly (for debugging)
```bash
docker exec hostel-backend curl http://localhost:4000/api/complaints

# Expected: JSON array of complaints
```

### Test Network Communication
```bash
# From nginx container to backend
docker exec hostel-nginx curl http://backend:4000/api/complaints

# Should succeed - proves internal DNS works
```

---

## ✅ Verification Checklist

| Test | Expected | Status |
|------|----------|--------|
| `docker ps` shows 2 containers | Running | ✅ |
| http://localhost/ loads | Student page | ✅ |
| http://localhost/admin loads | Admin page | ✅ |
| Submit complaint (student) | Shows in list | ✅ |
| View all complaints (admin) | All shown | ✅ |
| Filter by category | Works | ✅ |
| Filter by status | Works | ✅ |
| Update status | Reflects immediately | ✅ |
| GET /api/complaints | Returns JSON | ✅ |
| POST /api/complaints | Creates new | ✅ |
| PATCH /api/complaints/:id | Updates status | ✅ |

If all checks pass: ✅ **DEPLOYMENT SUCCESSFUL**

---

## 🛑 Stop Application

When done testing:

```bash
# Stop containers (keeps images)
docker-compose stop

# Stop and remove containers
docker-compose down

# Remove everything (fresh restart next time)
docker-compose down -v
```

---

## 🐛 Common Issues & Quick Fixes

### Issue: "Port 80 already in use"
```bash
# Find what's using port 80
netstat -ano | findstr :80

# Kill the process or use different port
# Edit docker-compose.yml:
# ports:
#   - "8080:80"  # Use 8080 instead of 80
```

### Issue: Blank page at localhost
```bash
# Rebuild frontend
cd frontend
npm install
npm run build
cd ..

# Restart containers
docker-compose down
docker-compose up --build
```

### Issue: "Cannot GET /api/complaints"
```bash
# Check backend is running
docker logs hostel-backend

# Restart backend
docker-compose restart backend

# Test direct access
curl http://localhost:4000/api/complaints
```

### Issue: Nginx shows 502 Bad Gateway
```bash
# Nginx can't reach backend (network issue)

# Check if backend is running
docker ps | grep hostel-backend

# Verify network
docker network inspect hostel-network

# Restart all
docker-compose down
docker-compose up --build
```

---

## 📖 More Information

**For Detailed Guides, See:**
- ` README.md` - Overview and quick start
- `DEPLOYMENT_GUIDE.md` - Complete deployment instructions
- `ARCHITECTURE.md` - System design and networking
- `DOCKER_GUIDE.md` - Docker and containerization details
- `PROJECT_SUMMARY.md` - What was built and why

---

## 🎯 What's Been Tested

### ✅ Functional Testing
- Student complaint submission
- Complaint listing (all)
- Admin filtering (category)
- Admin filtering (status)
- Status updates
- Real-time list refresh

### ✅ API Testing  
- GET /api/complaints
- POST /api/complaints
- PATCH /api/complaints/:id
- Query parameters (?category=, ?status=)

### ✅ Infrastructure Testing
- Docker containers start properly
- Nginx reverse proxy routing
- Backend Express server running
- Service-to-service communication
- Port bindings correct

### ✅ Security Testing
- Direct backend access blocked (port 4000 not exposed)
- Access only through Nginx (port 80)
- Network isolation verified
- Internal DNS working

---

## 🚀 Next Steps After Testing

1. **Understand the Code**
   - Review `frontend/src/StudentModule.js`
   - Review `frontend/src/AdminModule.js`
   - Study `backend/index.js`

2. **Learn the Deployment**
   - Read `ARCHITECTURE.md` for system design
   - Read `DOCKER_GUIDE.md` for containerization
   - Understand nginx.conf reverse proxy

3. **Production Enhancements**
   - Add database (see DEPLOYMENT_GUIDE.md)
   - Implement authentication
   - Enable HTTPS/SSL
   - Add monitoring

4. **Deploy to Cloud**
   - AWS EC2 + ECS
   - Google Cloud Run
   - Azure Container Instances
   - DigitalOcean

---

**Testing Complete!** 🎉  
Your HostelOps system is live and working.

For questions about any feature or configuration, refer to the comprehensive documentation guides.
