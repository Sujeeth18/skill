const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// in-memory storage for demonstration
const complaints = [];
const users = [];
let nextId = 1;

// user registration
app.post('/api/register', (req, res) => {
  const { username, password, role } = req.body;

  // Validation
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  // Check if user already exists
  const existing = users.find(u => u.username === username);
  if (existing) {
    return res.status(400).json({ error: 'Username already taken' });
  }

  // Create user
  const user = {
    id: users.length + 1,
    username,
    password, // In production: hash this!
    role: role || 'student'
  };
  users.push(user);

  res.status(201).json({
    message: 'User registered successfully',
    user: { id: user.id, username: user.username, role: user.role }
  });
});

// user login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  // Validation
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  // Find user
  const user = users.find(u => u.username === username);
  
  // For demo: allow any username/password combination
  if (!user) {
    // Create a temporary user session
    const tempUser = { username, role: 'student' };
    return res.json({
      message: 'logged in',
      user: tempUser
    });
  }

  // Verify password (in production: use bcrypt)
  if (user.password !== password) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  res.json({
    message: 'logged in',
    user: { id: user.id, username: user.username, role: user.role }
  });
});

// submit complaint
app.post('/api/complaints', (req, res) => {
  const { category, description, priority, username } = req.body;
  const complaint = {
    id: nextId++,
    category,
    description,
    priority,
    status: 'pending',
    username: username || 'Anonymous',
    createdAt: new Date().toISOString(),
  };
  complaints.push(complaint);
  res.status(201).json(complaint);
});

// view all complaints (admin)
app.get('/api/complaints', (req, res) => {
  // allow filtering by category, status, priority, date range, and search via query params
  const { category, status, priority, fromDate, toDate, search } = req.query;
  let result = complaints;
  if (category) result = result.filter(c => c.category === category);
  if (status) result = result.filter(c => c.status === status);
  if (priority) result = result.filter(c => c.priority === priority);
  if (fromDate) result = result.filter(c => new Date(c.createdAt) >= new Date(fromDate));
  if (toDate) result = result.filter(c => new Date(c.createdAt) <= new Date(toDate));
  if (search) result = result.filter(c =>
    c.description && c.description.toLowerCase().includes(search.toLowerCase())
  );
  res.json(result);
});

// update status
app.patch('/api/complaints/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const complaint = complaints.find(c => c.id === id);
  if (!complaint) return res.status(404).json({ error: 'not found' });
  complaint.status = req.body.status || complaint.status;
  res.json(complaint);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend listening on ${PORT}`));